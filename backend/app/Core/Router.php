<?php

declare(strict_types=1);

namespace App\Core;

final class Router
{
    private static array $rutas = [];
    private static array $middlewaresPrevios = [];
    private static string $prefijoActual = '';
    private static array $middlewaresGrupoActual = [];

    public static function grupo(string $prefijo, array $middlewares, callable $callback): void
    {
        $prefijoAnterior = self::$prefijoActual;
        $middlewaresAnteriores = self::$middlewaresGrupoActual;

        self::$prefijoActual = rtrim($prefijoAnterior, '/') . '/' . trim($prefijo, '/');
        self::$middlewaresGrupoActual = array_merge($middlewaresAnteriores, $middlewares);

        $callback();

        self::$prefijoActual = $prefijoAnterior;
        self::$middlewaresGrupoActual = $middlewaresAnteriores;
    }

    public static function antes(string $metodo, string $patron, callable|array|string $middleware): void
    {
        self::$middlewaresPrevios[] = [
            'metodo' => strtoupper($metodo),
            'patron' => self::convertirPatronRegex($patron),
            'middleware' => $middleware
        ];
    }

    public static function get(string $ruta, callable $manejador, array $middlewares = []): void
    {
        self::registrar('GET', $ruta, $manejador, $middlewares);
    }

    public static function post(string $ruta, callable $manejador, array $middlewares = []): void
    {
        self::registrar('POST', $ruta, $manejador, $middlewares);
    }

    public static function put(string $ruta, callable $manejador, array $middlewares = []): void
    {
        self::registrar('PUT', $ruta, $manejador, $middlewares);
    }

    public static function patch(string $ruta, callable $manejador, array $middlewares = []): void
    {
        self::registrar('PATCH', $ruta, $manejador, $middlewares);
    }

    public static function delete(string $ruta, callable $manejador, array $middlewares = []): void
    {
        self::registrar('DELETE', $ruta, $manejador, $middlewares);
    }

    private static function registrar(string $metodo, string $ruta, callable $manejador, array $middlewares): void
    {
        $rutaCompleta = '/' . trim(self::$prefijoActual . '/' . trim($ruta, '/'), '/');
        if ($rutaCompleta !== '/') {
            $rutaCompleta = rtrim($rutaCompleta, '/');
        }

        $todosMiddlewares = array_merge(self::$middlewaresGrupoActual, $middlewares);

        self::$rutas[] = [
            'metodo' => strtoupper($metodo),
            'ruta' => $rutaCompleta,
            'patron' => self::convertirPatronRegex($rutaCompleta),
            'manejador' => $manejador,
            'middlewares' => $todosMiddlewares
        ];
    }

    public static function ejecutar(): void
    {
        $uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?? '/';
        $uriLimpia = '/' . trim($uri, '/');
        $metodo = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

        if ($metodo === 'OPTIONS') {
            http_response_code(204);
            exit;
        }

        $peticion = self::construirPeticion();

        // 1. Ejecutar middlewares previos coincidentes
        foreach (self::$middlewaresPrevios as $regla) {
            if ($regla['metodo'] === 'ALL' || $regla['metodo'] === $metodo) {
                if (preg_match($regla['patron'], $uriLimpia)) {
                    self::ejecutarMiddleware($regla['middleware'], $peticion);
                }
            }
        }

        // 2. Buscar ruta correspondiente
        foreach (self::$rutas as $ruta) {
            if ($ruta['metodo'] !== $metodo) {
                continue;
            }

            if (preg_match($ruta['patron'], $uriLimpia, $coincidencias)) {
                $peticion['params'] = array_filter(
                    $coincidencias,
                    fn($k) => !is_int($k),
                    ARRAY_FILTER_USE_KEY
                );

                foreach ($ruta['middlewares'] as $middleware) {
                    self::ejecutarMiddleware($middleware, $peticion);
                }

                ($ruta['manejador'])($peticion);
                return;
            }
        }

        throw new ExcepcionApi(
            "Ruta no encontrada: {$metodo} {$uriLimpia}",
            ErrorCodes::RECURSO_NO_ENCONTRADO,
            404
        );
    }

    private static function construirPeticion(): array
    {
        $cuerpoCrudo = file_get_contents('php://input');
        $body = [];

        if (!empty($cuerpoCrudo)) {
            $bodyDecodificado = json_decode($cuerpoCrudo, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($bodyDecodificado)) {
                $body = $bodyDecodificado;
            }
        }

        $headerAuth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        $tokenBearer = '';
        if (preg_match('/Bearer\s(\S+)/i', $headerAuth, $matches)) {
            $tokenBearer = $matches[1];
        }

        return [
            'metodo' => $_SERVER['REQUEST_METHOD'] ?? 'GET',
            'uri' => $_SERVER['REQUEST_URI'] ?? '/',
            'query' => $_GET,
            'body' => $body,
            'params' => [],
            'headers' => getallheaders() ?: [],
            'token_bearer' => $tokenBearer,
            'ip' => $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1',
            'user_agent' => $_SERVER['HTTP_USER_AGENT'] ?? ''
        ];
    }

    private static function convertirPatronRegex(string $patron): string
    {
        $regex = preg_replace('/\{([a-zA-Z0-9_]+)\}/', '(?P<$1>[^/]+)', $patron);
        return '#^' . $regex . '$#';
    }

    private static function ejecutarMiddleware(callable|array|string $middleware, array &$peticion): void
    {
        if (is_callable($middleware)) {
            $middleware($peticion);
            return;
        }

        if (is_array($middleware) && count($middleware) === 2) {
            [$clase, $metodo] = $middleware;
            $instancia = is_string($clase) ? new $clase() : $clase;
            $instancia->$metodo($peticion);
            return;
        }

        if (is_string($middleware) && class_exists($middleware)) {
            $instancia = new $middleware();
            if (method_exists($instancia, 'manejar')) {
                $instancia->manejar($peticion);
                return;
            }
        }

        throw new ExcepcionApi(
            'Middleware inválido o no ejecutable.',
            ErrorCodes::ERROR_INTERNO_SERVIDOR,
            500
        );
    }
}
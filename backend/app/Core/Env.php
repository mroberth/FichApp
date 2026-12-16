<?php

declare(strict_types=1);

namespace App\Core;

final class Env
{
    private static array $variables = [];
    private static bool $cargado = false;

    public static function cargar(string $ruta): void
    {
        if (self::$cargado || !file_exists($ruta)) {
            return;
        }

        $lineas = file($ruta, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if ($lineas === false) {
            return;
        }

        foreach ($lineas as $linea) {
            $linea = trim($linea);
            if ($linea === '' || str_starts_with($linea, '#')) {
                continue;
            }

            $partes = explode('=', $linea, 2);
            if (count($partes) === 2) {
                $clave = trim($partes[0]);
                $valor = trim($partes[1]);
                $valor = trim($valor, '"\'');

                self::$variables[$clave] = $valor;
                putenv("{$clave}={$valor}");
                $_ENV[$clave] = $valor;
                $_SERVER[$clave] = $valor;
            }
        }

        self::$cargado = true;
    }

    public static function obtener(string $clave, mixed $predeterminado = null): mixed
    {
        if (array_key_exists($clave, self::$variables)) {
            return self::$variables[$clave];
        }

        $valor = getenv($clave);
        if ($valor !== false) {
            return $valor;
        }

        return $_ENV[$clave] ?? $_SERVER[$clave] ?? $predeterminado;
    }
}

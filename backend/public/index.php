<?php

declare(strict_types=1);

define('BASE_PATH', dirname(__DIR__) . '/');

require_once BASE_PATH . 'vendor/autoload.php';

// 1. Cargar variables de entorno desde .env
if (file_exists(BASE_PATH . '.env')) {
    $dotenv = Dotenv\Dotenv::createImmutable(BASE_PATH);
    $dotenv->load();
}

// 2. Inicializar directivas y helpers del sistema
require_once BASE_PATH . 'app/bootstrap.php';

// Registrar cada petición en logs/php_errors.log para trazabilidad en desarrollo
$metodoHttp = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uriPeticion = $_SERVER['REQUEST_URI'] ?? '/';
$ipRemota = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
error_log(sprintf('[PETICION] %s %s | IP: %s', $metodoHttp, $uriPeticion, $ipRemota));

// 3. Encabezados CORS globales
$origenSolicitado = $_SERVER['HTTP_ORIGIN'] ?? '*';
$origenesPermitidos = array_filter(array_map('trim', explode(',', env('CORS_ALLOWED_ORIGINS', '*'))));

if (in_array('*', $origenesPermitidos, true) || in_array($origenSolicitado, $origenesPermitidos, true)) {
    header("Access-Control-Allow-Origin: {$origenSolicitado}");
}

header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Access-Control-Max-Age: 86400');

if ($metodoHttp === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// 4. Manejador global de excepciones para garantizar contrato JSON y registrar errores
set_exception_handler(function (\Throwable $e) {
    error_log(sprintf(
        '[EXCEPCION] %s: %s en %s:%d',
        get_class($e),
        $e->getMessage(),
        $e->getFile(),
        $e->getLine()
    ));

    if ($e instanceof \App\Core\ExcepcionApi) {
        \App\Core\Respuesta::error(
            $e->getMessage(),
            $e->obtenerCodigoError(),
            $e->obtenerCodigoHttp(),
            $e->obtenerDetalles()
        );
    }

    $detalles = env('APP_DEBUG') === 'true'
        ? ['mensaje' => $e->getMessage(), 'archivo' => $e->getFile(), 'linea' => $e->getLine()]
        : null;

    \App\Core\Respuesta::error(
        'Ocurrió un error inesperado en el servidor.',
        \App\Core\ErrorCodes::ERROR_INTERNO_SERVIDOR,
        500,
        $detalles
    );
});

// 5. Cargar módulos de rutas automáticamente
foreach (glob(BASE_PATH . 'app/routes/*.php') as $archivoRuta) {
    require_once $archivoRuta;
}

// 6. Ejecutar el enrutador
\App\Core\Router::ejecutar();

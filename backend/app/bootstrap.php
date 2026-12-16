<?php

declare(strict_types=1);

// Configuración de reporte y registro de errores en disco
error_reporting(E_ALL);
ini_set('display_errors', '0');
ini_set('log_errors', '1');
ini_set('error_log', BASE_PATH . 'logs/php_errors.log');

// ---------------------------------------------------------
// HELPER: acceso a variables de entorno (.env)
// ---------------------------------------------------------
if (!function_exists('env')) {
    function env(string $clave, ?string $porDefecto = null): ?string
    {
        return $_ENV[$clave] ?? $_SERVER[$clave] ?? $porDefecto;
    }
}

// ---------------------------------------------------------
// HELPER: carga perezosa (lazy loading) de controladores
// ---------------------------------------------------------
if (!function_exists('load_controller')) {
    function load_controller(string $archivo): void
    {
        static $cargados = [];

        $archivoNormalizado = ltrim($archivo, '/\\');
        $rutaCompleta = BASE_PATH . 'app/Controllers/' . $archivoNormalizado;

        if (isset($cargados[$rutaCompleta])) {
            return;
        }

        if (is_readable($rutaCompleta)) {
            require_once $rutaCompleta;
            $cargados[$rutaCompleta] = true;
            return;
        }

        throw new \RuntimeException("Controlador no encontrado o no legible: {$rutaCompleta}");
    }
}

// ---------------------------------------------------------
// PRECARGA OPCIONAL (Producción con OPcache)
// ---------------------------------------------------------
if (env('PRELOAD_CONTROLLERS', 'false') === 'true') {
    foreach (glob(BASE_PATH . 'app/Controllers/*.php') as $controlador) {
        require_once $controlador;
    }
}
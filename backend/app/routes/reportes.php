<?php

declare(strict_types=1);

use App\Core\Router;
use App\Middlewares\AdminMiddleware;
use App\Middlewares\AuthMiddleware;
use App\Middlewares\TenantMiddleware;

// Módulo de Reportes Estadísticos (Gestión → Reportes) — Acceso exclusivo de Administración
Router::grupo('/api/v1/reportes', [AuthMiddleware::class, TenantMiddleware::class, AdminMiddleware::class], function () {
    Router::get('/finanzas', function (array $peticion) {
        load_controller('reportes_controller.php');
        \App\Controllers\obtenerReporteFinanzas($peticion);
    });

    Router::get('/asistencia', function (array $peticion) {
        load_controller('reportes_controller.php');
        \App\Controllers\obtenerReporteAsistencia($peticion);
    });

    Router::get('/deportivo', function (array $peticion) {
        load_controller('reportes_controller.php');
        \App\Controllers\obtenerReporteDeportivo($peticion);
    });
});

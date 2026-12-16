<?php

declare(strict_types=1);

use App\Core\Router;
use App\Middlewares\AuthMiddleware;
use App\Middlewares\TenantMiddleware;

// Operación en Cancha — Asistencia Offline-First (RF-ASI-01 a RF-ASI-03)
Router::grupo('/api/v1/asistencias', [AuthMiddleware::class, TenantMiddleware::class], function () {
    Router::get('/sesiones', function (array $peticion) {
        load_controller('asistencia_controller.php');
        \App\Controllers\listarSesiones($peticion);
    });

    Router::get('/sesiones/{id}', function (array $peticion) {
        load_controller('asistencia_controller.php');
        \App\Controllers\obtenerSesion($peticion);
    });

    Router::post('/sesiones', function (array $peticion) {
        load_controller('asistencia_controller.php');
        \App\Controllers\crearSesion($peticion);
    });

    Router::put('/sesiones/{id}/registros', function (array $peticion) {
        load_controller('asistencia_controller.php');
        \App\Controllers\registrarPaseLista($peticion);
    });

    Router::post('/sesiones/{id}/registros', function (array $peticion) {
        load_controller('asistencia_controller.php');
        \App\Controllers\registrarPaseLista($peticion);
    });

    Router::post('/sincronizar', function (array $peticion) {
        load_controller('asistencia_controller.php');
        \App\Controllers\sincronizarLote($peticion);
    });
});

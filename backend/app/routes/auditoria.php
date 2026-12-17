<?php

declare(strict_types=1);

use App\Core\Router;
use App\Middlewares\AdminMiddleware;
use App\Middlewares\AuthMiddleware;
use App\Middlewares\TenantMiddleware;

// Bitácora de Auditoría Inmutable (RF-SEG-05) — Solo Administración
Router::grupo('/api/v1/auditoria', [AuthMiddleware::class, TenantMiddleware::class, AdminMiddleware::class], function () {
    Router::get('', function (array $peticion) {
        load_controller('auditoria_controller.php');
        \App\Controllers\listarAuditoria($peticion);
    });

    Router::get('/filtros', function (array $peticion) {
        load_controller('auditoria_controller.php');
        \App\Controllers\obtenerFiltrosAuditoria($peticion);
    });

    Router::get('/{id}', function (array $peticion) {
        load_controller('auditoria_controller.php');
        \App\Controllers\obtenerDetalleAuditoria($peticion);
    });
});

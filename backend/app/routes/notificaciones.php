<?php

declare(strict_types=1);

use App\Core\Router;
use App\Middlewares\AuthMiddleware;
use App\Middlewares\TenantMiddleware;

// Centro de Notificaciones (adaptado automáticamente al rol autenticado)
Router::grupo('/api/v1/notificaciones', [AuthMiddleware::class, TenantMiddleware::class], function () {
    Router::get('', function (array $peticion) {
        load_controller('notificacion_controller.php');
        \App\Controllers\listarNotificaciones($peticion);
    });
});

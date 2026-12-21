<?php

declare(strict_types=1);

use App\Core\Router;
use App\Middlewares\AdminMiddleware;
use App\Middlewares\AuthMiddleware;
use App\Middlewares\TenantMiddleware;

Router::grupo('/api/v1/usuarios', [AuthMiddleware::class, TenantMiddleware::class, AdminMiddleware::class], function () {
    Router::get('', function (array $peticion) {
        load_controller('usuario_controller.php');
        \App\Controllers\listar($peticion);
    });

    Router::post('', function (array $peticion) {
        load_controller('usuario_controller.php');
        \App\Controllers\crear($peticion);
    });

    Router::get('/disponibilidad', function (array $peticion) {
        load_controller('usuario_controller.php');
        \App\Controllers\verificarDisponibilidad($peticion);
    });

    Router::get('/{id}', function (array $peticion) {
        load_controller('usuario_controller.php');
        \App\Controllers\obtener($peticion);
    });

    Router::put('/{id}', function (array $peticion) {
        load_controller('usuario_controller.php');
        \App\Controllers\actualizar($peticion);
    });

    Router::patch('/{id}/estado', function (array $peticion) {
        load_controller('usuario_controller.php');
        \App\Controllers\cambiarEstado($peticion);
    });

    Router::put('/{id}/clave', function (array $peticion) {
        load_controller('usuario_controller.php');
        \App\Controllers\restablecerClave($peticion);
    });
});

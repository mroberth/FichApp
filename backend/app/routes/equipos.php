<?php

declare(strict_types=1);

use App\Core\Router;
use App\Middlewares\AdminMiddleware;
use App\Middlewares\AuthMiddleware;
use App\Middlewares\TenantMiddleware;

Router::grupo('/api/v1/equipos', [AuthMiddleware::class, TenantMiddleware::class], function () {
    Router::get('', function (array $peticion) {
        load_controller('equipo_controller.php');
        \App\Controllers\listarEquipos($peticion);
    });

    Router::get('/{id}', function (array $peticion) {
        load_controller('equipo_controller.php');
        \App\Controllers\obtenerEquipo($peticion);
    });

    Router::post('', function (array $peticion) {
        load_controller('equipo_controller.php');
        \App\Controllers\crearEquipo($peticion);
    }, [AdminMiddleware::class]);

    Router::put('/{id}', function (array $peticion) {
        load_controller('equipo_controller.php');
        \App\Controllers\actualizarEquipo($peticion);
    }, [AdminMiddleware::class]);

    Router::patch('/{id}/estado', function (array $peticion) {
        load_controller('equipo_controller.php');
        \App\Controllers\cambiarEstadoEquipo($peticion);
    }, [AdminMiddleware::class]);
});

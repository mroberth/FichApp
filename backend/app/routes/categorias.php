<?php

declare(strict_types=1);

use App\Core\Router;
use App\Middlewares\AdminMiddleware;
use App\Middlewares\AuthMiddleware;
use App\Middlewares\TenantMiddleware;

Router::grupo('/api/v1/categorias', [AuthMiddleware::class, TenantMiddleware::class], function () {
    Router::get('', function (array $peticion) {
        load_controller('categoria_controller.php');
        \App\Controllers\listarCategorias($peticion);
    });

    Router::get('/{id}', function (array $peticion) {
        load_controller('categoria_controller.php');
        \App\Controllers\obtenerCategoria($peticion);
    });

    Router::post('', function (array $peticion) {
        load_controller('categoria_controller.php');
        \App\Controllers\crearCategoria($peticion);
    }, [AdminMiddleware::class]);

    Router::put('/{id}', function (array $peticion) {
        load_controller('categoria_controller.php');
        \App\Controllers\actualizarCategoria($peticion);
    }, [AdminMiddleware::class]);

    Router::patch('/{id}/estado', function (array $peticion) {
        load_controller('categoria_controller.php');
        \App\Controllers\cambiarEstadoCategoria($peticion);
    }, [AdminMiddleware::class]);
});

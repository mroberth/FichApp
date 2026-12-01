<?php

declare(strict_types=1);

use App\Core\Router;
use App\Middlewares\AdminMiddleware;
use App\Middlewares\AuthMiddleware;
use App\Middlewares\TenantMiddleware;

Router::grupo('/api/v1/temporadas', [AuthMiddleware::class, TenantMiddleware::class], function () {
    Router::get('', function (array $peticion) {
        load_controller('temporada_controller.php');
        \App\Controllers\listarTemporadas($peticion);
    });

    Router::get('/activa', function (array $peticion) {
        load_controller('temporada_controller.php');
        \App\Controllers\obtenerTemporadaActiva($peticion);
    });

    Router::get('/{id}', function (array $peticion) {
        load_controller('temporada_controller.php');
        \App\Controllers\obtenerTemporada($peticion);
    });

    Router::post('', function (array $peticion) {
        load_controller('temporada_controller.php');
        \App\Controllers\crearTemporada($peticion);
    }, [AdminMiddleware::class]);

    Router::put('/{id}', function (array $peticion) {
        load_controller('temporada_controller.php');
        \App\Controllers\actualizarTemporada($peticion);
    }, [AdminMiddleware::class]);

    Router::patch('/{id}/activar', function (array $peticion) {
        load_controller('temporada_controller.php');
        \App\Controllers\activarTemporada($peticion);
    }, [AdminMiddleware::class]);
});

<?php

declare(strict_types=1);

use App\Core\Router;
use App\Middlewares\AdminMiddleware;
use App\Middlewares\AuthMiddleware;
use App\Middlewares\TenantMiddleware;

Router::grupo('/api/v1/representantes', [AuthMiddleware::class, TenantMiddleware::class], function () {
    Router::get('', function (array $peticion) {
        load_controller('representante_controller.php');
        \App\Controllers\listarRepresentantes($peticion);
    });

    Router::get('/disponibilidad', function (array $peticion) {
        load_controller('representante_controller.php');
        \App\Controllers\verificarDisponibilidadRepresentante($peticion);
    });

    Router::get('/buscar-documento', function (array $peticion) {
        load_controller('representante_controller.php');
        \App\Controllers\buscarRepresentantePorDocumento($peticion);
    });

    Router::get('/{id}', function (array $peticion) {
        load_controller('representante_controller.php');
        \App\Controllers\obtenerRepresentante($peticion);
    });

    Router::post('', function (array $peticion) {
        load_controller('representante_controller.php');
        \App\Controllers\crearRepresentante($peticion);
    }, [AdminMiddleware::class]);

    Router::put('/{id}', function (array $peticion) {
        load_controller('representante_controller.php');
        \App\Controllers\actualizarRepresentante($peticion);
    }, [AdminMiddleware::class]);

    Router::patch('/{id}/estado', function (array $peticion) {
        load_controller('representante_controller.php');
        \App\Controllers\cambiarEstadoRepresentante($peticion);
    }, [AdminMiddleware::class]);
});

Router::grupo('/api/v1/jugadores', [AuthMiddleware::class, TenantMiddleware::class], function () {
    Router::get('/{id}/representantes', function (array $peticion) {
        load_controller('representante_controller.php');
        \App\Controllers\listarRepresentantesDeJugador($peticion);
    });

    Router::post('/{id}/representantes', function (array $peticion) {
        load_controller('representante_controller.php');
        \App\Controllers\vincularRepresentanteAJugador($peticion);
    }, [AdminMiddleware::class]);

    Router::put('/{id}/representantes/{idRepresentante}', function (array $peticion) {
        load_controller('representante_controller.php');
        \App\Controllers\actualizarVinculoFamiliar($peticion);
    }, [AdminMiddleware::class]);

    Router::delete('/{id}/representantes/{idRepresentante}', function (array $peticion) {
        load_controller('representante_controller.php');
        \App\Controllers\desvincularRepresentanteDeJugador($peticion);
    }, [AdminMiddleware::class]);
});

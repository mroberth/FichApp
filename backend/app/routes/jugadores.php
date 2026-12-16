<?php

declare(strict_types=1);

use App\Core\Router;
use App\Middlewares\AdminMiddleware;
use App\Middlewares\AuthMiddleware;
use App\Middlewares\TenantMiddleware;

Router::grupo('/api/v1/jugadores', [AuthMiddleware::class, TenantMiddleware::class], function () {
    Router::get('', function (array $peticion) {
        load_controller('jugador_controller.php');
        \App\Controllers\listarJugadores($peticion);
    });

    Router::get('/disponibilidad', function (array $peticion) {
        load_controller('jugador_controller.php');
        \App\Controllers\verificarDisponibilidadCedula($peticion);
    });

    Router::get('/{id}', function (array $peticion) {
        load_controller('jugador_controller.php');
        \App\Controllers\obtenerJugador($peticion);
    });

    Router::post('', function (array $peticion) {
        load_controller('jugador_controller.php');
        \App\Controllers\crearJugador($peticion);
    }, [AdminMiddleware::class]);

    Router::put('/{id}', function (array $peticion) {
        load_controller('jugador_controller.php');
        \App\Controllers\actualizarJugador($peticion);
    }, [AdminMiddleware::class]);

    Router::patch('/{id}/estado', function (array $peticion) {
        load_controller('jugador_controller.php');
        \App\Controllers\cambiarEstadoJugador($peticion);
    }, [AdminMiddleware::class]);

    Router::delete('/{id}', function (array $peticion) {
        load_controller('jugador_controller.php');
        \App\Controllers\eliminarJugador($peticion);
    }, [AdminMiddleware::class]);

    Router::get('/{id}/ficha-medica', function (array $peticion) {
        load_controller('jugador_controller.php');
        \App\Controllers\obtenerFichaMedica($peticion);
    });

    Router::put('/{id}/ficha-medica', function (array $peticion) {
        load_controller('jugador_controller.php');
        \App\Controllers\guardarFichaMedica($peticion);
    }, [AdminMiddleware::class]);
});

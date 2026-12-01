<?php

declare(strict_types=1);

use App\Core\Router;
use App\Middlewares\AdminMiddleware;
use App\Middlewares\AuthMiddleware;
use App\Middlewares\TenantMiddleware;

// Planteles y Cuerpo Técnico por Equipo (RF-DEP-05 y RF-DEP-06)
Router::grupo('/api/v1/equipos', [AuthMiddleware::class, TenantMiddleware::class], function () {
    // Lectura permitida a administrador/superadmin y entrenador asignado al equipo
    Router::get('/{id}/jugadores', function (array $peticion) {
        load_controller('asignacion_plantel_controller.php');
        \App\Controllers\listarJugadoresDeEquipo($peticion);
    });

    Router::get('/{id}/cuerpo-tecnico', function (array $peticion) {
        load_controller('asignacion_plantel_controller.php');
        \App\Controllers\listarCuerpoTecnicoDeEquipo($peticion);
    });

    // Mutaciones protegidas estrictamente por AdminMiddleware
    Router::post('/{id}/jugadores', function (array $peticion) {
        load_controller('asignacion_plantel_controller.php');
        \App\Controllers\asignarJugadorAEquipo($peticion);
    }, [AdminMiddleware::class]);

    Router::put('/{id}/jugadores/{idAsignacion}', function (array $peticion) {
        load_controller('asignacion_plantel_controller.php');
        \App\Controllers\actualizarAsignacionJugador($peticion);
    }, [AdminMiddleware::class]);

    Router::patch('/{id}/jugadores/{idAsignacion}', function (array $peticion) {
        load_controller('asignacion_plantel_controller.php');
        \App\Controllers\actualizarAsignacionJugador($peticion);
    }, [AdminMiddleware::class]);

    Router::delete('/{id}/jugadores/{idAsignacion}', function (array $peticion) {
        load_controller('asignacion_plantel_controller.php');
        \App\Controllers\retirarJugadorDeEquipo($peticion);
    }, [AdminMiddleware::class]);

    Router::post('/{id}/cuerpo-tecnico', function (array $peticion) {
        load_controller('asignacion_plantel_controller.php');
        \App\Controllers\asignarEntrenadorAEquipo($peticion);
    }, [AdminMiddleware::class]);

    Router::put('/{id}/cuerpo-tecnico/{idAsignacion}', function (array $peticion) {
        load_controller('asignacion_plantel_controller.php');
        \App\Controllers\actualizarRolEntrenador($peticion);
    }, [AdminMiddleware::class]);

    Router::patch('/{id}/cuerpo-tecnico/{idAsignacion}', function (array $peticion) {
        load_controller('asignacion_plantel_controller.php');
        \App\Controllers\actualizarRolEntrenador($peticion);
    }, [AdminMiddleware::class]);

    Router::delete('/{id}/cuerpo-tecnico/{idAsignacion}', function (array $peticion) {
        load_controller('asignacion_plantel_controller.php');
        \App\Controllers\retirarEntrenadorDeEquipo($peticion);
    }, [AdminMiddleware::class]);
});

// Asignaciones por Atleta (equipo base y refuerzos)
Router::grupo('/api/v1/jugadores', [AuthMiddleware::class, TenantMiddleware::class], function () {
    Router::get('/{id}/equipos', function (array $peticion) {
        load_controller('asignacion_plantel_controller.php');
        \App\Controllers\listarEquiposDeJugador($peticion);
    });
});

// Equipos asignados al entrenador (Dashboard Entrenador y Fase 4)
Router::grupo('/api/v1', [AuthMiddleware::class, TenantMiddleware::class], function () {
    Router::get('/mis-equipos', function (array $peticion) {
        load_controller('asignacion_plantel_controller.php');
        \App\Controllers\listarMisEquipos($peticion);
    });

    Router::get('/entrenadores/{id}/equipos', function (array $peticion) {
        load_controller('asignacion_plantel_controller.php');
        \App\Controllers\listarEquiposDeEntrenador($peticion);
    });
});

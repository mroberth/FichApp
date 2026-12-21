<?php

declare(strict_types=1);

use App\Core\Router;
use App\Middlewares\AuthMiddleware;
use App\Middlewares\SuperadminMiddleware;

// Backoffice SaaS — Exclusivo Superadministrador global
Router::grupo('/api/v1/backoffice', [AuthMiddleware::class, SuperadminMiddleware::class], function () {
    Router::get('/resumen', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\resumenBackoffice($peticion);
    });

    Router::get('/notificaciones', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\notificacionesBackoffice($peticion);
    });

    // Academias (rutas literales antes de {id})
    Router::get('/academias', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\listarAcademiasBackoffice($peticion);
    });

    Router::get('/academias/disponibilidad', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\verificarDisponibilidadAcademiaBackoffice($peticion);
    });

    Router::post('/academias', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\crearAcademiaBackoffice($peticion);
    });

    Router::get('/academias/{id}', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\obtenerAcademiaBackoffice($peticion);
    });

    Router::put('/academias/{id}', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\actualizarAcademiaBackoffice($peticion);
    });

    Router::patch('/academias/{id}/estado', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\cambiarEstadoAcademiaBackoffice($peticion);
    });

    // Aprovisionamiento y gestión de administradores por academia
    Router::get('/academias/{id}/administradores', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\listarAdminsAcademiaBackoffice($peticion);
    });

    Router::get('/academias/{id}/administradores/disponibilidad', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\verificarDisponibilidadAdminBackoffice($peticion);
    });

    Router::post('/academias/{id}/administradores', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\crearAdminAcademiaBackoffice($peticion);
    });

    Router::put('/academias/{id}/administradores/{idUsuario}', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\actualizarAdminAcademiaBackoffice($peticion);
    });

    Router::patch('/academias/{id}/administradores/{idUsuario}/estado', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\cambiarEstadoAdminAcademiaBackoffice($peticion);
    });

    Router::put('/academias/{id}/administradores/{idUsuario}/clave', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\restablecerClaveAdminBackoffice($peticion);
    });

    // Auditoría global cross-tenant (rutas literales antes de {id})
    Router::get('/auditoria', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\listarAuditoriaGlobalBackoffice($peticion);
    });

    Router::get('/auditoria/filtros', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\obtenerFiltrosAuditoriaGlobalBackoffice($peticion);
    });

    Router::get('/auditoria/{id}', function (array $peticion) {
        load_controller('backoffice_controller.php');
        \App\Controllers\obtenerDetalleAuditoriaGlobalBackoffice($peticion);
    });
});

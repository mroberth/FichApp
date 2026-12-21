<?php

declare(strict_types=1);

use App\Core\Router;
use App\Middlewares\AuthMiddleware;

Router::grupo('/api/v1/auth', [], function () {
    Router::post('/login', function (array $peticion) {
        load_controller('auth_controller.php');
        \App\Controllers\login($peticion);
    });

    Router::post('/logout', function (array $peticion) {
        load_controller('auth_controller.php');
        \App\Controllers\logout($peticion);
    }, [AuthMiddleware::class]);

    Router::get('/perfil', function (array $peticion) {
        load_controller('auth_controller.php');
        \App\Controllers\perfil($peticion);
    }, [AuthMiddleware::class]);

    Router::put('/perfil', function (array $peticion) {
        load_controller('auth_controller.php');
        \App\Controllers\actualizarPerfil($peticion);
    }, [AuthMiddleware::class]);

    Router::put('/clave', function (array $peticion) {
        load_controller('auth_controller.php');
        \App\Controllers\cambiarClave($peticion);
    }, [AuthMiddleware::class]);

    Router::get('/sesiones', function (array $peticion) {
        load_controller('auth_controller.php');
        \App\Controllers\listarSesiones($peticion);
    }, [AuthMiddleware::class]);

    Router::delete('/sesiones/{id}', function (array $peticion) {
        load_controller('auth_controller.php');
        \App\Controllers\revocarSesion($peticion);
    }, [AuthMiddleware::class]);
});

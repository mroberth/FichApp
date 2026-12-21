<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\DTOs\ActualizarPerfilDTO;
use App\DTOs\CambiarClaveDTO;
use App\DTOs\LoginDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\RateLimitRepository;
use App\Repositories\SesionTokenRepository;
use App\Repositories\UsuarioRepository;
use App\Services\AuthService;
use App\Services\RateLimitService;

function resolverAuthService(): AuthService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    $usuarioRepo = new UsuarioRepository($pdo);
    $sesionRepo = new SesionTokenRepository($pdo);
    $rateLimitRepo = new RateLimitRepository($pdo);
    $rateLimitService = new RateLimitService($rateLimitRepo);
    $auditoriaRepo = new AuditoriaRepository($pdo);

    return new AuthService($usuarioRepo, $sesionRepo, $rateLimitService, $db, $auditoriaRepo);
}

function login(array $peticion, ?AuthService $authService = null): void
{
    $authService ??= resolverAuthService();

    $dto = LoginDTO::desdePeticion($peticion['body'] ?? []);
    $resultado = $authService->autenticar(
        $dto,
        $peticion['ip'] ?? null,
        $peticion['user_agent'] ?? null
    );

    Respuesta::exito($resultado, 200);
}

function logout(array $peticion, ?AuthService $authService = null): void
{
    $authService ??= resolverAuthService();

    $token = $peticion['token_bearer'] ?? '';
    $authService->cerrarSesion($token);

    Respuesta::exito(['mensaje' => 'Sesión cerrada exitosamente.'], 200);
}

function perfil(array $peticion): void
{
    $usuario = Auth::obtenerUsuario() ?? ($peticion['usuario'] ?? []);
    Respuesta::exito($usuario, 200);
}

function actualizarPerfil(array $peticion, ?AuthService $authService = null): void
{
    $authService ??= resolverAuthService();
    $idUsuario = Auth::id();

    if ($idUsuario === null) {
        throw new ExcepcionApi(
            'Sesión de usuario inválida.',
            ErrorCodes::TOKEN_INVALIDO_O_EXPIRADO,
            401
        );
    }

    $dto = ActualizarPerfilDTO::desdePeticion($peticion['body'] ?? []);
    $perfilActualizado = $authService->actualizarPerfilPropio($idUsuario, $dto);

    Respuesta::exito($perfilActualizado, 200);
}

function cambiarClave(array $peticion, ?AuthService $authService = null): void
{
    $authService ??= resolverAuthService();
    $idUsuario = Auth::id();

    if ($idUsuario === null) {
        throw new ExcepcionApi(
            'Sesión de usuario inválida.',
            ErrorCodes::TOKEN_INVALIDO_O_EXPIRADO,
            401
        );
    }

    $dto = CambiarClaveDTO::desdePeticion($peticion['body'] ?? []);
    $resultado = $authService->cambiarClavePropia(
        $idUsuario,
        $dto,
        (string)($peticion['token_bearer'] ?? '')
    );

    Respuesta::exito($resultado, 200);
}

function listarSesiones(array $peticion, ?AuthService $authService = null): void
{
    $authService ??= resolverAuthService();
    $idUsuario = Auth::id();

    if ($idUsuario === null) {
        throw new ExcepcionApi(
            'Sesión de usuario inválida.',
            ErrorCodes::TOKEN_INVALIDO_O_EXPIRADO,
            401
        );
    }

    $resultado = $authService->listarSesionesActivas(
        $idUsuario,
        (string)($peticion['token_bearer'] ?? '')
    );

    Respuesta::exito($resultado, 200);
}

function revocarSesion(array $peticion, ?AuthService $authService = null): void
{
    $authService ??= resolverAuthService();
    $idUsuario = Auth::id();

    if ($idUsuario === null) {
        throw new ExcepcionApi(
            'Sesión de usuario inválida.',
            ErrorCodes::TOKEN_INVALIDO_O_EXPIRADO,
            401
        );
    }

    $idSesion = (string)($peticion['params']['id'] ?? '');
    $resultado = $authService->revocarSesionPuntual(
        $idUsuario,
        $idSesion,
        (string)($peticion['token_bearer'] ?? ''),
        Auth::idAcademia()
    );

    Respuesta::exito($resultado, 200);
}

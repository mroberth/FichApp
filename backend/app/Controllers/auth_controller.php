<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\Database;
use App\Core\Respuesta;
use App\DTOs\LoginDTO;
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

    return new AuthService($usuarioRepo, $sesionRepo, $rateLimitService, $db);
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

<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\DTOs\ActualizarUsuarioDTO;
use App\DTOs\CambiarEstadoUsuarioDTO;
use App\DTOs\CrearUsuarioDTO;
use App\DTOs\RestablecerClaveAdminDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\SesionTokenRepository;
use App\Repositories\UsuarioRepository;
use App\Services\UsuarioService;

function resolverUsuarioService(): UsuarioService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    $usuarioRepo = new UsuarioRepository($pdo);
    $sesionRepo = new SesionTokenRepository($pdo);
    $auditoriaRepo = new AuditoriaRepository($pdo);

    return new UsuarioService($usuarioRepo, $sesionRepo, $auditoriaRepo, $db);
}

function listar(array $peticion, ?UsuarioService $usuarioService = null): void
{
    $usuarioService ??= resolverUsuarioService();
    $idAcademia = ContextoTenant::obtener();

    if ($idAcademia === null) {
        throw new ExcepcionApi(
            'Contexto de academia no identificado.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $rol = isset($peticion['query']['rol']) ? (string)$peticion['query']['rol'] : null;
    $estado = isset($peticion['query']['estado']) ? (string)$peticion['query']['estado'] : null;

    $usuarios = $usuarioService->listar($idAcademia, $rol, $estado);

    Respuesta::exito($usuarios, 200);
}

function verificarDisponibilidad(array $peticion, ?UsuarioService $usuarioService = null): void
{
    $usuarioService ??= resolverUsuarioService();
    $idAcademia = ContextoTenant::obtener();

    if ($idAcademia === null) {
        throw new ExcepcionApi(
            'Contexto de academia no identificado.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $nombreUsuario = isset($peticion['query']['nombre_usuario']) ? (string)$peticion['query']['nombre_usuario'] : null;
    $tipoCedula = isset($peticion['query']['tipo_cedula']) ? (string)$peticion['query']['tipo_cedula'] : null;
    $cedula = isset($peticion['query']['cedula']) ? (string)$peticion['query']['cedula'] : null;
    $correo = isset($peticion['query']['correo']) ? (string)$peticion['query']['correo'] : null;
    $telefono = isset($peticion['query']['telefono']) ? (string)$peticion['query']['telefono'] : null;
    $excluirId = isset($peticion['query']['excluir_id']) ? (string)$peticion['query']['excluir_id'] : null;

    $disponibilidad = $usuarioService->verificarDisponibilidad(
        $idAcademia,
        $nombreUsuario,
        $tipoCedula,
        $cedula,
        $correo,
        $telefono,
        $excluirId
    );

    Respuesta::exito($disponibilidad, 200);
}

function obtener(array $peticion, ?UsuarioService $usuarioService = null): void
{
    $usuarioService ??= resolverUsuarioService();
    $idAcademia = ContextoTenant::obtener();

    if ($idAcademia === null) {
        throw new ExcepcionApi(
            'Contexto de academia no identificado.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $id = (string)($peticion['params']['id'] ?? '');
    if ($id === '') {
        throw new ExcepcionApi(
            'Identificador de usuario no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $usuario = $usuarioService->obtenerPorId($id, $idAcademia);

    Respuesta::exito($usuario, 200);
}

function crear(array $peticion, ?UsuarioService $usuarioService = null): void
{
    $usuarioService ??= resolverUsuarioService();
    $idAcademia = ContextoTenant::obtener();
    $idUsuarioEjecutor = Auth::id();

    if ($idAcademia === null || $idUsuarioEjecutor === null) {
        throw new ExcepcionApi(
            'Contexto de sesión o academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $dto = CrearUsuarioDTO::desdePeticion($peticion['body'] ?? []);
    $nuevoUsuario = $usuarioService->crear($dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($nuevoUsuario, 201);
}

function actualizar(array $peticion, ?UsuarioService $usuarioService = null): void
{
    $usuarioService ??= resolverUsuarioService();
    $idAcademia = ContextoTenant::obtener();
    $idUsuarioEjecutor = Auth::id();

    if ($idAcademia === null || $idUsuarioEjecutor === null) {
        throw new ExcepcionApi(
            'Contexto de sesión o academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $id = (string)($peticion['params']['id'] ?? '');
    if ($id === '') {
        throw new ExcepcionApi(
            'Identificador de usuario no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $dto = ActualizarUsuarioDTO::desdePeticion($peticion['body'] ?? []);
    $usuarioActualizado = $usuarioService->actualizar($id, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($usuarioActualizado, 200);
}

function cambiarEstado(array $peticion, ?UsuarioService $usuarioService = null): void
{
    $usuarioService ??= resolverUsuarioService();
    $idAcademia = ContextoTenant::obtener();
    $idUsuarioEjecutor = Auth::id();

    if ($idAcademia === null || $idUsuarioEjecutor === null) {
        throw new ExcepcionApi(
            'Contexto de sesión o academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $id = (string)($peticion['params']['id'] ?? '');
    if ($id === '') {
        throw new ExcepcionApi(
            'Identificador de usuario no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $dto = CambiarEstadoUsuarioDTO::desdePeticion($peticion['body'] ?? []);
    $usuarioActualizado = $usuarioService->cambiarEstado($id, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($usuarioActualizado, 200);
}

function restablecerClave(array $peticion, ?UsuarioService $usuarioService = null): void
{
    $usuarioService ??= resolverUsuarioService();
    $idAcademia = ContextoTenant::obtener();
    $idUsuarioEjecutor = Auth::id();

    if ($idAcademia === null || $idUsuarioEjecutor === null) {
        throw new ExcepcionApi(
            'Contexto de sesión o academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $id = (string)($peticion['params']['id'] ?? '');
    if ($id === '') {
        throw new ExcepcionApi(
            'Identificador de usuario no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $dto = RestablecerClaveAdminDTO::desdePeticion($peticion['body'] ?? []);
    $resultado = $usuarioService->restablecerClave($id, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($resultado, 200);
}

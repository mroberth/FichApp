<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\DTOs\ActualizarEquipoDTO;
use App\DTOs\CambiarEstadoEquipoDTO;
use App\DTOs\CrearEquipoDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\CategoriaRepository;
use App\Repositories\EquipoRepository;
use App\Services\EquipoService;

function resolverEquipoService(): EquipoService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    $equipoRepo = new EquipoRepository($pdo);
    $categoriaRepo = new CategoriaRepository($pdo);
    $auditoriaRepo = new AuditoriaRepository($pdo);

    return new EquipoService($equipoRepo, $categoriaRepo, $auditoriaRepo, $db);
}

function listarEquipos(array $peticion, ?EquipoService $equipoService = null): void
{
    $equipoService ??= resolverEquipoService();
    $idAcademia = ContextoTenant::obtener();

    if ($idAcademia === null) {
        throw new ExcepcionApi(
            'Contexto de academia no identificado.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $idCategoria = isset($peticion['query']['id_categoria']) ? (string)$peticion['query']['id_categoria'] : null;
    $genero = isset($peticion['query']['genero']) ? (string)$peticion['query']['genero'] : null;
    $estado = isset($peticion['query']['estado']) ? (string)$peticion['query']['estado'] : null;

    $equipos = $equipoService->listar($idAcademia, $idCategoria, $genero, $estado);
    Respuesta::exito($equipos, 200);
}

function obtenerEquipo(array $peticion, ?EquipoService $equipoService = null): void
{
    $equipoService ??= resolverEquipoService();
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
            'Identificador de equipo no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $equipo = $equipoService->obtenerPorId($id, $idAcademia);
    Respuesta::exito($equipo, 200);
}

function crearEquipo(array $peticion, ?EquipoService $equipoService = null): void
{
    $equipoService ??= resolverEquipoService();
    $idAcademia = ContextoTenant::obtener();
    $idUsuarioEjecutor = Auth::id();

    if ($idAcademia === null || $idUsuarioEjecutor === null) {
        throw new ExcepcionApi(
            'Contexto de sesión o academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $dto = CrearEquipoDTO::desdePeticion($peticion['body'] ?? []);
    $nuevoEquipo = $equipoService->crear($dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($nuevoEquipo, 201);
}

function actualizarEquipo(array $peticion, ?EquipoService $equipoService = null): void
{
    $equipoService ??= resolverEquipoService();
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
            'Identificador de equipo no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $dto = ActualizarEquipoDTO::desdePeticion($peticion['body'] ?? []);
    $equipoActualizado = $equipoService->actualizar($id, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($equipoActualizado, 200);
}

function cambiarEstadoEquipo(array $peticion, ?EquipoService $equipoService = null): void
{
    $equipoService ??= resolverEquipoService();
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
            'Identificador de equipo no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $dto = CambiarEstadoEquipoDTO::desdePeticion($peticion['body'] ?? []);
    $equipoActualizado = $equipoService->cambiarEstado($id, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($equipoActualizado, 200);
}

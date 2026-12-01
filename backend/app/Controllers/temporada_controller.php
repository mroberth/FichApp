<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\DTOs\ActualizarTemporadaDTO;
use App\DTOs\CrearTemporadaDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\TemporadaRepository;
use App\Services\TemporadaService;

function resolverTemporadaService(): TemporadaService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    $temporadaRepo = new TemporadaRepository($pdo);
    $auditoriaRepo = new AuditoriaRepository($pdo);

    return new TemporadaService($temporadaRepo, $auditoriaRepo, $db);
}

function listarTemporadas(array $peticion, ?TemporadaService $temporadaService = null): void
{
    $temporadaService ??= resolverTemporadaService();
    $idAcademia = ContextoTenant::obtener();

    if ($idAcademia === null) {
        throw new ExcepcionApi(
            'Contexto de academia no identificado.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $soloActiva = isset($peticion['query']['activa'])
        ? filter_var($peticion['query']['activa'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE)
        : null;

    $temporadas = $temporadaService->listar($idAcademia, $soloActiva);
    Respuesta::exito($temporadas, 200);
}

function obtenerTemporadaActiva(array $peticion, ?TemporadaService $temporadaService = null): void
{
    $temporadaService ??= resolverTemporadaService();
    $idAcademia = ContextoTenant::obtener();

    if ($idAcademia === null) {
        throw new ExcepcionApi(
            'Contexto de academia no identificado.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $temporada = $temporadaService->obtenerActiva($idAcademia);
    Respuesta::exito($temporada, 200);
}

function obtenerTemporada(array $peticion, ?TemporadaService $temporadaService = null): void
{
    $temporadaService ??= resolverTemporadaService();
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
            'Identificador de temporada no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $temporada = $temporadaService->obtenerPorId($id, $idAcademia);
    Respuesta::exito($temporada, 200);
}

function crearTemporada(array $peticion, ?TemporadaService $temporadaService = null): void
{
    $temporadaService ??= resolverTemporadaService();
    $idAcademia = ContextoTenant::obtener();
    $idUsuarioEjecutor = Auth::id();

    if ($idAcademia === null || $idUsuarioEjecutor === null) {
        throw new ExcepcionApi(
            'Contexto de sesión o academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $dto = CrearTemporadaDTO::desdePeticion($peticion['body'] ?? []);
    $nuevaTemporada = $temporadaService->crear($dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($nuevaTemporada, 201);
}

function actualizarTemporada(array $peticion, ?TemporadaService $temporadaService = null): void
{
    $temporadaService ??= resolverTemporadaService();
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
            'Identificador de temporada no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $dto = ActualizarTemporadaDTO::desdePeticion($peticion['body'] ?? []);
    $temporadaActualizada = $temporadaService->actualizar($id, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($temporadaActualizada, 200);
}

function activarTemporada(array $peticion, ?TemporadaService $temporadaService = null): void
{
    $temporadaService ??= resolverTemporadaService();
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
            'Identificador de temporada no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $temporadaActivada = $temporadaService->activar($id, $idAcademia, $idUsuarioEjecutor);
    Respuesta::exito($temporadaActivada, 200);
}

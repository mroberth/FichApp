<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\DTOs\ActualizarCategoriaDTO;
use App\DTOs\CambiarEstadoCategoriaDTO;
use App\DTOs\CrearCategoriaDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\CategoriaRepository;
use App\Services\CategoriaService;

function resolverCategoriaService(): CategoriaService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    $categoriaRepo = new CategoriaRepository($pdo);
    $auditoriaRepo = new AuditoriaRepository($pdo);

    return new CategoriaService($categoriaRepo, $auditoriaRepo, $db);
}

function listarCategorias(array $peticion, ?CategoriaService $categoriaService = null): void
{
    $categoriaService ??= resolverCategoriaService();
    $idAcademia = ContextoTenant::obtener();

    if ($idAcademia === null) {
        throw new ExcepcionApi(
            'Contexto de academia no identificado.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $modalidad = isset($peticion['query']['modalidad']) ? (string)$peticion['query']['modalidad'] : null;
    $estado = isset($peticion['query']['estado']) ? (string)$peticion['query']['estado'] : null;

    $categorias = $categoriaService->listar($idAcademia, $modalidad, $estado);
    Respuesta::exito($categorias, 200);
}

function obtenerCategoria(array $peticion, ?CategoriaService $categoriaService = null): void
{
    $categoriaService ??= resolverCategoriaService();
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
            'Identificador de categoría no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $categoria = $categoriaService->obtenerPorId($id, $idAcademia);
    Respuesta::exito($categoria, 200);
}

function crearCategoria(array $peticion, ?CategoriaService $categoriaService = null): void
{
    $categoriaService ??= resolverCategoriaService();
    $idAcademia = ContextoTenant::obtener();
    $idUsuarioEjecutor = Auth::id();

    if ($idAcademia === null || $idUsuarioEjecutor === null) {
        throw new ExcepcionApi(
            'Contexto de sesión o academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $dto = CrearCategoriaDTO::desdePeticion($peticion['body'] ?? []);
    $nuevaCategoria = $categoriaService->crear($dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($nuevaCategoria, 201);
}

function actualizarCategoria(array $peticion, ?CategoriaService $categoriaService = null): void
{
    $categoriaService ??= resolverCategoriaService();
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
            'Identificador de categoría no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $dto = ActualizarCategoriaDTO::desdePeticion($peticion['body'] ?? []);
    $categoriaActualizada = $categoriaService->actualizar($id, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($categoriaActualizada, 200);
}

function cambiarEstadoCategoria(array $peticion, ?CategoriaService $categoriaService = null): void
{
    $categoriaService ??= resolverCategoriaService();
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
            'Identificador de categoría no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $dto = CambiarEstadoCategoriaDTO::desdePeticion($peticion['body'] ?? []);
    $categoriaActualizada = $categoriaService->cambiarEstado($id, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($categoriaActualizada, 200);
}

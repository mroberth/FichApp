<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\DTOs\ActualizarRepresentanteDTO;
use App\DTOs\ActualizarVinculoFamiliarDTO;
use App\DTOs\CambiarEstadoRepresentanteDTO;
use App\DTOs\CrearRepresentanteDTO;
use App\DTOs\VincularRepresentanteDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\JugadorRepresentanteRepository;
use App\Repositories\JugadorRepository;
use App\Repositories\RepresentanteRepository;
use App\Services\RepresentanteService;

function resolverRepresentanteService(): RepresentanteService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    $representanteRepo = new RepresentanteRepository($pdo);
    $vinculoRepo = new JugadorRepresentanteRepository($pdo);
    $jugadorRepo = new JugadorRepository($pdo);
    $auditoriaRepo = new AuditoriaRepository($pdo);

    return new RepresentanteService(
        $representanteRepo,
        $vinculoRepo,
        $jugadorRepo,
        $auditoriaRepo,
        $db
    );
}

function listarRepresentantes(array $peticion, ?RepresentanteService $service = null): void
{
    $service ??= resolverRepresentanteService();
    $idAcademia = ContextoTenant::obtener();

    if ($idAcademia === null) {
        throw new ExcepcionApi(
            'Contexto de academia no identificado.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $estado = isset($peticion['query']['estado']) ? (string)$peticion['query']['estado'] : null;
    $termino = isset($peticion['query']['q']) ? (string)$peticion['query']['q'] : null;
    $limite = isset($peticion['query']['limite']) ? max(1, min(100, (int)$peticion['query']['limite'])) : 50;
    $offset = isset($peticion['query']['offset']) ? max(0, (int)$peticion['query']['offset']) : 0;

    $resultado = $service->listar($idAcademia, $estado, $termino, $limite, $offset);
    Respuesta::exito($resultado, 200);
}

function obtenerRepresentante(array $peticion, ?RepresentanteService $service = null): void
{
    $service ??= resolverRepresentanteService();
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
            'Identificador de representante no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $representante = $service->obtenerPorId($id, $idAcademia);
    Respuesta::exito($representante, 200);
}

function verificarDisponibilidadRepresentante(array $peticion, ?RepresentanteService $service = null): void
{
    $service ??= resolverRepresentanteService();
    $idAcademia = ContextoTenant::obtener();

    if ($idAcademia === null) {
        throw new ExcepcionApi(
            'Contexto de academia no identificado.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $tipoCedula = isset($peticion['query']['tipo_cedula']) ? (string)$peticion['query']['tipo_cedula'] : null;
    $cedula = isset($peticion['query']['cedula']) ? (string)$peticion['query']['cedula'] : null;
    $correo = isset($peticion['query']['correo']) ? (string)$peticion['query']['correo'] : null;
    $telefono = isset($peticion['query']['telefono']) ? (string)$peticion['query']['telefono'] : null;
    $excluirId = isset($peticion['query']['excluir_id']) ? (string)$peticion['query']['excluir_id'] : null;

    $resultado = $service->verificarDisponibilidad($idAcademia, $tipoCedula, $cedula, $correo, $telefono, $excluirId);
    Respuesta::exito($resultado, 200);
}

function buscarRepresentantePorDocumento(array $peticion, ?RepresentanteService $service = null): void
{
    $service ??= resolverRepresentanteService();
    $idAcademia = ContextoTenant::obtener();

    if ($idAcademia === null) {
        throw new ExcepcionApi(
            'Contexto de academia no identificado.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $tipoCedula = (string)($peticion['query']['tipo_cedula'] ?? '');
    $cedula = (string)($peticion['query']['cedula'] ?? '');

    $representante = $service->buscarPorDocumento($idAcademia, $tipoCedula, $cedula);
    Respuesta::exito($representante, 200);
}

function crearRepresentante(array $peticion, ?RepresentanteService $service = null): void
{
    $service ??= resolverRepresentanteService();
    $idAcademia = ContextoTenant::obtener();
    $idUsuarioEjecutor = Auth::id();

    if ($idAcademia === null || $idUsuarioEjecutor === null) {
        throw new ExcepcionApi(
            'Contexto de sesión o academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $dto = CrearRepresentanteDTO::desdePeticion($peticion['body'] ?? []);
    $nuevo = $service->crear($dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($nuevo, 201);
}

function actualizarRepresentante(array $peticion, ?RepresentanteService $service = null): void
{
    $service ??= resolverRepresentanteService();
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
            'Identificador de representante no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $dto = ActualizarRepresentanteDTO::desdePeticion($peticion['body'] ?? []);
    $actualizado = $service->actualizar($id, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($actualizado, 200);
}

function cambiarEstadoRepresentante(array $peticion, ?RepresentanteService $service = null): void
{
    $service ??= resolverRepresentanteService();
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
            'Identificador de representante no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $dto = CambiarEstadoRepresentanteDTO::desdePeticion($peticion['body'] ?? []);
    $actualizado = $service->cambiarEstado($id, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($actualizado, 200);
}

function listarRepresentantesDeJugador(array $peticion, ?RepresentanteService $service = null): void
{
    $service ??= resolverRepresentanteService();
    $idAcademia = ContextoTenant::obtener();

    if ($idAcademia === null) {
        throw new ExcepcionApi(
            'Contexto de academia no identificado.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $idJugador = (string)($peticion['params']['id'] ?? '');
    if ($idJugador === '') {
        throw new ExcepcionApi(
            'Identificador de atleta no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $resultado = $service->listarPorJugador($idJugador, $idAcademia);
    Respuesta::exito($resultado, 200);
}

function vincularRepresentanteAJugador(array $peticion, ?RepresentanteService $service = null): void
{
    $service ??= resolverRepresentanteService();
    $idAcademia = ContextoTenant::obtener();
    $idUsuarioEjecutor = Auth::id();

    if ($idAcademia === null || $idUsuarioEjecutor === null) {
        throw new ExcepcionApi(
            'Contexto de sesión o academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $idJugador = (string)($peticion['params']['id'] ?? '');
    if ($idJugador === '') {
        throw new ExcepcionApi(
            'Identificador de atleta no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $dto = VincularRepresentanteDTO::desdePeticion($peticion['body'] ?? []);
    $vinculo = $service->vincularAJugador($idJugador, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($vinculo, 201);
}

function actualizarVinculoFamiliar(array $peticion, ?RepresentanteService $service = null): void
{
    $service ??= resolverRepresentanteService();
    $idAcademia = ContextoTenant::obtener();
    $idUsuarioEjecutor = Auth::id();

    if ($idAcademia === null || $idUsuarioEjecutor === null) {
        throw new ExcepcionApi(
            'Contexto de sesión o academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $idJugador = (string)($peticion['params']['id'] ?? '');
    $idRepresentante = (string)($peticion['params']['idRepresentante'] ?? '');

    if ($idJugador === '' || $idRepresentante === '') {
        throw new ExcepcionApi(
            'Los identificadores del atleta y del representante son obligatorios.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $dto = ActualizarVinculoFamiliarDTO::desdePeticion($peticion['body'] ?? []);
    $vinculo = $service->actualizarVinculo($idJugador, $idRepresentante, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($vinculo, 200);
}

function desvincularRepresentanteDeJugador(array $peticion, ?RepresentanteService $service = null): void
{
    $service ??= resolverRepresentanteService();
    $idAcademia = ContextoTenant::obtener();
    $idUsuarioEjecutor = Auth::id();

    if ($idAcademia === null || $idUsuarioEjecutor === null) {
        throw new ExcepcionApi(
            'Contexto de sesión o academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $idJugador = (string)($peticion['params']['id'] ?? '');
    $idRepresentante = (string)($peticion['params']['idRepresentante'] ?? '');

    if ($idJugador === '' || $idRepresentante === '') {
        throw new ExcepcionApi(
            'Los identificadores del atleta y del representante son obligatorios.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $service->desvincularDeJugador($idJugador, $idRepresentante, $idAcademia, $idUsuarioEjecutor);
    Respuesta::exito(['mensaje' => 'Vínculo familiar eliminado exitosamente.'], 200);
}

<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\DTOs\ActualizarJugadorDTO;
use App\DTOs\CambiarEstadoJugadorDTO;
use App\DTOs\CrearJugadorDTO;
use App\DTOs\GuardarFichaMedicaDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\FichaMedicaRepository;
use App\Repositories\JugadorRepository;
use App\Services\JugadorService;

function resolverJugadorService(): JugadorService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    $jugadorRepo = new JugadorRepository($pdo);
    $fichaMedicaRepo = new FichaMedicaRepository($pdo);
    $auditoriaRepo = new AuditoriaRepository($pdo);

    return new JugadorService($jugadorRepo, $fichaMedicaRepo, $auditoriaRepo, $db);
}

function listarJugadores(array $peticion, ?JugadorService $jugadorService = null): void
{
    $jugadorService ??= resolverJugadorService();
    $idAcademia = ContextoTenant::obtener();

    if ($idAcademia === null) {
        throw new ExcepcionApi(
            'Contexto de academia no identificado.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $genero = isset($peticion['query']['genero']) ? (string)$peticion['query']['genero'] : null;
    $estado = isset($peticion['query']['estado']) ? (string)$peticion['query']['estado'] : null;
    $termino = isset($peticion['query']['q']) ? (string)$peticion['query']['q'] : null;
    $limite = isset($peticion['query']['limite']) ? max(1, min(100, (int)$peticion['query']['limite'])) : 50;
    $offset = isset($peticion['query']['offset']) ? max(0, (int)$peticion['query']['offset']) : 0;

    $resultado = $jugadorService->listar($idAcademia, $genero, $estado, $termino, $limite, $offset);
    Respuesta::exito($resultado, 200);
}

function obtenerJugador(array $peticion, ?JugadorService $jugadorService = null): void
{
    $jugadorService ??= resolverJugadorService();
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
            'Identificador de atleta no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $jugador = $jugadorService->obtenerPorId($id, $idAcademia);
    Respuesta::exito($jugador, 200);
}

function verificarDisponibilidadCedula(array $peticion, ?JugadorService $jugadorService = null): void
{
    $jugadorService ??= resolverJugadorService();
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
    $excluirId = isset($peticion['query']['excluir_id']) ? (string)$peticion['query']['excluir_id'] : null;

    $resultado = $jugadorService->verificarDisponibilidad($idAcademia, $tipoCedula, $cedula, $excluirId);
    Respuesta::exito($resultado, 200);
}

function crearJugador(array $peticion, ?JugadorService $jugadorService = null): void
{
    $jugadorService ??= resolverJugadorService();
    $idAcademia = ContextoTenant::obtener();
    $idUsuarioEjecutor = Auth::id();

    if ($idAcademia === null || $idUsuarioEjecutor === null) {
        throw new ExcepcionApi(
            'Contexto de sesión o academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    $body = $peticion['body'] ?? [];
    $dto = CrearJugadorDTO::desdePeticion($body);

    $fichaDto = null;
    if (isset($body['ficha_medica']) && is_array($body['ficha_medica'])) {
        $fichaDto = GuardarFichaMedicaDTO::desdePeticion($body['ficha_medica']);
    }

    $nuevoJugador = $jugadorService->crear($dto, $fichaDto, $idAcademia, $idUsuarioEjecutor);
    Respuesta::exito($nuevoJugador, 201);
}

function actualizarJugador(array $peticion, ?JugadorService $jugadorService = null): void
{
    $jugadorService ??= resolverJugadorService();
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
            'Identificador de atleta no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $dto = ActualizarJugadorDTO::desdePeticion($peticion['body'] ?? []);
    $jugadorActualizado = $jugadorService->actualizar($id, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($jugadorActualizado, 200);
}

function cambiarEstadoJugador(array $peticion, ?JugadorService $jugadorService = null): void
{
    $jugadorService ??= resolverJugadorService();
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
            'Identificador de atleta no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $dto = CambiarEstadoJugadorDTO::desdePeticion($peticion['body'] ?? []);
    $jugadorActualizado = $jugadorService->cambiarEstado($id, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($jugadorActualizado, 200);
}

function eliminarJugador(array $peticion, ?JugadorService $jugadorService = null): void
{
    $jugadorService ??= resolverJugadorService();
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
            'Identificador de atleta no suministrado.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    $jugadorService->eliminar($id, $idAcademia, $idUsuarioEjecutor);
    Respuesta::exito(['mensaje' => 'Atleta retirado del sistema exitosamente.'], 200);
}

function obtenerFichaMedica(array $peticion, ?JugadorService $jugadorService = null): void
{
    $jugadorService ??= resolverJugadorService();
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

    $ficha = $jugadorService->obtenerFichaMedica($idJugador, $idAcademia);
    Respuesta::exito($ficha, 200);
}

function guardarFichaMedica(array $peticion, ?JugadorService $jugadorService = null): void
{
    $jugadorService ??= resolverJugadorService();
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

    $dto = GuardarFichaMedicaDTO::desdePeticion($peticion['body'] ?? []);
    $ficha = $jugadorService->guardarFichaMedica($idJugador, $dto, $idAcademia, $idUsuarioEjecutor);

    Respuesta::exito($ficha, 200);
}

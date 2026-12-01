<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\DTOs\ActualizarAsignacionEntrenadorDTO;
use App\DTOs\ActualizarAsignacionJugadorDTO;
use App\DTOs\AsignarEntrenadorEquipoDTO;
use App\DTOs\AsignarJugadorEquipoDTO;
use App\Repositories\AsignacionEntrenadorRepository;
use App\Repositories\AsignacionJugadorRepository;
use App\Repositories\AuditoriaRepository;
use App\Repositories\EquipoRepository;
use App\Repositories\JugadorRepository;
use App\Repositories\TemporadaRepository;
use App\Repositories\UsuarioRepository;
use App\Services\AsignacionPlantelService;

function resolverAsignacionPlantelService(): AsignacionPlantelService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    return new AsignacionPlantelService(
        new AsignacionJugadorRepository($pdo),
        new AsignacionEntrenadorRepository($pdo),
        new EquipoRepository($pdo),
        new JugadorRepository($pdo),
        new TemporadaRepository($pdo),
        new UsuarioRepository($pdo),
        new AuditoriaRepository($pdo),
        $db
    );
}

function exigirContextoLectura(): array
{
    $idAcademia = ContextoTenant::obtener();
    $idUsuario = Auth::id();
    $rol = (string)(Auth::rol() ?? '');

    if ($idAcademia === null || $idUsuario === null || $rol === '') {
        throw new ExcepcionApi(
            'Contexto de sesión o academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    return [$idAcademia, $idUsuario, $rol];
}

function validarUuidParametro(string $valor, string $etiqueta): string
{
    $limpio = trim($valor);
    if ($limpio === '' || !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $limpio)) {
        throw new ExcepcionApi(
            "El identificador de {$etiqueta} es inválido o no tiene formato UUID.",
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    return $limpio;
}

function extraerIdTemporadaOpcional(array $peticion): ?string
{
    if (!isset($peticion['query']['id_temporada'])) {
        return null;
    }

    $valor = trim((string)$peticion['query']['id_temporada']);
    if ($valor === '') {
        return null;
    }

    return validarUuidParametro($valor, 'temporada');
}

function listarJugadoresDeEquipo(array $peticion, ?AsignacionPlantelService $service = null): void
{
    $service ??= resolverAsignacionPlantelService();
    [$idAcademia, $idUsuario, $rol] = exigirContextoLectura();

    $idEquipo = validarUuidParametro((string)($peticion['params']['id'] ?? ''), 'equipo');
    $idTemporada = extraerIdTemporadaOpcional($peticion);

    $resultado = $service->listarJugadoresDeEquipo($idEquipo, $idAcademia, $idUsuario, $rol, $idTemporada);
    Respuesta::exito($resultado, 200);
}

function listarEquiposDeJugador(array $peticion, ?AsignacionPlantelService $service = null): void
{
    $service ??= resolverAsignacionPlantelService();
    [$idAcademia, $idUsuario, $rol] = exigirContextoLectura();

    $idJugador = validarUuidParametro((string)($peticion['params']['id'] ?? ''), 'atleta');
    $idTemporada = extraerIdTemporadaOpcional($peticion);
    $todas = filter_var($peticion['query']['todas'] ?? false, FILTER_VALIDATE_BOOLEAN);

    $resultado = $service->listarEquiposDeJugador(
        $idJugador,
        $idAcademia,
        $idUsuario,
        $rol,
        $idTemporada,
        $todas
    );
    Respuesta::exito($resultado, 200);
}

function asignarJugadorAEquipo(array $peticion, ?AsignacionPlantelService $service = null): void
{
    $service ??= resolverAsignacionPlantelService();
    [$idAcademia, $idUsuario] = exigirContextoLectura();

    $idEquipo = validarUuidParametro((string)($peticion['params']['id'] ?? ''), 'equipo');
    $dto = AsignarJugadorEquipoDTO::desdePeticion($peticion['body'] ?? []);

    $asignacion = $service->asignarJugador($idEquipo, $dto, $idAcademia, $idUsuario);
    Respuesta::exito($asignacion, 201);
}

function actualizarAsignacionJugador(array $peticion, ?AsignacionPlantelService $service = null): void
{
    $service ??= resolverAsignacionPlantelService();
    [$idAcademia, $idUsuario] = exigirContextoLectura();

    $idEquipo = validarUuidParametro((string)($peticion['params']['id'] ?? ''), 'equipo');
    $idAsignacion = validarUuidParametro((string)($peticion['params']['idAsignacion'] ?? ''), 'asignación');
    $dto = ActualizarAsignacionJugadorDTO::desdePeticion($peticion['body'] ?? []);

    $actualizada = $service->actualizarAsignacionJugador($idEquipo, $idAsignacion, $dto, $idAcademia, $idUsuario);
    Respuesta::exito($actualizada, 200);
}

function retirarJugadorDeEquipo(array $peticion, ?AsignacionPlantelService $service = null): void
{
    $service ??= resolverAsignacionPlantelService();
    [$idAcademia, $idUsuario] = exigirContextoLectura();

    $idEquipo = validarUuidParametro((string)($peticion['params']['id'] ?? ''), 'equipo');
    $idAsignacion = validarUuidParametro((string)($peticion['params']['idAsignacion'] ?? ''), 'asignación');

    $service->retirarJugador($idEquipo, $idAsignacion, $idAcademia, $idUsuario);
    Respuesta::exito(['mensaje' => 'Atleta retirado del plantel exitosamente.'], 200);
}

function listarCuerpoTecnicoDeEquipo(array $peticion, ?AsignacionPlantelService $service = null): void
{
    $service ??= resolverAsignacionPlantelService();
    [$idAcademia, $idUsuario, $rol] = exigirContextoLectura();

    $idEquipo = validarUuidParametro((string)($peticion['params']['id'] ?? ''), 'equipo');
    $idTemporada = extraerIdTemporadaOpcional($peticion);

    $resultado = $service->listarCuerpoTecnicoDeEquipo($idEquipo, $idAcademia, $idUsuario, $rol, $idTemporada);
    Respuesta::exito($resultado, 200);
}

function listarMisEquipos(array $peticion, ?AsignacionPlantelService $service = null): void
{
    $service ??= resolverAsignacionPlantelService();
    [$idAcademia, $idUsuario, $rol] = exigirContextoLectura();

    $idTemporada = extraerIdTemporadaOpcional($peticion);

    $resultado = $service->listarEquiposDeEntrenador(
        $idUsuario,
        $idAcademia,
        $idUsuario,
        $rol,
        $idTemporada,
        false
    );
    Respuesta::exito($resultado, 200);
}

function listarEquiposDeEntrenador(array $peticion, ?AsignacionPlantelService $service = null): void
{
    $service ??= resolverAsignacionPlantelService();
    [$idAcademia, $idUsuario, $rol] = exigirContextoLectura();

    $idEntrenador = validarUuidParametro((string)($peticion['params']['id'] ?? ''), 'entrenador');
    $idTemporada = extraerIdTemporadaOpcional($peticion);

    $resultado = $service->listarEquiposDeEntrenador(
        $idEntrenador,
        $idAcademia,
        $idUsuario,
        $rol,
        $idTemporada,
        true
    );
    Respuesta::exito($resultado, 200);
}

function asignarEntrenadorAEquipo(array $peticion, ?AsignacionPlantelService $service = null): void
{
    $service ??= resolverAsignacionPlantelService();
    [$idAcademia, $idUsuario] = exigirContextoLectura();

    $idEquipo = validarUuidParametro((string)($peticion['params']['id'] ?? ''), 'equipo');
    $dto = AsignarEntrenadorEquipoDTO::desdePeticion($peticion['body'] ?? []);

    $asignacion = $service->asignarEntrenador($idEquipo, $dto, $idAcademia, $idUsuario);
    Respuesta::exito($asignacion, 201);
}

function actualizarRolEntrenador(array $peticion, ?AsignacionPlantelService $service = null): void
{
    $service ??= resolverAsignacionPlantelService();
    [$idAcademia, $idUsuario] = exigirContextoLectura();

    $idEquipo = validarUuidParametro((string)($peticion['params']['id'] ?? ''), 'equipo');
    $idAsignacion = validarUuidParametro((string)($peticion['params']['idAsignacion'] ?? ''), 'asignación');
    $dto = ActualizarAsignacionEntrenadorDTO::desdePeticion($peticion['body'] ?? []);

    $actualizada = $service->actualizarRolEntrenador($idEquipo, $idAsignacion, $dto, $idAcademia, $idUsuario);
    Respuesta::exito($actualizada, 200);
}

function retirarEntrenadorDeEquipo(array $peticion, ?AsignacionPlantelService $service = null): void
{
    $service ??= resolverAsignacionPlantelService();
    [$idAcademia, $idUsuario] = exigirContextoLectura();

    $idEquipo = validarUuidParametro((string)($peticion['params']['id'] ?? ''), 'equipo');
    $idAsignacion = validarUuidParametro((string)($peticion['params']['idAsignacion'] ?? ''), 'asignación');

    $service->retirarEntrenador($idEquipo, $idAsignacion, $idAcademia, $idUsuario);
    Respuesta::exito(['mensaje' => 'Entrenador retirado del cuerpo técnico exitosamente.'], 200);
}

<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\DTOs\CrearSesionAsistenciaDTO;
use App\DTOs\GuardarRegistrosAsistenciaDTO;
use App\DTOs\SincronizarAsistenciaDTO;
use App\Repositories\AsignacionEntrenadorRepository;
use App\Repositories\AsignacionJugadorRepository;
use App\Repositories\AuditoriaRepository;
use App\Repositories\EquipoRepository;
use App\Repositories\RegistroAsistenciaRepository;
use App\Repositories\SesionAsistenciaRepository;
use App\Repositories\TemporadaRepository;
use App\Services\AsistenciaService;

function resolverAsistenciaService(): AsistenciaService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    return new AsistenciaService(
        new SesionAsistenciaRepository($pdo),
        new RegistroAsistenciaRepository($pdo),
        new EquipoRepository($pdo),
        new TemporadaRepository($pdo),
        new AsignacionEntrenadorRepository($pdo),
        new AsignacionJugadorRepository($pdo),
        new AuditoriaRepository($pdo),
        $db
    );
}

function exigirContextoAsistencia(): array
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

function validarUuidAsistencia(string $valor, string $etiqueta): string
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

function extraerFechaQueryOpcional(array $peticion, string $clave): ?string
{
    if (!isset($peticion['query'][$clave])) {
        return null;
    }

    $valor = trim((string)$peticion['query'][$clave]);
    if ($valor === '') {
        return null;
    }

    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $valor)) {
        throw new ExcepcionApi(
            "El parámetro '{$clave}' debe tener formato de fecha YYYY-MM-DD.",
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    return $valor;
}

function extraerUuidQueryOpcional(array $peticion, string $clave, string $etiqueta): ?string
{
    if (!isset($peticion['query'][$clave])) {
        return null;
    }

    $valor = trim((string)$peticion['query'][$clave]);
    if ($valor === '') {
        return null;
    }

    return validarUuidAsistencia($valor, $etiqueta);
}

function listarSesionesAsistencia(array $peticion, ?AsistenciaService $service = null): void
{
    $service ??= resolverAsistenciaService();
    [$idAcademia, $idUsuario, $rol] = exigirContextoAsistencia();

    $idEquipo = extraerUuidQueryOpcional($peticion, 'id_equipo', 'equipo');
    $idTemporada = extraerUuidQueryOpcional($peticion, 'id_temporada', 'temporada');
    $fechaDesde = extraerFechaQueryOpcional($peticion, 'fecha_desde');
    $fechaHasta = extraerFechaQueryOpcional($peticion, 'fecha_hasta');

    $resultado = $service->listarSesiones(
        $idAcademia,
        $idUsuario,
        $rol,
        $idEquipo,
        $idTemporada,
        $fechaDesde,
        $fechaHasta
    );

    Respuesta::exito($resultado, 200);
}

function obtenerDetalleSesionAsistencia(array $peticion, ?AsistenciaService $service = null): void
{
    $service ??= resolverAsistenciaService();
    [$idAcademia, $idUsuario, $rol] = exigirContextoAsistencia();

    $idSesion = validarUuidAsistencia((string)($peticion['params']['id'] ?? ''), 'sesión');
    $resultado = $service->obtenerSesionDetalle($idSesion, $idAcademia, $idUsuario, $rol);

    Respuesta::exito($resultado, 200);
}

function crearSesionAsistencia(array $peticion, ?AsistenciaService $service = null): void
{
    $service ??= resolverAsistenciaService();
    [$idAcademia, $idUsuario, $rol] = exigirContextoAsistencia();

    $dto = CrearSesionAsistenciaDTO::desdePeticion($peticion['body'] ?? []);
    $sesion = $service->crearSesion($dto, $idAcademia, $idUsuario, $rol);

    Respuesta::exito($sesion, 201);
}

function guardarRegistrosAsistencia(array $peticion, ?AsistenciaService $service = null): void
{
    $service ??= resolverAsistenciaService();
    [$idAcademia, $idUsuario, $rol] = exigirContextoAsistencia();

    $idSesion = validarUuidAsistencia((string)($peticion['params']['id'] ?? ''), 'sesión');
    $dto = GuardarRegistrosAsistenciaDTO::desdePeticion($peticion['body'] ?? []);
    $resultado = $service->guardarRegistros($idSesion, $dto, $idAcademia, $idUsuario, $rol);

    Respuesta::exito($resultado, 200);
}

function sincronizarAsistencias(array $peticion, ?AsistenciaService $service = null): void
{
    $service ??= resolverAsistenciaService();
    [$idAcademia, $idUsuario, $rol] = exigirContextoAsistencia();

    $dto = SincronizarAsistenciaDTO::desdePeticion($peticion['body'] ?? []);
    $resultado = $service->sincronizarLote($dto, $idAcademia, $idUsuario, $rol);

    Respuesta::exito($resultado, 200);
}

<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Respuesta;
use App\DTOs\CrearSesionAsistenciaDTO;
use App\DTOs\GuardarRegistrosAsistenciaDTO;
use App\DTOs\SincronizarAsistenciaLoteDTO;
use App\Repositories\AsignacionEntrenadorRepository;
use App\Repositories\AuditoriaRepository;
use App\Repositories\EquipoRepository;
use App\Repositories\JugadorRepository;
use App\Repositories\RegistroAsistenciaRepository;
use App\Repositories\SesionAsistenciaRepository;
use App\Repositories\TemporadaRepository;
use App\Services\AsistenciaService;

function _asistenciaService(): AsistenciaService
{
    return new AsistenciaService(
        new SesionAsistenciaRepository(),
        new RegistroAsistenciaRepository(),
        new EquipoRepository(),
        new TemporadaRepository(),
        new JugadorRepository(),
        new AsignacionEntrenadorRepository(),
        new AuditoriaRepository(),
    );
}

function listarSesiones(array $peticion): void
{
    $filtros = [
        'id_equipo' => $peticion['query']['id_equipo'] ?? null,
        'id_temporada' => $peticion['query']['id_temporada'] ?? null,
        'fecha_desde' => $peticion['query']['fecha_desde'] ?? null,
        'fecha_hasta' => $peticion['query']['fecha_hasta'] ?? null,
    ];

    $sesiones = _asistenciaService()->listarSesiones($filtros);
    Respuesta::exito(['sesiones' => $sesiones]);
}

function obtenerSesion(array $peticion): void
{
    $idSesion = (string) ($peticion['params']['id'] ?? '');
    $detalle = _asistenciaService()->obtenerDetalleSesion($idSesion);
    Respuesta::exito($detalle);
}

function crearSesion(array $peticion): void
{
    $dto = CrearSesionAsistenciaDTO::desdeArray($peticion['body'] ?? []);
    $sesion = _asistenciaService()->crearSesion($dto);
    Respuesta::exito(['sesion' => $sesion], 201);
}

function registrarPaseLista(array $peticion): void
{
    $idSesion = (string) ($peticion['params']['id'] ?? '');
    $dto = GuardarRegistrosAsistenciaDTO::desdeArray($peticion['body'] ?? []);
    $registros = _asistenciaService()->guardarRegistros($idSesion, $dto);
    Respuesta::exito(['registros' => $registros]);
}

function sincronizarLote(array $peticion): void
{
    $dto = SincronizarAsistenciaLoteDTO::desdeArray($peticion['body'] ?? []);
    $resumen = _asistenciaService()->sincronizarLote($dto);
    Respuesta::exito($resumen);
}

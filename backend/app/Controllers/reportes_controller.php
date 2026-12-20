<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\DTOs\ConsultarReporteAsistenciaDTO;
use App\DTOs\ConsultarReporteDeportivoDTO;
use App\Repositories\GastoRepository;
use App\Repositories\MovimientoSaldoFavorRepository;
use App\Repositories\ObligacionRepository;
use App\Repositories\PagoRepository;
use App\Repositories\PoliticaCobranzaRepository;
use App\Repositories\ReporteAsistenciaRepository;
use App\Repositories\ReporteDeportivoRepository;
use App\Repositories\ReporteFinancieroRepository;
use App\Repositories\TasaCambioRepository;
use App\Services\ReporteAsistenciaService;
use App\Services\ReporteDeportivoService;
use App\Services\ReporteFinancieroService;

function resolverReporteFinancieroService(): ReporteFinancieroService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    return new ReporteFinancieroService(
        new ReporteFinancieroRepository($pdo),
        new PagoRepository($pdo),
        new GastoRepository($pdo),
        new ObligacionRepository($pdo),
        new MovimientoSaldoFavorRepository($pdo),
        new TasaCambioRepository($pdo),
        new PoliticaCobranzaRepository($pdo)
    );
}

function exigirAcademiaReporte(): string
{
    $idAcademia = ContextoTenant::obtener();

    if ($idAcademia === null || $idAcademia === '') {
        throw new ExcepcionApi(
            'Contexto de academia no válido para consultar reportes.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    return $idAcademia;
}

function resolverReporteAsistenciaService(): ReporteAsistenciaService
{
    $pdo = Database::obtenerInstancia()->obtenerPdo();

    return new ReporteAsistenciaService(
        new ReporteAsistenciaRepository($pdo),
        new ReporteFinancieroRepository($pdo)
    );
}

function resolverReporteDeportivoService(): ReporteDeportivoService
{
    $pdo = Database::obtenerInstancia()->obtenerPdo();

    return new ReporteDeportivoService(
        new ReporteDeportivoRepository($pdo),
        new ReporteFinancieroRepository($pdo)
    );
}

function obtenerReporteFinanzas(array $peticion, ?ReporteFinancieroService $service = null): void
{
    $service ??= resolverReporteFinancieroService();
    $idAcademia = exigirAcademiaReporte();

    $query = $peticion['query'] ?? [];
    $fechaDesde = isset($query['fecha_desde']) && trim((string)$query['fecha_desde']) !== ''
        ? trim((string)$query['fecha_desde'])
        : null;
    $fechaHasta = isset($query['fecha_hasta']) && trim((string)$query['fecha_hasta']) !== ''
        ? trim((string)$query['fecha_hasta'])
        : null;
    $meses = isset($query['meses']) && is_numeric($query['meses'])
        ? (int)$query['meses']
        : 6;

    $reporte = $service->generarReporteFinanzas($idAcademia, $fechaDesde, $fechaHasta, $meses);
    Respuesta::exito($reporte, 200);
}

function obtenerReporteAsistencia(array $peticion, ?ReporteAsistenciaService $service = null): void
{
    $service ??= resolverReporteAsistenciaService();
    $idAcademia = exigirAcademiaReporte();
    $dto = ConsultarReporteAsistenciaDTO::desdeQuery($peticion['query'] ?? []);

    $reporte = $service->generarReporteAsistencia($idAcademia, $dto);
    Respuesta::exito($reporte, 200);
}

function obtenerReporteDeportivo(array $peticion, ?ReporteDeportivoService $service = null): void
{
    $service ??= resolverReporteDeportivoService();
    $idAcademia = exigirAcademiaReporte();
    $dto = ConsultarReporteDeportivoDTO::desdeQuery($peticion['query'] ?? []);

    $reporte = $service->generarReporteDeportivo($idAcademia, $dto);
    Respuesta::exito($reporte, 200);
}

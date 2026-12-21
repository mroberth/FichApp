<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\DTOs\AnularGastoDTO;
use App\DTOs\AplicarSaldoFavorDTO;
use App\DTOs\CrearAjusteObligacionDTO;
use App\DTOs\CrearGastoDTO;
use App\DTOs\CrearObligacionDTO;
use App\DTOs\GenerarMensualidadesLoteDTO;
use App\DTOs\RegistrarPagoDTO;
use App\DTOs\RevertirConsumoSaldoFavorDTO;
use App\DTOs\RevertirPagoDTO;
use App\Repositories\AcademiaRepository;
use App\Repositories\AjusteObligacionRepository;
use App\Repositories\AuditoriaRepository;
use App\Repositories\ExcepcionCobroRepository;
use App\Repositories\GastoRepository;
use App\Repositories\ImputacionPagoRepository;
use App\Repositories\JugadorRepository;
use App\Repositories\JugadorRepresentanteRepository;
use App\Repositories\MovimientoSaldoFavorRepository;
use App\Repositories\ObligacionRepository;
use App\Repositories\PagoRepository;
use App\Repositories\PoliticaCobranzaRepository;
use App\Repositories\RepresentanteRepository;
use App\Repositories\TasaCambioRepository;
use App\Services\CobranzaService;
use App\Services\GastoYResumenService;
use App\Services\ObligacionService;

require_once __DIR__ . '/finanzas_config_controller.php';

function resolverObligacionService(): ObligacionService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    return new ObligacionService(
        new ObligacionRepository($pdo),
        new PoliticaCobranzaRepository($pdo),
        new ExcepcionCobroRepository($pdo),
        new AjusteObligacionRepository($pdo),
        new ImputacionPagoRepository($pdo),
        new MovimientoSaldoFavorRepository($pdo),
        new JugadorRepository($pdo),
        new JugadorRepresentanteRepository($pdo),
        new TasaCambioRepository($pdo),
        new AuditoriaRepository($pdo),
        $db
    );
}

function resolverCobranzaService(): CobranzaService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();
    $obligacionService = resolverObligacionService();

    return new CobranzaService(
        new PagoRepository($pdo),
        new ImputacionPagoRepository($pdo),
        new ObligacionRepository($pdo),
        new MovimientoSaldoFavorRepository($pdo),
        new TasaCambioRepository($pdo),
        new RepresentanteRepository($pdo),
        new JugadorRepresentanteRepository($pdo),
        $obligacionService,
        new AuditoriaRepository($pdo),
        $db,
        new AcademiaRepository($pdo)
    );
}

function resolverGastoYResumenService(): GastoYResumenService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    return new GastoYResumenService(
        new GastoRepository($pdo),
        new PagoRepository($pdo),
        new ObligacionRepository($pdo),
        new MovimientoSaldoFavorRepository($pdo),
        new TasaCambioRepository($pdo),
        new PoliticaCobranzaRepository($pdo),
        new AuditoriaRepository($pdo),
        $db
    );
}

function extraerFechaQueryFinanzas(array $peticion, string $clave): ?string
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
            "El parámetro '{$clave}' debe tener formato YYYY-MM-DD.",
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    return $valor;
}

function extraerUuidQueryFinanzas(array $peticion, string $clave, string $etiqueta): ?string
{
    if (!isset($peticion['query'][$clave])) {
        return null;
    }

    $valor = trim((string)$peticion['query'][$clave]);
    if ($valor === '') {
        return null;
    }

    return validarUuidFinanzas($valor, $etiqueta);
}

// =========================================================================
// Resumen Financiero / KPIs
// =========================================================================

function obtenerResumenFinanciero(array $peticion, ?GastoYResumenService $service = null): void
{
    $service ??= resolverGastoYResumenService();
    [$idAcademia] = exigirContextoFinanzas();

    $fechaDesde = extraerFechaQueryFinanzas($peticion, 'fecha_desde');
    $fechaHasta = extraerFechaQueryFinanzas($peticion, 'fecha_hasta');

    Respuesta::exito($service->obtenerResumenFinanciero($idAcademia, $fechaDesde, $fechaHasta), 200);
}

// =========================================================================
// RF-FIN-04: Obligaciones, Lote de Mensualidades y Ajustes
// =========================================================================

function listarObligaciones(array $peticion, ?ObligacionService $service = null): void
{
    $service ??= resolverObligacionService();
    [$idAcademia] = exigirContextoFinanzas();
    [$limite, $offset] = extraerPaginacionFinanzas($peticion, 50);

    $idJugador = extraerUuidQueryFinanzas($peticion, 'id_jugador', 'jugador');
    $idRepresentante = extraerUuidQueryFinanzas($peticion, 'id_representante', 'representante');
    $estado = isset($peticion['query']['estado']) && trim((string)$peticion['query']['estado']) !== ''
        ? strtolower(trim((string)$peticion['query']['estado']))
        : null;
    $concepto = isset($peticion['query']['concepto']) && trim((string)$peticion['query']['concepto']) !== ''
        ? strtolower(trim((string)$peticion['query']['concepto']))
        : null;
    $periodoInicio = extraerFechaQueryFinanzas($peticion, 'periodo_inicio');
    $termino = isset($peticion['query']['q']) ? trim((string)$peticion['query']['q']) : null;

    Respuesta::exito($service->listarObligaciones(
        $idAcademia,
        $idJugador,
        $idRepresentante,
        $estado,
        $concepto,
        $periodoInicio,
        $termino,
        $limite,
        $offset
    ), 200);
}

function obtenerObligacionDetalle(array $peticion, ?ObligacionService $service = null): void
{
    $service ??= resolverObligacionService();
    [$idAcademia] = exigirContextoFinanzas();

    $id = validarUuidFinanzas((string)($peticion['params']['id'] ?? ''), 'obligación');
    Respuesta::exito($service->obtenerObligacionDetalle($id, $idAcademia), 200);
}

function crearObligacion(array $peticion, ?ObligacionService $service = null): void
{
    $service ??= resolverObligacionService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $dto = CrearObligacionDTO::desdePeticion($peticion['body'] ?? []);
    $obligacion = $service->crearObligacion($dto, $idAcademia, $idUsuario);

    Respuesta::exito($obligacion, 201);
}

function generarMensualidadesLote(array $peticion, ?ObligacionService $service = null): void
{
    $service ??= resolverObligacionService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $dto = GenerarMensualidadesLoteDTO::desdePeticion($peticion['body'] ?? []);
    $resultado = $service->generarMensualidadesLote($dto, $idAcademia, $idUsuario);

    Respuesta::exito($resultado, 201);
}

function aplicarAjusteObligacion(array $peticion, ?ObligacionService $service = null): void
{
    $service ??= resolverObligacionService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $id = validarUuidFinanzas((string)($peticion['params']['id'] ?? ''), 'obligación');
    $dto = CrearAjusteObligacionDTO::desdePeticion($peticion['body'] ?? []);
    $resultado = $service->aplicarAjusteManual($id, $dto, $idAcademia, $idUsuario);

    Respuesta::exito($resultado, 201);
}

// =========================================================================
// RF-FIN-05 a RF-FIN-09: Pagos, Reversiones y Saldo a Favor
// =========================================================================

function listarPagos(array $peticion, ?CobranzaService $service = null): void
{
    $service ??= resolverCobranzaService();
    [$idAcademia] = exigirContextoFinanzas();
    [$limite, $offset] = extraerPaginacionFinanzas($peticion, 50);

    $idRepresentante = extraerUuidQueryFinanzas($peticion, 'id_representante', 'representante');
    $estado = isset($peticion['query']['estado']) && trim((string)$peticion['query']['estado']) !== ''
        ? strtolower(trim((string)$peticion['query']['estado']))
        : null;
    $metodoPago = isset($peticion['query']['metodo_pago']) && trim((string)$peticion['query']['metodo_pago']) !== ''
        ? strtolower(trim((string)$peticion['query']['metodo_pago']))
        : null;
    $moneda = isset($peticion['query']['moneda']) && trim((string)$peticion['query']['moneda']) !== ''
        ? strtoupper(trim((string)$peticion['query']['moneda']))
        : null;
    $fechaDesde = extraerFechaQueryFinanzas($peticion, 'fecha_desde');
    $fechaHasta = extraerFechaQueryFinanzas($peticion, 'fecha_hasta');

    Respuesta::exito($service->listarPagos(
        $idAcademia,
        $idRepresentante,
        $estado,
        $metodoPago,
        $moneda,
        $fechaDesde,
        $fechaHasta,
        $limite,
        $offset
    ), 200);
}

function obtenerPagoDetalle(array $peticion, ?CobranzaService $service = null): void
{
    $service ??= resolverCobranzaService();
    [$idAcademia] = exigirContextoFinanzas();

    $id = validarUuidFinanzas((string)($peticion['params']['id'] ?? ''), 'pago');
    Respuesta::exito($service->obtenerPagoDetalle($id, $idAcademia), 200);
}

function registrarPago(array $peticion, ?CobranzaService $service = null): void
{
    $service ??= resolverCobranzaService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $dto = RegistrarPagoDTO::desdePeticion($peticion['body'] ?? []);
    $resultado = $service->registrarPago($dto, $idAcademia, $idUsuario);
    $codigoHttp = !empty($resultado['idempotente']) ? 200 : 201;

    Respuesta::exito($resultado, $codigoHttp);
}

function revertirPago(array $peticion, ?CobranzaService $service = null): void
{
    $service ??= resolverCobranzaService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $id = validarUuidFinanzas((string)($peticion['params']['id'] ?? ''), 'pago');
    $dto = RevertirPagoDTO::desdePeticion($peticion['body'] ?? []);
    $resultado = $service->revertirPago($id, $dto, $idAcademia, $idUsuario);

    Respuesta::exito($resultado, 200);
}

function obtenerEstadoCuentaRepresentante(array $peticion, ?CobranzaService $service = null): void
{
    $service ??= resolverCobranzaService();
    [$idAcademia] = exigirContextoFinanzas();

    $id = validarUuidFinanzas((string)($peticion['params']['id'] ?? ''), 'representante');
    Respuesta::exito($service->obtenerEstadoCuentaRepresentante($id, $idAcademia), 200);
}

function listarSaldosFavor(array $peticion, ?CobranzaService $service = null): void
{
    $service ??= resolverCobranzaService();
    [$idAcademia] = exigirContextoFinanzas();
    $soloPositivos = filter_var($peticion['query']['solo_positivos'] ?? true, FILTER_VALIDATE_BOOLEAN);

    Respuesta::exito($service->listarSaldosFavorAcademia($idAcademia, $soloPositivos), 200);
}

function obtenerSaldoFavorRepresentante(array $peticion, ?CobranzaService $service = null): void
{
    $service ??= resolverCobranzaService();
    [$idAcademia] = exigirContextoFinanzas();

    $id = validarUuidFinanzas((string)($peticion['params']['id'] ?? ''), 'representante');
    Respuesta::exito($service->obtenerSaldoFavorRepresentante($id, $idAcademia), 200);
}

function aplicarSaldoFavor(array $peticion, ?CobranzaService $service = null): void
{
    $service ??= resolverCobranzaService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $dto = AplicarSaldoFavorDTO::desdePeticion($peticion['body'] ?? []);
    $resultado = $service->aplicarSaldoFavor($dto, $idAcademia, $idUsuario);

    Respuesta::exito($resultado, 201);
}

function revertirConsumoSaldoFavor(array $peticion, ?CobranzaService $service = null): void
{
    $service ??= resolverCobranzaService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $id = validarUuidFinanzas((string)($peticion['params']['id'] ?? ''), 'movimiento de saldo a favor');
    $dto = RevertirConsumoSaldoFavorDTO::desdePeticion($peticion['body'] ?? []);
    $resultado = $service->revertirConsumoSaldoFavor($id, $dto, $idAcademia, $idUsuario);

    Respuesta::exito($resultado, 200);
}

// =========================================================================
// RF-FIN-10: Egresos Operativos
// =========================================================================

function listarGastos(array $peticion, ?GastoYResumenService $service = null): void
{
    $service ??= resolverGastoYResumenService();
    [$idAcademia] = exigirContextoFinanzas();
    [$limite, $offset] = extraerPaginacionFinanzas($peticion, 50);

    $categoria = isset($peticion['query']['categoria']) && trim((string)$peticion['query']['categoria']) !== ''
        ? strtolower(trim((string)$peticion['query']['categoria']))
        : null;
    $estado = isset($peticion['query']['estado']) && trim((string)$peticion['query']['estado']) !== ''
        ? strtolower(trim((string)$peticion['query']['estado']))
        : null;
    $moneda = isset($peticion['query']['moneda']) && trim((string)$peticion['query']['moneda']) !== ''
        ? strtoupper(trim((string)$peticion['query']['moneda']))
        : null;
    $fechaDesde = extraerFechaQueryFinanzas($peticion, 'fecha_desde');
    $fechaHasta = extraerFechaQueryFinanzas($peticion, 'fecha_hasta');

    Respuesta::exito($service->listarGastos(
        $idAcademia,
        $categoria,
        $estado,
        $moneda,
        $fechaDesde,
        $fechaHasta,
        $limite,
        $offset
    ), 200);
}

function obtenerGastoDetalle(array $peticion, ?GastoYResumenService $service = null): void
{
    $service ??= resolverGastoYResumenService();
    [$idAcademia] = exigirContextoFinanzas();

    $id = validarUuidFinanzas((string)($peticion['params']['id'] ?? ''), 'gasto');
    Respuesta::exito($service->obtenerGasto($id, $idAcademia), 200);
}

function registrarGasto(array $peticion, ?GastoYResumenService $service = null): void
{
    $service ??= resolverGastoYResumenService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $dto = CrearGastoDTO::desdePeticion($peticion['body'] ?? []);
    $gasto = $service->registrarGasto($dto, $idAcademia, $idUsuario);
    $codigoHttp = !empty($gasto['idempotente']) ? 200 : 201;

    Respuesta::exito($gasto, $codigoHttp);
}

function anularGasto(array $peticion, ?GastoYResumenService $service = null): void
{
    $service ??= resolverGastoYResumenService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $id = validarUuidFinanzas((string)($peticion['params']['id'] ?? ''), 'gasto');
    $dto = AnularGastoDTO::desdePeticion($peticion['body'] ?? []);
    $gasto = $service->anularGasto($id, $dto, $idAcademia, $idUsuario);

    Respuesta::exito($gasto, 200);
}

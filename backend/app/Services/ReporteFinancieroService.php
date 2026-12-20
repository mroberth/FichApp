<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\DecimalMath;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Repositories\GastoRepository;
use App\Repositories\MovimientoSaldoFavorRepository;
use App\Repositories\ObligacionRepository;
use App\Repositories\PagoRepository;
use App\Repositories\PoliticaCobranzaRepository;
use App\Repositories\ReporteFinancieroRepository;
use App\Repositories\TasaCambioRepository;
use DateTimeImmutable;

final class ReporteFinancieroService
{
    public function __construct(
        private ReporteFinancieroRepository $reporteRepo,
        private PagoRepository $pagoRepo,
        private GastoRepository $gastoRepo,
        private ObligacionRepository $obligacionRepo,
        private MovimientoSaldoFavorRepository $saldoFavorRepo,
        private TasaCambioRepository $tasaRepo,
        private PoliticaCobranzaRepository $politicaRepo
    ) {}

    public function generarReporteFinanzas(
        string $idAcademia,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null,
        int $meses = 6
    ): array {
        $desde = $fechaDesde ?? date('Y-m-01');
        $hasta = $fechaHasta ?? date('Y-m-t');

        $dtDesde = $this->validarFechaIso($desde, 'fecha_desde');
        $dtHasta = $this->validarFechaIso($hasta, 'fecha_hasta');

        if ($dtDesde > $dtHasta) {
            throw new ExcepcionApi(
                'La fecha inicial no puede ser posterior a la fecha final.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $diasRango = (int)$dtDesde->diff($dtHasta)->days;
        if ($diasRango > 366) {
            throw new ExcepcionApi(
                'El rango del reporte no puede superar los 12 meses (366 días).',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $mesesSerie = max(3, min(12, $meses));

        $this->obligacionRepo->sincronizarVencimientos($idAcademia);

        $academia = $this->reporteRepo->obtenerDatosAcademia($idAcademia);
        $tasaVigente = $this->tasaRepo->obtenerVigente($idAcademia);
        $politicaVigente = $this->politicaRepo->obtenerVigente($idAcademia);

        $ingresos = $this->pagoRepo->obtenerResumenIngresos($idAcademia, $desde, $hasta);
        $egresos = $this->gastoRepo->obtenerResumenEgresos($idAcademia, $desde, $hasta);
        $cartera = $this->obligacionRepo->obtenerResumenCartera($idAcademia, $desde, $hasta);
        $composicion = $this->reporteRepo->obtenerComposicionCartera($idAcademia, $desde, $hasta);
        $cobranzaPeriodo = $this->reporteRepo->obtenerCobranzaPeriodo($idAcademia, $desde, $hasta);
        $serieMensualRaw = $this->reporteRepo->obtenerEvolucionMensual($idAcademia, $mesesSerie);
        $topMorosidadRaw = $this->reporteRepo->obtenerTopMorosidad($idAcademia, 10);

        $saldoFavorTotalUsd = DecimalMath::redondear(
            $this->saldoFavorRepo->obtenerTotalSaldoFavorAcademia($idAcademia),
            2
        );

        $ingresosTotalUsd = DecimalMath::redondear((string)$ingresos['total_usd'], 2);
        $egresosTotalUsd = DecimalMath::redondear((string)$egresos['total_usd'], 2);
        $flujoNetoUsd = DecimalMath::restar($ingresosTotalUsd, $egresosTotalUsd, 2);

        $margenNetoPct = '0.0';
        if (DecimalMath::esMayor($ingresosTotalUsd, '0.00')) {
            $margenNetoPct = DecimalMath::redondear(
                DecimalMath::multiplicar(
                    DecimalMath::dividir($flujoNetoUsd, $ingresosTotalUsd, 4),
                    '100',
                    4
                ),
                1
            );
        }

        $totalFacturadoUsd = DecimalMath::redondear($cobranzaPeriodo['total_facturado_usd'], 2);
        $totalRecuperadoUsd = DecimalMath::redondear($cobranzaPeriodo['total_recuperado_usd'], 2);
        $totalPendientePeriodoUsd = DecimalMath::redondear($cobranzaPeriodo['total_pendiente_periodo_usd'], 2);

        $tasaCobranzaPct = '0.0';
        if (DecimalMath::esMayor($totalFacturadoUsd, '0.00')) {
            $tasaCobranzaPct = DecimalMath::redondear(
                DecimalMath::multiplicar(
                    DecimalMath::dividir($totalRecuperadoUsd, $totalFacturadoUsd, 4),
                    '100',
                    4
                ),
                1
            );
        }

        $valorTasa = ($tasaVigente !== null && isset($tasaVigente['valor_tasa']))
            ? (string)$tasaVigente['valor_tasa']
            : null;

        $porMetodo = array_map(function (array $fila) use ($ingresosTotalUsd): array {
            $montoUsd = DecimalMath::redondear((string)$fila['total_usd'], 2);
            return [
                'metodo_pago' => (string)$fila['metodo_pago'],
                'moneda' => (string)$fila['moneda'],
                'total_original' => DecimalMath::redondear((string)$fila['total_original'], 2),
                'total_usd' => $montoUsd,
                'operaciones' => (int)$fila['operaciones'],
                'porcentaje' => $this->calcularPorcentaje($montoUsd, $ingresosTotalUsd),
            ];
        }, $ingresos['por_metodo']);

        $porCategoria = array_map(function (array $fila) use ($egresosTotalUsd): array {
            $montoUsd = DecimalMath::redondear((string)$fila['total_usd'], 2);
            return [
                'categoria' => (string)$fila['categoria'],
                'total_usd' => $montoUsd,
                'operaciones' => (int)$fila['operaciones'],
                'porcentaje' => $this->calcularPorcentaje($montoUsd, $egresosTotalUsd),
            ];
        }, $egresos['por_categoria']);

        $evolucionMensual = array_map(static function (array $fila): array {
            $ingMes = DecimalMath::redondear($fila['ingresos_usd'], 2);
            $egrMes = DecimalMath::redondear($fila['egresos_usd'], 2);
            return [
                'periodo' => $fila['periodo'],
                'anio' => $fila['anio'],
                'mes' => $fila['mes'],
                'ingresos_usd' => $ingMes,
                'egresos_usd' => $egrMes,
                'flujo_neto_usd' => DecimalMath::restar($ingMes, $egrMes, 2),
                'pagos_confirmados' => $fila['pagos_confirmados'],
                'gastos_activos' => $fila['gastos_activos'],
            ];
        }, $serieMensualRaw);

        $topMorosidad = array_map(static function (array $fila): array {
            return array_merge($fila, [
                'saldo_pendiente_usd' => DecimalMath::redondear($fila['saldo_pendiente_usd'], 2),
                'saldo_vencido_usd' => DecimalMath::redondear($fila['saldo_vencido_usd'], 2),
            ]);
        }, $topMorosidadRaw);

        $totalPendienteUsd = DecimalMath::redondear((string)$cartera['total_pendiente_usd'], 2);
        $totalVencidoUsd = DecimalMath::redondear((string)$cartera['total_vencido_usd'], 2);

        $carteraPendienteVes = $valorTasa !== null
            ? DecimalMath::redondear(DecimalMath::multiplicar($totalPendienteUsd, $valorTasa, 4), 2)
            : null;
        $ingresosTotalVes = $valorTasa !== null
            ? DecimalMath::redondear(DecimalMath::multiplicar($ingresosTotalUsd, $valorTasa, 4), 2)
            : null;

        return [
            'generado_en' => date('c'),
            'academia' => $academia,
            'periodo' => [
                'fecha_desde' => $desde,
                'fecha_hasta' => $hasta,
                'dias' => $diasRango + 1,
            ],
            'tasa_bcv_vigente' => $tasaVigente,
            'politica_vigente' => $politicaVigente,
            'indicadores' => [
                'ingresos_usd' => $ingresosTotalUsd,
                'ingresos_ves' => $ingresosTotalVes,
                'total_pagos' => (int)$ingresos['total_operaciones'],
                'egresos_usd' => $egresosTotalUsd,
                'total_gastos' => (int)$egresos['total_operaciones'],
                'flujo_neto_usd' => $flujoNetoUsd,
                'margen_neto_pct' => $margenNetoPct,
                'cartera_pendiente_usd' => $totalPendienteUsd,
                'cartera_pendiente_ves' => $carteraPendienteVes,
                'cartera_vencida_usd' => $totalVencidoUsd,
                'atletas_morosos' => (int)$cartera['atletas_morosos'],
                'saldo_favor_total_usd' => $saldoFavorTotalUsd,
                'tasa_cobranza_pct' => $tasaCobranzaPct,
                'total_facturado_periodo_usd' => $totalFacturadoUsd,
                'total_recuperado_periodo_usd' => $totalRecuperadoUsd,
                'total_pendiente_periodo_usd' => $totalPendientePeriodoUsd,
                'obligaciones_emitidas_periodo' => $cobranzaPeriodo['obligaciones_emitidas'],
                'pronto_pago_conseguidos' => $composicion['pronto_pago_conseguidos'],
            ],
            'ingresos_por_metodo' => $porMetodo,
            'egresos_por_categoria' => $porCategoria,
            'composicion_cartera' => [
                'pagadas' => [
                    'cantidad' => $composicion['pagadas']['cantidad'],
                    'monto_usd' => DecimalMath::redondear($composicion['pagadas']['monto_usd'], 2),
                ],
                'pendientes' => [
                    'cantidad' => $composicion['pendientes']['cantidad'],
                    'monto_usd' => DecimalMath::redondear($composicion['pendientes']['monto_usd'], 2),
                ],
                'parciales' => [
                    'cantidad' => $composicion['parciales']['cantidad'],
                    'monto_usd' => DecimalMath::redondear($composicion['parciales']['monto_usd'], 2),
                ],
                'vencidas' => [
                    'cantidad' => $composicion['vencidas']['cantidad'],
                    'monto_usd' => DecimalMath::redondear($composicion['vencidas']['monto_usd'], 2),
                ],
                'exoneradas' => [
                    'cantidad' => $composicion['exoneradas']['cantidad'],
                ],
            ],
            'evolucion_mensual' => $evolucionMensual,
            'top_morosidad' => $topMorosidad,
        ];
    }

    private function calcularPorcentaje(string $parte, string $total): string
    {
        if (!DecimalMath::esMayor($total, '0.00')) {
            return '0.0';
        }

        return DecimalMath::redondear(
            DecimalMath::multiplicar(
                DecimalMath::dividir($parte, $total, 4),
                '100',
                4
            ),
            1
        );
    }

    private function validarFechaIso(string $fecha, string $campo): DateTimeImmutable
    {
        $dt = DateTimeImmutable::createFromFormat('!Y-m-d', $fecha);
        if (!$dt || $dt->format('Y-m-d') !== $fecha) {
            throw new ExcepcionApi(
                "El parámetro '{$campo}' debe ser una fecha válida con formato YYYY-MM-DD.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return $dt;
    }
}

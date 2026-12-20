<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Repositories\GastoRepository;
use App\Repositories\MovimientoSaldoFavorRepository;
use App\Repositories\ObligacionRepository;
use App\Repositories\PagoRepository;
use App\Repositories\PoliticaCobranzaRepository;
use App\Repositories\ReporteFinancieroRepository;
use App\Repositories\TasaCambioRepository;
use App\Services\ReporteFinancieroService;
use PHPUnit\Framework\TestCase;

final class ReporteFinancieroServiceTest extends TestCase
{
    private const TENANT_ID = '11111111-1111-1111-1111-111111111111';

    private ReporteFinancieroRepository $reporteRepo;
    private PagoRepository $pagoRepo;
    private GastoRepository $gastoRepo;
    private ObligacionRepository $obligacionRepo;
    private MovimientoSaldoFavorRepository $saldoFavorRepo;
    private TasaCambioRepository $tasaRepo;
    private PoliticaCobranzaRepository $politicaRepo;
    private ReporteFinancieroService $service;

    protected function setUp(): void
    {
        $this->reporteRepo = $this->createMock(ReporteFinancieroRepository::class);
        $this->pagoRepo = $this->createMock(PagoRepository::class);
        $this->gastoRepo = $this->createMock(GastoRepository::class);
        $this->obligacionRepo = $this->createMock(ObligacionRepository::class);
        $this->saldoFavorRepo = $this->createMock(MovimientoSaldoFavorRepository::class);
        $this->tasaRepo = $this->createMock(TasaCambioRepository::class);
        $this->politicaRepo = $this->createMock(PoliticaCobranzaRepository::class);

        $this->service = new ReporteFinancieroService(
            $this->reporteRepo,
            $this->pagoRepo,
            $this->gastoRepo,
            $this->obligacionRepo,
            $this->saldoFavorRepo,
            $this->tasaRepo,
            $this->politicaRepo
        );
    }

    public function testGenerarReporteFinanzasCalculaRatiosConPrecisionDecimal(): void
    {
        $this->obligacionRepo->expects($this->once())->method('sincronizarVencimientos')->with(self::TENANT_ID);

        $this->reporteRepo->method('obtenerDatosAcademia')->willReturn([
            'id' => self::TENANT_ID,
            'nombre' => 'Obelisco FC',
            'documento_fiscal' => 'J-123456789',
            'telefono' => '04141234567',
            'correo' => 'admin@obeliscofc.com',
            'zona_horaria' => 'America/Caracas',
        ]);

        $this->tasaRepo->method('obtenerVigente')->willReturn([
            'id' => 'tasa-1',
            'valor_tasa' => '50.00000000',
            'fuente' => 'BCV_API',
            'vigente_desde' => '2026-12-20',
        ]);

        $this->politicaRepo->method('obtenerVigente')->willReturn(null);

        $this->pagoRepo->method('obtenerResumenIngresos')->willReturn([
            'total_usd' => '1000.00',
            'total_operaciones' => 25,
            'por_metodo' => [
                ['metodo_pago' => 'pago_movil', 'moneda' => 'VES', 'total_original' => '30000.00', 'total_usd' => '600.00', 'operaciones' => 15],
                ['metodo_pago' => 'efectivo_usd', 'moneda' => 'USD', 'total_original' => '400.00', 'total_usd' => '400.00', 'operaciones' => 10],
            ],
        ]);

        $this->gastoRepo->method('obtenerResumenEgresos')->willReturn([
            'total_usd' => '250.00',
            'total_operaciones' => 4,
            'por_categoria' => [
                ['categoria' => 'nomina_entrenadores', 'total_usd' => '200.00', 'operaciones' => 2],
                ['categoria' => 'material_deportivo', 'total_usd' => '50.00', 'operaciones' => 2],
            ],
        ]);

        $this->obligacionRepo->method('obtenerResumenCartera')->willReturn([
            'total_pendiente_usd' => '300.00',
            'total_vencido_usd' => '120.00',
            'obligaciones_pendientes' => 5,
            'obligaciones_parciales' => 1,
            'obligaciones_vencidas' => 3,
            'obligaciones_pagadas_periodo' => 20,
            'atletas_morosos' => 3,
        ]);

        $this->reporteRepo->method('obtenerComposicionCartera')->willReturn([
            'pagadas' => ['cantidad' => 20, 'monto_usd' => '600.00'],
            'pendientes' => ['cantidad' => 5, 'monto_usd' => '150.00'],
            'parciales' => ['cantidad' => 1, 'monto_usd' => '30.00'],
            'vencidas' => ['cantidad' => 3, 'monto_usd' => '120.00'],
            'exoneradas' => ['cantidad' => 2],
            'pronto_pago_conseguidos' => 12,
        ]);

        $this->reporteRepo->method('obtenerCobranzaPeriodo')->willReturn([
            'obligaciones_emitidas' => 30,
            'total_facturado_usd' => '1200.00',
            'total_recuperado_usd' => '900.00',
            'total_pendiente_periodo_usd' => '300.00',
        ]);

        $this->reporteRepo->method('obtenerEvolucionMensual')->willReturn([
            ['periodo' => '2026-11', 'anio' => 2026, 'mes' => 11, 'ingresos_usd' => '800.00', 'egresos_usd' => '200.00', 'pagos_confirmados' => 20, 'gastos_activos' => 3],
            ['periodo' => '2026-12', 'anio' => 2026, 'mes' => 12, 'ingresos_usd' => '1000.00', 'egresos_usd' => '250.00', 'pagos_confirmados' => 25, 'gastos_activos' => 4],
        ]);

        $this->reporteRepo->method('obtenerTopMorosidad')->willReturn([
            [
                'id_jugador' => 'jug-1',
                'jugador_nombre' => 'Mateo',
                'jugador_apellido' => 'Rojas',
                'jugador_tipo_cedula' => null,
                'jugador_cedula' => null,
                'saldo_pendiente_usd' => '90.00',
                'saldo_vencido_usd' => '60.00',
                'obligaciones_abiertas' => 3,
                'obligaciones_vencidas' => 2,
                'vencimiento_mas_antiguo' => '2026-10-28',
                'representante_nombre' => 'Ana Rojas',
                'representante_telefono' => '04141234567',
            ],
        ]);

        $this->saldoFavorRepo->method('obtenerTotalSaldoFavorAcademia')->willReturn('45.50');

        $reporte = $this->service->generarReporteFinanzas(self::TENANT_ID, '2026-12-01', '2026-12-31', 6);

        $this->assertSame('1000.00', $reporte['indicadores']['ingresos_usd']);
        $this->assertSame('50000.00', $reporte['indicadores']['ingresos_ves']);
        $this->assertSame('750.00', $reporte['indicadores']['flujo_neto_usd']);
        $this->assertSame('75.0', $reporte['indicadores']['margen_neto_pct']);
        $this->assertSame('75.0', $reporte['indicadores']['tasa_cobranza_pct']);
        $this->assertSame('15000.00', $reporte['indicadores']['cartera_pendiente_ves']);
        $this->assertSame('45.50', $reporte['indicadores']['saldo_favor_total_usd']);
        $this->assertSame(12, $reporte['indicadores']['pronto_pago_conseguidos']);

        $this->assertSame('60.0', $reporte['ingresos_por_metodo'][0]['porcentaje']);
        $this->assertSame('40.0', $reporte['ingresos_por_metodo'][1]['porcentaje']);
        $this->assertSame('80.0', $reporte['egresos_por_categoria'][0]['porcentaje']);
        $this->assertSame('20.0', $reporte['egresos_por_categoria'][1]['porcentaje']);
        $this->assertSame('600.00', $reporte['evolucion_mensual'][0]['flujo_neto_usd']);
        $this->assertSame('750.00', $reporte['evolucion_mensual'][1]['flujo_neto_usd']);
    }

    public function testGenerarReporteFinanzasSinMovimientosNoDivideEntreCero(): void
    {
        $this->reporteRepo->method('obtenerDatosAcademia')->willReturn(['id' => self::TENANT_ID, 'nombre' => 'Club Test']);
        $this->tasaRepo->method('obtenerVigente')->willReturn(null);
        $this->politicaRepo->method('obtenerVigente')->willReturn(null);
        $this->pagoRepo->method('obtenerResumenIngresos')->willReturn([
            'total_usd' => '0.00', 'total_operaciones' => 0, 'por_metodo' => [],
        ]);
        $this->gastoRepo->method('obtenerResumenEgresos')->willReturn([
            'total_usd' => '0.00', 'total_operaciones' => 0, 'por_categoria' => [],
        ]);
        $this->obligacionRepo->method('obtenerResumenCartera')->willReturn([
            'total_pendiente_usd' => '0.00', 'total_vencido_usd' => '0.00',
            'obligaciones_pendientes' => 0, 'obligaciones_parciales' => 0,
            'obligaciones_vencidas' => 0, 'obligaciones_pagadas_periodo' => 0, 'atletas_morosos' => 0,
        ]);
        $this->reporteRepo->method('obtenerComposicionCartera')->willReturn([
            'pagadas' => ['cantidad' => 0, 'monto_usd' => '0.00'],
            'pendientes' => ['cantidad' => 0, 'monto_usd' => '0.00'],
            'parciales' => ['cantidad' => 0, 'monto_usd' => '0.00'],
            'vencidas' => ['cantidad' => 0, 'monto_usd' => '0.00'],
            'exoneradas' => ['cantidad' => 0],
            'pronto_pago_conseguidos' => 0,
        ]);
        $this->reporteRepo->method('obtenerCobranzaPeriodo')->willReturn([
            'obligaciones_emitidas' => 0,
            'total_facturado_usd' => '0.00',
            'total_recuperado_usd' => '0.00',
            'total_pendiente_periodo_usd' => '0.00',
        ]);
        $this->reporteRepo->method('obtenerEvolucionMensual')->willReturn([]);
        $this->reporteRepo->method('obtenerTopMorosidad')->willReturn([]);
        $this->saldoFavorRepo->method('obtenerTotalSaldoFavorAcademia')->willReturn('0.00');

        $reporte = $this->service->generarReporteFinanzas(self::TENANT_ID, '2026-12-01', '2026-12-31');

        $this->assertSame('0.0', $reporte['indicadores']['margen_neto_pct']);
        $this->assertSame('0.0', $reporte['indicadores']['tasa_cobranza_pct']);
        $this->assertNull($reporte['indicadores']['ingresos_ves']);
        $this->assertNull($reporte['indicadores']['cartera_pendiente_ves']);
    }

    public function testRechazaRangoDeFechasInvertido(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        try {
            $this->service->generarReporteFinanzas(self::TENANT_ID, '2026-12-31', '2026-12-01');
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::DATOS_INVALIDOS, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testRechazaRangoSuperiorAUnAnio(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        $this->service->generarReporteFinanzas(self::TENANT_ID, '2025-01-01', '2026-12-31');
    }
}

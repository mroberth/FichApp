<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ConsultarReporteDeportivoDTO;
use App\Repositories\ReporteDeportivoRepository;
use App\Repositories\ReporteFinancieroRepository;
use App\Services\ReporteDeportivoService;
use PHPUnit\Framework\TestCase;

final class ReporteDeportivoServiceTest extends TestCase
{
    private const TENANT_ID = '11111111-1111-1111-1111-111111111111';

    private ReporteDeportivoRepository $deportivoRepo;
    private ReporteFinancieroRepository $academiaRepo;
    private ReporteDeportivoService $service;

    protected function setUp(): void
    {
        $this->deportivoRepo = $this->createMock(ReporteDeportivoRepository::class);
        $this->academiaRepo = $this->createMock(ReporteFinancieroRepository::class);
        $this->service = new ReporteDeportivoService($this->deportivoRepo, $this->academiaRepo);
    }

    public function testGenerarReporteDeportivoCalculaDistribucionesYCumplimientoMedico(): void
    {
        $dto = ConsultarReporteDeportivoDTO::desdeQuery([
            'modalidad' => 'futbol_campo',
            'estado_atleta' => 'activo',
        ]);

        $this->academiaRepo->method('obtenerDatosAcademia')->willReturn([
            'id' => self::TENANT_ID,
            'nombre' => 'Obelisco FC',
            'documento_fiscal' => 'J-123456789',
        ]);

        $this->deportivoRepo->method('obtenerTemporadaReferencia')->willReturn([
            'id' => '22222222-2222-2222-2222-222222222222',
            'nombre' => 'Torneo Clausura 2026',
            'anio' => 2026,
            'periodo' => 'clausura',
            'es_activa' => true,
        ]);

        $this->deportivoRepo->method('obtenerResumenAtletas')->willReturn([
            'total_atletas' => 40,
            'activos' => 36,
            'inactivos' => 2,
            'retirados' => 2,
            'masculinos' => 30,
            'femeninos' => 10,
            'asignados_plantel' => 34,
            'sin_plantel' => 6,
            'med_sin_ficha' => 4,
            'med_sin_certificado' => 2,
            'med_vencido' => 3,
            'med_por_vencer' => 1,
            'med_vigente' => 30,
        ]);

        $this->deportivoRepo->method('obtenerDistribucionPorCategoria')->willReturn([
            [
                'id_categoria' => 'cat-1',
                'categoria_nombre' => 'Sub-12',
                'modalidad' => 'futbol_campo',
                'anio_base' => 2015,
                'total_atletas' => 20,
                'total_base' => 18,
                'total_refuerzos' => 2,
                'total_equipos' => 1,
            ],
        ]);

        $this->deportivoRepo->method('obtenerDistribucionPorModalidad')->willReturn([
            [
                'modalidad' => 'futbol_campo',
                'total_atletas' => 30,
                'total_base' => 26,
                'total_refuerzos' => 4,
                'total_equipos' => 2,
            ],
        ]);

        $this->deportivoRepo->method('obtenerOcupacionPlanteles')->willReturn([
            [
                'id_equipo' => 'eq-1',
                'equipo_nombre' => 'Sub-12 A',
                'equipo_genero' => 'M',
                'equipo_estado' => 'activo',
                'categoria_nombre' => 'Sub-12',
                'modalidad' => 'futbol_campo',
                'total_base' => 16,
                'total_refuerzos' => 4,
                'total_atletas' => 20,
                'total_entrenadores' => 2,
            ],
        ]);

        $this->deportivoRepo->method('obtenerAlertasMedicas')->willReturn([
            [
                'id_jugador' => 'jug-1',
                'jugador_nombre' => 'Diego',
                'jugador_apellido' => 'Silva',
                'jugador_estado' => 'activo',
                'estado_medico' => 'sin_ficha',
                'fecha_certificado_medico' => null,
                'equipo_nombre' => 'Sub-12 A',
                'representante_nombre' => 'Laura Silva',
                'representante_telefono' => '04121234567',
            ],
        ]);

        $reporte = $this->service->generarReporteDeportivo(self::TENANT_ID, $dto);

        $this->assertSame('75.0', $reporte['por_genero']['masculino']['porcentaje']);
        $this->assertSame('25.0', $reporte['por_genero']['femenino']['porcentaje']);
        $this->assertSame('90.0', $reporte['por_estado']['activo']['porcentaje']);
        $this->assertSame('75.0', $reporte['indicadores']['cumplimiento_medico_pct']);
        $this->assertSame(10, $reporte['indicadores']['total_alertas_medicas']);
        $this->assertSame(16, $reporte['indicadores']['total_base']);
        $this->assertSame(4, $reporte['indicadores']['total_refuerzos']);
        $this->assertSame('80.0', $reporte['ocupacion_planteles'][0]['base_pct']);
        $this->assertSame('20.0', $reporte['ocupacion_planteles'][0]['refuerzo_pct']);
        $this->assertSame('50.0', $reporte['por_categoria'][0]['porcentaje']);
    }

    public function testSinAtletasNoDivideEntreCero(): void
    {
        $dto = ConsultarReporteDeportivoDTO::desdeQuery([]);

        $this->academiaRepo->method('obtenerDatosAcademia')->willReturn(['id' => self::TENANT_ID, 'nombre' => 'Test FC']);
        $this->deportivoRepo->method('obtenerTemporadaReferencia')->willReturn(null);
        $this->deportivoRepo->method('obtenerResumenAtletas')->willReturn([
            'total_atletas' => 0,
            'activos' => 0,
            'inactivos' => 0,
            'retirados' => 0,
            'masculinos' => 0,
            'femeninos' => 0,
            'asignados_plantel' => 0,
            'sin_plantel' => 0,
            'med_sin_ficha' => 0,
            'med_sin_certificado' => 0,
            'med_vencido' => 0,
            'med_por_vencer' => 0,
            'med_vigente' => 0,
        ]);
        $this->deportivoRepo->method('obtenerDistribucionPorCategoria')->willReturn([]);
        $this->deportivoRepo->method('obtenerDistribucionPorModalidad')->willReturn([]);
        $this->deportivoRepo->method('obtenerOcupacionPlanteles')->willReturn([]);
        $this->deportivoRepo->method('obtenerAlertasMedicas')->willReturn([]);

        $reporte = $this->service->generarReporteDeportivo(self::TENANT_ID, $dto);

        $this->assertSame('0.0', $reporte['indicadores']['cumplimiento_medico_pct']);
        $this->assertSame('0.0', $reporte['por_genero']['masculino']['porcentaje']);
        $this->assertSame(0, $reporte['indicadores']['total_alertas_medicas']);
    }

    public function testDtoRechazaModalidadYEstadoMedicoInvalidos(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        try {
            ConsultarReporteDeportivoDTO::desdeQuery([
                'modalidad' => 'futbol_playa',
            ]);
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::DATOS_INVALIDOS, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testDtoRechazaEstadoMedicoInvalido(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        ConsultarReporteDeportivoDTO::desdeQuery([
            'estado_medico' => 'pendiente',
        ]);
    }
}

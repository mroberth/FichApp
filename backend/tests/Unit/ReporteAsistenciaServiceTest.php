<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ConsultarReporteAsistenciaDTO;
use App\Repositories\ReporteAsistenciaRepository;
use App\Repositories\ReporteFinancieroRepository;
use App\Services\ReporteAsistenciaService;
use PHPUnit\Framework\TestCase;

final class ReporteAsistenciaServiceTest extends TestCase
{
    private const TENANT_ID = '11111111-1111-1111-1111-111111111111';

    private ReporteAsistenciaRepository $asistenciaRepo;
    private ReporteFinancieroRepository $academiaRepo;
    private ReporteAsistenciaService $service;

    protected function setUp(): void
    {
        $this->asistenciaRepo = $this->createMock(ReporteAsistenciaRepository::class);
        $this->academiaRepo = $this->createMock(ReporteFinancieroRepository::class);
        $this->service = new ReporteAsistenciaService($this->asistenciaRepo, $this->academiaRepo);
    }

    public function testGenerarReporteAsistenciaCalculaPorcentajesYAlertas(): void
    {
        $dto = ConsultarReporteAsistenciaDTO::desdeQuery([
            'fecha_desde' => '2026-12-01',
            'fecha_hasta' => '2026-12-31',
            'agrupacion' => 'semanal',
        ]);

        $this->academiaRepo->method('obtenerDatosAcademia')->willReturn([
            'id' => self::TENANT_ID,
            'nombre' => 'Obelisco FC',
            'documento_fiscal' => 'J-123456789',
        ]);

        $this->asistenciaRepo->method('obtenerResumenGeneral')->willReturn([
            'total_sesiones' => 10,
            'total_registros' => 100,
            'total_asistio' => 80,
            'total_no_asistio' => 12,
            'total_justificado' => 8,
            'atletas_evaluados' => 15,
            'equipos_con_sesiones' => 2,
            'entrenadores_activos' => 2,
        ]);

        $this->asistenciaRepo->method('obtenerPorEquipo')->willReturn([
            [
                'id_equipo' => 'eq-1',
                'equipo_nombre' => 'Sub-12 A',
                'categoria_nombre' => 'Sub-12',
                'categoria_modalidad' => 'futbol_campo',
                'total_sesiones' => 6,
                'total_registros' => 60,
                'total_asistio' => 45,
                'total_no_asistio' => 9,
                'total_justificado' => 6,
            ],
        ]);

        $this->asistenciaRepo->method('obtenerPorEntrenador')->willReturn([
            [
                'id_entrenador' => 'ent-1',
                'entrenador_nombre' => 'Carlos',
                'entrenador_apellido' => 'Mendoza',
                'sesiones_impartidas' => 6,
                'equipos_atendidos' => 1,
                'total_registros' => 60,
                'total_asistio' => 45,
                'total_no_asistio' => 9,
                'total_justificado' => 6,
            ],
        ]);

        $this->asistenciaRepo->method('obtenerPorAtleta')->willReturn([
            [
                'id_jugador' => 'jug-1',
                'jugador_nombre' => 'Luis',
                'jugador_apellido' => 'Gómez',
                'equipo_nombre' => 'Sub-12 A',
                'total_registros' => 4,
                'total_asistio' => 1,
                'total_no_asistio' => 3,
                'total_justificado' => 0,
                'ultima_falta' => '2026-12-18',
                'representante_nombre' => 'María Gómez',
                'representante_telefono' => '04141234567',
            ],
            [
                'id_jugador' => 'jug-2',
                'jugador_nombre' => 'Pedro',
                'jugador_apellido' => 'Pérez',
                'equipo_nombre' => 'Sub-12 A',
                'total_registros' => 4,
                'total_asistio' => 4,
                'total_no_asistio' => 0,
                'total_justificado' => 0,
                'ultima_falta' => null,
                'representante_nombre' => 'Juan Pérez',
                'representante_telefono' => '04241234567',
            ],
        ]);

        $this->asistenciaRepo->method('obtenerTendencia')->willReturn([
            [
                'periodo' => '2026-S50',
                'periodo_inicio' => '2026-12-07',
                'total_sesiones' => 4,
                'total_registros' => 40,
                'total_asistio' => 32,
                'total_no_asistio' => 4,
                'total_justificado' => 4,
            ],
        ]);

        $reporte = $this->service->generarReporteAsistencia(self::TENANT_ID, $dto);

        $this->assertSame('80.0', $reporte['indicadores']['asistencia_pct']);
        $this->assertSame('12.0', $reporte['indicadores']['falta_pct']);
        $this->assertSame('8.0', $reporte['indicadores']['justificado_pct']);
        $this->assertSame(1, $reporte['indicadores']['total_alertas_ausencias']);
        $this->assertSame('75.0', $reporte['por_equipo'][0]['asistencia_pct']);
        $this->assertSame(6, $reporte['por_entrenador'][0]['sesiones_impartidas']);
        $this->assertSame('80.0', $reporte['tendencia'][0]['asistencia_pct']);
        $this->assertCount(1, $reporte['alertas_ausencias']);
        $this->assertSame('jug-1', $reporte['alertas_ausencias'][0]['id_jugador']);
    }

    public function testSinRegistrosNoDivideEntreCero(): void
    {
        $dto = ConsultarReporteAsistenciaDTO::desdeQuery([
            'fecha_desde' => '2026-12-01',
            'fecha_hasta' => '2026-12-31',
        ]);

        $this->academiaRepo->method('obtenerDatosAcademia')->willReturn(['id' => self::TENANT_ID, 'nombre' => 'Test FC']);
        $this->asistenciaRepo->method('obtenerResumenGeneral')->willReturn([
            'total_sesiones' => 0,
            'total_registros' => 0,
            'total_asistio' => 0,
            'total_no_asistio' => 0,
            'total_justificado' => 0,
            'atletas_evaluados' => 0,
            'equipos_con_sesiones' => 0,
            'entrenadores_activos' => 0,
        ]);
        $this->asistenciaRepo->method('obtenerPorEquipo')->willReturn([]);
        $this->asistenciaRepo->method('obtenerPorEntrenador')->willReturn([]);
        $this->asistenciaRepo->method('obtenerPorAtleta')->willReturn([]);
        $this->asistenciaRepo->method('obtenerTendencia')->willReturn([]);

        $reporte = $this->service->generarReporteAsistencia(self::TENANT_ID, $dto);

        $this->assertSame('0.0', $reporte['indicadores']['asistencia_pct']);
        $this->assertSame('0.0', $reporte['indicadores']['falta_pct']);
        $this->assertSame('0.0', $reporte['indicadores']['justificado_pct']);
        $this->assertSame(0, $reporte['indicadores']['total_alertas_ausencias']);
    }

    public function testDtoRechazaEstadoInvalidoYRangoInvertido(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        try {
            ConsultarReporteAsistenciaDTO::desdeQuery([
                'fecha_desde' => '2026-12-01',
                'fecha_hasta' => '2026-12-31',
                'estado' => 'tardanza',
            ]);
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::DATOS_INVALIDOS, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testDtoRechazaAgrupacionInvalida(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        ConsultarReporteAsistenciaDTO::desdeQuery([
            'fecha_desde' => '2026-12-01',
            'fecha_hasta' => '2026-12-31',
            'agrupacion' => 'diaria',
        ]);
    }
}

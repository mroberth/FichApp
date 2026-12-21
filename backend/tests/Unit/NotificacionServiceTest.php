<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Repositories\AcademiaRepository;
use App\Repositories\CategoriaRepository;
use App\Repositories\NotificacionRepository;
use App\Repositories\ObligacionRepository;
use App\Repositories\ReporteAsistenciaRepository;
use App\Repositories\ReporteDeportivoRepository;
use App\Repositories\TasaCambioRepository;
use App\Repositories\TemporadaRepository;
use App\Services\NotificacionService;
use DateTimeImmutable;
use DateTimeZone;
use PHPUnit\Framework\TestCase;

final class NotificacionServiceTest extends TestCase
{
    private const TENANT_ID = '11111111-1111-1111-1111-111111111111';
    private const USER_ID = '22222222-2222-2222-2222-222222222222';
    private const TEMPORADA_ID = '33333333-3333-3333-3333-333333333333';
    private const EQUIPO_ID = '44444444-4444-4444-4444-444444444444';

    private TasaCambioRepository $tasaRepo;
    private ObligacionRepository $obligacionRepo;
    private CategoriaRepository $categoriaRepo;
    private TemporadaRepository $temporadaRepo;
    private ReporteAsistenciaRepository $asistenciaRepo;
    private ReporteDeportivoRepository $deportivoRepo;
    private NotificacionRepository $notificacionRepo;
    private AcademiaRepository $academiaRepo;
    private NotificacionService $service;
    private DateTimeImmutable $ahora;

    protected function setUp(): void
    {
        $this->tasaRepo = $this->createMock(TasaCambioRepository::class);
        $this->obligacionRepo = $this->createMock(ObligacionRepository::class);
        $this->categoriaRepo = $this->createMock(CategoriaRepository::class);
        $this->temporadaRepo = $this->createMock(TemporadaRepository::class);
        $this->asistenciaRepo = $this->createMock(ReporteAsistenciaRepository::class);
        $this->deportivoRepo = $this->createMock(ReporteDeportivoRepository::class);
        $this->notificacionRepo = $this->createMock(NotificacionRepository::class);
        $this->academiaRepo = $this->createMock(AcademiaRepository::class);

        $this->service = new NotificacionService(
            tasaCambioRepo: $this->tasaRepo,
            obligacionRepo: $this->obligacionRepo,
            categoriaRepo: $this->categoriaRepo,
            temporadaRepo: $this->temporadaRepo,
            reporteAsistenciaRepo: $this->asistenciaRepo,
            reporteDeportivoRepo: $this->deportivoRepo,
            notificacionRepo: $this->notificacionRepo,
            academiaRepo: $this->academiaRepo
        );

        $this->ahora = new DateTimeImmutable('2026-12-21T17:30:00-04:00', new DateTimeZone('America/Caracas'));
    }

    public function testAdministradorRecibeAlertasOrdenadasPorSeveridad(): void
    {
        $this->tasaRepo->method('obtenerVigente')->willReturn([
            'valor_tasa' => '52.45670000',
            'creado_en' => '2026-12-20T10:00:00-04:00',
        ]);
        $this->tasaRepo->method('buscarSincronizadaHoy')->willReturn(null);

        $this->obligacionRepo->method('obtenerResumenCartera')->willReturn([
            'obligaciones_vencidas' => 3,
            'total_vencido_usd' => '135.505',
            'atletas_morosos' => 2,
        ]);

        // En 2026, año base 2015 corresponde a Sub-12 (2026 - 2015 + 1 = 12)
        $this->categoriaRepo->method('listarPorAcademia')->willReturn([
            ['nombre' => 'Sub-11', 'anio_base' => 2015, 'estado' => 'activo'],
            ['nombre' => 'Sub-12', 'anio_base' => 2015, 'estado' => 'activo'],
            ['nombre' => 'Libre', 'anio_base' => null, 'estado' => 'activo'],
        ]);

        $this->temporadaRepo->method('buscarActivaPorAcademia')->willReturn(null);

        $this->deportivoRepo->method('obtenerResumenAtletas')->willReturn([
            'med_sin_ficha' => 1,
            'med_sin_certificado' => 2,
            'med_vencido' => 1,
            'med_por_vencer' => 4,
        ]);

        $this->asistenciaRepo->method('obtenerPorAtleta')->willReturn([
            ['total_registros' => 4, 'total_asistio' => 2, 'total_no_asistio' => 2],
            ['total_registros' => 3, 'total_asistio' => 2, 'total_no_asistio' => 1], // 66.7% < 75.0%
            ['total_registros' => 4, 'total_asistio' => 4, 'total_no_asistio' => 0],
        ]);

        $this->notificacionRepo->expects($this->never())->method('obtenerEquiposEntrenadorConUltimaSesion');
        $this->academiaRepo->expects($this->never())->method('obtenerMetricasGlobales');

        $resultado = $this->service->listarParaUsuario('administrador', self::TENANT_ID, self::USER_ID, $this->ahora);

        $this->assertSame('administrador', $resultado['rol']);
        $this->assertSame(8, $resultado['total']);
        $this->assertSame(['peligro' => 2, 'advertencia' => 4, 'info' => 2], $resultado['resumen']);

        $niveles = array_column($resultado['items'], 'nivel');
        $this->assertSame(
            ['peligro', 'peligro', 'advertencia', 'advertencia', 'advertencia', 'advertencia', 'info', 'info'],
            $niveles
        );

        $ids = array_column($resultado['items'], 'id');
        $this->assertContains('obligaciones_vencidas:2026-12-21', $ids);
        $this->assertContains('certificados_medicos_vencidos:2026-12-21', $ids);
        $this->assertContains('tasa_bcv_pendiente:2026-12-21', $ids);
        $this->assertContains('transicion_categorias:2026', $ids);
        $this->assertContains('fichas_medicas_incompletas:2026-12-21', $ids);
        $this->assertContains('ausencias_recurrentes:2026-12-21', $ids);
        $this->assertContains('temporada_activa_ausente:2026-12-21', $ids);
        $this->assertContains('certificados_medicos_por_vencer:2026-12-21', $ids);

        // Verificar redondeo DecimalMath (135.505 -> 135.51) y conteo de ausencias recurrentes (2 atletas)
        $porId = array_column($resultado['items'], null, 'id');
        $this->assertStringContainsString('$135.51 USD', $porId['obligaciones_vencidas:2026-12-21']['descripcion']);
        $this->assertSame(2, $porId['ausencias_recurrentes:2026-12-21']['contador']);
        $this->assertSame(3, $porId['fichas_medicas_incompletas:2026-12-21']['contador']);
        $this->assertSame('/(app)/finanzas-config', $porId['tasa_bcv_pendiente:2026-12-21']['ruta']);
    }

    public function testAdministradorSinAlertasDevuelveListaVacia(): void
    {
        $this->tasaRepo->method('obtenerVigente')->willReturn([
            'valor_tasa' => '52.45000000',
            'creado_en' => '2026-12-21T09:00:00-04:00',
        ]);
        $this->tasaRepo->method('buscarSincronizadaHoy')->willReturn(['id' => 'tasa-1']);

        $this->obligacionRepo->method('obtenerResumenCartera')->willReturn([
            'obligaciones_vencidas' => 0,
            'total_vencido_usd' => '0.00',
            'atletas_morosos' => 0,
        ]);

        $this->categoriaRepo->method('listarPorAcademia')->willReturn([
            ['nombre' => 'Sub-12', 'anio_base' => 2015, 'estado' => 'activo'],
        ]);

        $this->temporadaRepo->method('buscarActivaPorAcademia')->willReturn([
            'id' => self::TEMPORADA_ID,
            'nombre' => 'Torneo Clausura 2026',
        ]);

        $this->deportivoRepo->method('obtenerResumenAtletas')->willReturn([
            'med_sin_ficha' => 0,
            'med_sin_certificado' => 0,
            'med_vencido' => 0,
            'med_por_vencer' => 0,
        ]);

        $this->asistenciaRepo->method('obtenerPorAtleta')->willReturn([
            ['total_registros' => 5, 'total_asistio' => 5, 'total_no_asistio' => 0],
        ]);

        $resultado = $this->service->listarParaUsuario('administrador', self::TENANT_ID, self::USER_ID, $this->ahora);

        $this->assertSame(0, $resultado['total']);
        $this->assertSame([], $resultado['items']);
        $this->assertSame(['peligro' => 0, 'advertencia' => 0, 'info' => 0], $resultado['resumen']);
    }

    public function testEntrenadorEstaAisladoDeFinanzasYRecibeSoloAlertasDeSusEquipos(): void
    {
        $this->tasaRepo->expects($this->never())->method('obtenerVigente');
        $this->obligacionRepo->expects($this->never())->method('obtenerResumenCartera');
        $this->categoriaRepo->expects($this->never())->method('listarPorAcademia');
        $this->asistenciaRepo->expects($this->never())->method('obtenerPorAtleta');
        $this->deportivoRepo->expects($this->never())->method('obtenerResumenAtletas');
        $this->academiaRepo->expects($this->never())->method('obtenerMetricasGlobales');

        $this->temporadaRepo->method('buscarActivaPorAcademia')->willReturn([
            'id' => self::TEMPORADA_ID,
        ]);

        $this->notificacionRepo->method('obtenerEquiposEntrenadorConUltimaSesion')
            ->with(self::TENANT_ID, self::USER_ID, self::TEMPORADA_ID)
            ->willReturn([
                [
                    'id_equipo' => self::EQUIPO_ID,
                    'equipo_nombre' => 'Sub-12 A',
                    'categoria_nombre' => 'Sub-12',
                    'categoria_modalidad' => 'futbol_campo',
                    'ultima_sesion_fecha' => '2026-12-10',
                ],
                [
                    'id_equipo' => '55555555-5555-5555-5555-555555555555',
                    'equipo_nombre' => 'Sub-14 A',
                    'categoria_nombre' => 'Sub-14',
                    'categoria_modalidad' => 'futbol_campo',
                    'ultima_sesion_fecha' => '2026-12-20',
                ],
            ]);

        $this->notificacionRepo->method('obtenerResumenMedicoPlantelesEntrenador')
            ->with(self::TENANT_ID, self::USER_ID, self::TEMPORADA_ID)
            ->willReturn([
                'med_sin_ficha' => 2,
                'med_sin_certificado' => 0,
                'med_vencido' => 1,
                'med_por_vencer' => 1,
            ]);

        $resultado = $this->service->listarParaUsuario('entrenador', self::TENANT_ID, self::USER_ID, $this->ahora);

        $this->assertSame('entrenador', $resultado['rol']);
        $this->assertSame(4, $resultado['total']);
        $this->assertSame(['peligro' => 1, 'advertencia' => 2, 'info' => 1], $resultado['resumen']);
        $this->assertSame(
            ['peligro', 'advertencia', 'advertencia', 'info'],
            array_column($resultado['items'], 'nivel')
        );

        foreach ($resultado['items'] as $item) {
            $this->assertNotSame('finanzas', $item['dominio']);
            $this->assertNotSame('backoffice', $item['dominio']);
        }

        $ids = array_column($resultado['items'], 'id');
        $this->assertContains('equipo_sin_sesion:' . self::EQUIPO_ID . ':2026-12-21', $ids);
        $this->assertNotContains('equipo_sin_sesion:55555555-5555-5555-5555-555555555555:2026-12-21', $ids);
    }

    public function testSuperadminRecibeAlertasBackofficeOrdenadasPorSeveridad(): void
    {
        $this->tasaRepo->expects($this->never())->method('obtenerVigente');
        $this->obligacionRepo->expects($this->never())->method('obtenerResumenCartera');

        $this->academiaRepo->method('obtenerMetricasGlobales')->willReturn([
            'totales' => [
                'academias_activas' => 4,
                'academias_sin_admin_activo' => 1,
                'academias_suspendidas' => 2,
                'academias_inactivas' => 1,
            ],
            'academias_recientes' => [],
        ]);

        $resultado = $this->service->listarParaUsuario('superadmin', null, self::USER_ID, $this->ahora);

        $this->assertSame('superadmin', $resultado['rol']);
        $this->assertSame(3, $resultado['total']);
        $this->assertSame(['peligro' => 1, 'advertencia' => 1, 'info' => 1], $resultado['resumen']);
        $this->assertSame(
            [
                'academias_sin_admin:2026-12-21',
                'academias_suspendidas:2026-12-21',
                'academias_inactivas:2026-12-21',
            ],
            array_column($resultado['items'], 'id')
        );
        $this->assertSame(['peligro', 'advertencia', 'info'], array_column($resultado['items'], 'nivel'));
    }

    public function testSuperadminSinAlertasYRolSinTenantDevuelvenListaVacia(): void
    {
        $this->academiaRepo->method('obtenerMetricasGlobales')->willReturn([
            'totales' => [
                'academias_activas' => 3,
                'academias_sin_admin_activo' => 0,
                'academias_suspendidas' => 0,
                'academias_inactivas' => 0,
            ],
            'academias_recientes' => [],
        ]);

        $resSuper = $this->service->listarBackoffice($this->ahora);
        $this->assertSame(0, $resSuper['total']);
        $this->assertSame([], $resSuper['items']);

        $resSinTenant = $this->service->listarParaUsuario('administrador', null, self::USER_ID, $this->ahora);
        $this->assertSame(0, $resSinTenant['total']);
        $this->assertSame([], $resSinTenant['items']);
    }
}

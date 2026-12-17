<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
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
use PDO;
use PHPUnit\Framework\TestCase;

final class AsistenciaServiceTest extends TestCase
{
    private const TENANT_ID = '11111111-1111-1111-1111-111111111111';
    private const ENTRENADOR_ID = '33333333-3333-3333-3333-333333333333';
    private const EQUIPO_ID = '44444444-4444-4444-4444-444444444441';
    private const JUGADOR_1_ID = '55555555-5555-5555-5555-555555555551';
    private const JUGADOR_2_ID = '55555555-5555-5555-5555-555555555552';
    private const TEMPORADA_ID = '66666666-6666-6666-6666-666666666666';
    private const SESION_CLIENTE_ID = '77777777-7777-7777-7777-777777777771';
    private const SESION_SERVIDOR_ID = '77777777-7777-7777-7777-777777777772';
    private const REGISTRO_1_ID = '88888888-8888-8888-8888-888888888881';
    private const REGISTRO_2_ID = '88888888-8888-8888-8888-888888888882';

    private SesionAsistenciaRepository $sesionRepo;
    private RegistroAsistenciaRepository $registroRepo;
    private EquipoRepository $equipoRepo;
    private TemporadaRepository $temporadaRepo;
    private AsignacionEntrenadorRepository $asigEntrenadorRepo;
    private AsignacionJugadorRepository $asigJugadorRepo;
    private AuditoriaRepository $auditoriaRepo;
    private Database $db;
    private PDO $pdo;
    private AsistenciaService $servicio;

    protected function setUp(): void
    {
        $this->sesionRepo = $this->createMock(SesionAsistenciaRepository::class);
        $this->registroRepo = $this->createMock(RegistroAsistenciaRepository::class);
        $this->equipoRepo = $this->createMock(EquipoRepository::class);
        $this->temporadaRepo = $this->createMock(TemporadaRepository::class);
        $this->asigEntrenadorRepo = $this->createMock(AsignacionEntrenadorRepository::class);
        $this->asigJugadorRepo = $this->createMock(AsignacionJugadorRepository::class);
        $this->auditoriaRepo = $this->createMock(AuditoriaRepository::class);
        $this->db = $this->createMock(Database::class);
        $this->pdo = $this->createMock(PDO::class);

        $this->db->method('obtenerPdo')->willReturn($this->pdo);

        $this->servicio = new AsistenciaService(
            $this->sesionRepo,
            $this->registroRepo,
            $this->equipoRepo,
            $this->temporadaRepo,
            $this->asigEntrenadorRepo,
            $this->asigJugadorRepo,
            $this->auditoriaRepo,
            $this->db
        );
    }

    public function testCrearSesionExitosamenteComoEntrenadorAsignadoConAuditoria(): void
    {
        $dto = CrearSesionAsistenciaDTO::desdePeticion([
            'id_equipo' => self::EQUIPO_ID,
            'fecha' => '2026-12-17',
            'hora_inicio' => '16:30',
            'lugar' => 'Cancha Principal Obelisco',
            'observaciones' => 'Entrenamiento táctico'
        ]);

        $this->assertSame('16:30:00', $dto->horaInicio);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->with(self::EQUIPO_ID, self::TENANT_ID)
            ->willReturn(['id' => self::EQUIPO_ID, 'nombre' => 'Sub-13 A', 'estado' => 'activo']);

        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->with(self::TENANT_ID)
            ->willReturn(['id' => self::TEMPORADA_ID, 'nombre' => 'Torneo Clausura 2026', 'anio' => 2026, 'periodo' => 'clausura']);

        $this->asigEntrenadorRepo->method('estaEntrenadorAsignadoAEquipo')
            ->with(self::ENTRENADOR_ID, self::EQUIPO_ID, self::TEMPORADA_ID, self::TENANT_ID)
            ->willReturn(true);

        $this->sesionRepo->method('buscarPorEquipoFechaYAcademia')->willReturn(null);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->sesionRepo->expects($this->once())
            ->method('crear')
            ->willReturn([
                'id' => self::SESION_SERVIDOR_ID,
                'id_academia' => self::TENANT_ID,
                'id_equipo' => self::EQUIPO_ID,
                'id_temporada' => self::TEMPORADA_ID,
                'fecha' => '2026-12-17',
                'hora_inicio' => '16:30:00',
                'lugar' => 'Cancha Principal Obelisco',
                'observaciones' => 'Entrenamiento táctico',
                'id_usuario_creador' => self::ENTRENADOR_ID,
                'creado_en' => '2026-12-17T16:30:00Z',
                'sincronizado_en' => '2026-12-17T16:30:00Z'
            ]);

        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(
                self::TENANT_ID,
                self::ENTRENADOR_ID,
                'CREAR_SESION_ASISTENCIA',
                'sesion_asistencia',
                self::SESION_SERVIDOR_ID
            );

        $res = $this->servicio->crearSesion($dto, self::TENANT_ID, self::ENTRENADOR_ID, 'entrenador');

        $this->assertSame(self::SESION_SERVIDOR_ID, $res['id']);
        $this->assertSame('Sub-13 A', $res['equipo_nombre']);
    }

    public function testCrearSesionRechazaDuplicadoMismoEquipoYFecha(): void
    {
        $dto = CrearSesionAsistenciaDTO::desdePeticion([
            'id_equipo' => self::EQUIPO_ID,
            'fecha' => '2026-12-17'
        ]);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->willReturn(['id' => self::EQUIPO_ID, 'nombre' => 'Sub-13 A', 'estado' => 'activo']);

        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->willReturn(['id' => self::TEMPORADA_ID, 'nombre' => 'Torneo Clausura 2026']);

        $this->asigEntrenadorRepo->method('estaEntrenadorAsignadoAEquipo')->willReturn(true);

        $this->sesionRepo->method('buscarPorEquipoFechaYAcademia')
            ->with(self::EQUIPO_ID, '2026-12-17', self::TENANT_ID)
            ->willReturn(['id' => self::SESION_SERVIDOR_ID]);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        try {
            $this->servicio->crearSesion($dto, self::TENANT_ID, self::ENTRENADOR_ID, 'entrenador');
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::CONFLICTO_REGISTRO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testCrearSesionRechazaEntrenadorNoAsignadoAlEquipo(): void
    {
        $dto = CrearSesionAsistenciaDTO::desdePeticion([
            'id_equipo' => self::EQUIPO_ID,
            'fecha' => '2026-12-17'
        ]);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->willReturn(['id' => self::EQUIPO_ID, 'nombre' => 'Sub-13 A', 'estado' => 'activo']);

        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->willReturn(['id' => self::TEMPORADA_ID, 'nombre' => 'Torneo Clausura 2026']);

        $this->asigEntrenadorRepo->method('estaEntrenadorAsignadoAEquipo')->willReturn(false);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(403);

        try {
            $this->servicio->crearSesion($dto, self::TENANT_ID, self::ENTRENADOR_ID, 'entrenador');
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::ACCESO_DENEGADO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testGuardarRegistrosAsistenciaEjecutaUpsertYAuditoria(): void
    {
        $dto = GuardarRegistrosAsistenciaDTO::desdePeticion([
            'registros' => [
                ['id_jugador' => self::JUGADOR_1_ID, 'estado_asistencia' => 'asistio'],
                ['id_jugador' => self::JUGADOR_2_ID, 'estado_asistencia' => 'justificado', 'observaciones' => 'Reposo médico']
            ]
        ]);

        $this->sesionRepo->method('buscarPorIdYAcademia')
            ->with(self::SESION_SERVIDOR_ID, self::TENANT_ID)
            ->willReturn([
                'id' => self::SESION_SERVIDOR_ID,
                'id_equipo' => self::EQUIPO_ID,
                'id_temporada' => self::TEMPORADA_ID
            ]);

        $this->asigEntrenadorRepo->method('estaEntrenadorAsignadoAEquipo')->willReturn(true);

        $this->asigJugadorRepo->method('listarPorEquipoYTemporada')
            ->willReturn([
                ['id_jugador' => self::JUGADOR_1_ID],
                ['id_jugador' => self::JUGADOR_2_ID]
            ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->registroRepo->expects($this->exactly(2))
            ->method('upsertRegistro')
            ->willReturnOnConsecutiveCalls(
                ['id' => self::REGISTRO_1_ID, 'id_jugador' => self::JUGADOR_1_ID, 'estado_asistencia' => 'asistio', 'observaciones' => null],
                ['id' => self::REGISTRO_2_ID, 'id_jugador' => self::JUGADOR_2_ID, 'estado_asistencia' => 'justificado', 'observaciones' => 'Reposo médico']
            );

        $this->sesionRepo->expects($this->once())
            ->method('marcarSincronizada')
            ->willReturn('2026-12-17T17:00:00Z');

        $this->auditoriaRepo->expects($this->once())->method('registrar');

        $res = $this->servicio->guardarRegistros(
            self::SESION_SERVIDOR_ID,
            $dto,
            self::TENANT_ID,
            self::ENTRENADOR_ID,
            'entrenador'
        );

        $this->assertSame(2, $res['resumen']['total_registros']);
        $this->assertSame(1, $res['resumen']['total_asistio']);
        $this->assertSame(1, $res['resumen']['total_justificado']);
        $this->assertSame(50.0, $res['resumen']['porcentaje_asistencia']);
    }

    public function testGuardarRegistrosRechazaAtletaFueraDelPlantel(): void
    {
        $dto = GuardarRegistrosAsistenciaDTO::desdePeticion([
            'registros' => [
                ['id_jugador' => self::JUGADOR_2_ID, 'estado_asistencia' => 'asistio']
            ]
        ]);

        $this->sesionRepo->method('buscarPorIdYAcademia')->willReturn([
            'id' => self::SESION_SERVIDOR_ID,
            'id_equipo' => self::EQUIPO_ID,
            'id_temporada' => self::TEMPORADA_ID
        ]);

        $this->asigEntrenadorRepo->method('estaEntrenadorAsignadoAEquipo')->willReturn(true);
        $this->asigJugadorRepo->method('listarPorEquipoYTemporada')->willReturn([
            ['id_jugador' => self::JUGADOR_1_ID]
        ]);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        $this->servicio->guardarRegistros(
            self::SESION_SERVIDOR_ID,
            $dto,
            self::TENANT_ID,
            self::ENTRENADOR_ID,
            'entrenador'
        );
    }

    public function testDtoRegistrosRechazaEstadoInvalido(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        GuardarRegistrosAsistenciaDTO::desdePeticion([
            'registros' => [
                ['id_jugador' => self::JUGADOR_1_ID, 'estado_asistencia' => 'tarde']
            ]
        ]);
    }

    public function testDtoRegistrosRechazaJugadoresDuplicadosEnMismaSesion(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        GuardarRegistrosAsistenciaDTO::desdePeticion([
            'registros' => [
                ['id_jugador' => self::JUGADOR_1_ID, 'estado_asistencia' => 'asistio'],
                ['id_jugador' => self::JUGADOR_1_ID, 'estado_asistencia' => 'no_asistio']
            ]
        ]);
    }

    public function testSincronizarLoteOfflineCreaSesionYRegistrosIdempotentes(): void
    {
        $dto = SincronizarAsistenciaDTO::desdePeticion([
            'sesiones' => [
                [
                    'id' => self::SESION_CLIENTE_ID,
                    'id_equipo' => self::EQUIPO_ID,
                    'fecha' => '2026-12-17',
                    'hora_inicio' => '17:00',
                    'lugar' => 'Cancha Auxiliar',
                    'registros' => [
                        ['id' => self::REGISTRO_1_ID, 'id_jugador' => self::JUGADOR_1_ID, 'estado_asistencia' => 'asistio'],
                        ['id' => self::REGISTRO_2_ID, 'id_jugador' => self::JUGADOR_2_ID, 'estado_asistencia' => 'no_asistio']
                    ]
                ]
            ]
        ]);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->willReturn(['id' => self::EQUIPO_ID, 'nombre' => 'Sub-13 A', 'estado' => 'activo']);
        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->willReturn(['id' => self::TEMPORADA_ID, 'nombre' => 'Torneo Clausura 2026']);
        $this->asigEntrenadorRepo->method('estaEntrenadorAsignadoAEquipo')->willReturn(true);
        $this->asigJugadorRepo->method('listarPorEquipoYTemporada')->willReturn([
            ['id_jugador' => self::JUGADOR_1_ID],
            ['id_jugador' => self::JUGADOR_2_ID]
        ]);

        $this->sesionRepo->method('buscarPorIdYAcademia')->willReturn(null);
        $this->sesionRepo->method('buscarPorEquipoFechaYAcademia')->willReturn(null);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->sesionRepo->expects($this->once())
            ->method('upsertPorId')
            ->willReturn([
                'id' => self::SESION_CLIENTE_ID,
                'sincronizado_en' => '2026-12-17T18:00:00Z'
            ]);

        $this->registroRepo->expects($this->exactly(2))
            ->method('upsertRegistro')
            ->willReturnOnConsecutiveCalls(
                ['id' => self::REGISTRO_1_ID, 'estado_asistencia' => 'asistio'],
                ['id' => self::REGISTRO_2_ID, 'estado_asistencia' => 'no_asistio']
            );

        $this->sesionRepo->method('marcarSincronizada')->willReturn('2026-12-17T18:00:00Z');
        $this->auditoriaRepo->expects($this->once())->method('registrar');

        $res = $this->servicio->sincronizarLote($dto, self::TENANT_ID, self::ENTRENADOR_ID, 'entrenador');

        $this->assertSame(1, $res['total_recibidas']);
        $this->assertSame(1, $res['total_sincronizadas']);
        $this->assertSame(0, $res['total_errores']);
        $this->assertSame(self::SESION_CLIENTE_ID, $res['sesiones'][0]['id_cliente']);
        $this->assertSame(self::SESION_CLIENTE_ID, $res['sesiones'][0]['id_servidor']);
        $this->assertSame(2, $res['sesiones'][0]['total_registros']);
    }

    public function testSincronizarLoteOfflineReconciliaSesionExistentePorEquipoYFecha(): void
    {
        $dto = SincronizarAsistenciaDTO::desdePeticion([
            'sesiones' => [
                [
                    'id' => self::SESION_CLIENTE_ID,
                    'id_equipo' => self::EQUIPO_ID,
                    'fecha' => '2026-12-17',
                    'lugar' => 'Cancha Principal',
                    'registros' => [
                        ['id' => self::REGISTRO_1_ID, 'id_jugador' => self::JUGADOR_1_ID, 'estado_asistencia' => 'asistio']
                    ]
                ]
            ]
        ]);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->willReturn(['id' => self::EQUIPO_ID, 'nombre' => 'Sub-13 A', 'estado' => 'activo']);
        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->willReturn(['id' => self::TEMPORADA_ID, 'nombre' => 'Torneo Clausura 2026']);
        $this->asigEntrenadorRepo->method('estaEntrenadorAsignadoAEquipo')->willReturn(true);
        $this->asigJugadorRepo->method('listarPorEquipoYTemporada')->willReturn([
            ['id_jugador' => self::JUGADOR_1_ID]
        ]);

        $this->sesionRepo->method('buscarPorIdYAcademia')->willReturn(null);
        $this->sesionRepo->method('buscarPorEquipoFechaYAcademia')
            ->willReturn(['id' => self::SESION_SERVIDOR_ID, 'sincronizado_en' => '2026-12-17T17:00:00Z']);

        $this->sesionRepo->expects($this->once())
            ->method('actualizarMetadatos')
            ->with(self::SESION_SERVIDOR_ID, self::TENANT_ID, $this->anything())
            ->willReturn(['id' => self::SESION_SERVIDOR_ID, 'sincronizado_en' => '2026-12-17T18:10:00Z']);

        $this->registroRepo->expects($this->once())
            ->method('upsertRegistro')
            ->willReturn(['id' => self::REGISTRO_1_ID, 'estado_asistencia' => 'asistio']);

        $this->sesionRepo->method('marcarSincronizada')->willReturn('2026-12-17T18:10:00Z');

        $res = $this->servicio->sincronizarLote($dto, self::TENANT_ID, self::ENTRENADOR_ID, 'entrenador');

        $this->assertSame(1, $res['total_sincronizadas']);
        $this->assertSame(self::SESION_CLIENTE_ID, $res['sesiones'][0]['id_cliente']);
        $this->assertSame(self::SESION_SERVIDOR_ID, $res['sesiones'][0]['id_servidor']);
    }

    public function testSincronizarLoteAislaErroresSinBloquearOtrasSesiones(): void
    {
        $equipoNoAsignado = '44444444-4444-4444-4444-444444444499';
        $dto = SincronizarAsistenciaDTO::desdePeticion([
            'sesiones' => [
                [
                    'id' => self::SESION_CLIENTE_ID,
                    'id_equipo' => $equipoNoAsignado,
                    'fecha' => '2026-12-17',
                    'registros' => []
                ]
            ]
        ]);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->with($equipoNoAsignado, self::TENANT_ID)
            ->willReturn(['id' => $equipoNoAsignado, 'nombre' => 'Sub-17 B', 'estado' => 'activo']);
        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->willReturn(['id' => self::TEMPORADA_ID, 'nombre' => 'Torneo Clausura 2026']);
        $this->asigEntrenadorRepo->method('estaEntrenadorAsignadoAEquipo')->willReturn(false);

        $res = $this->servicio->sincronizarLote($dto, self::TENANT_ID, self::ENTRENADOR_ID, 'entrenador');

        $this->assertSame(1, $res['total_recibidas']);
        $this->assertSame(0, $res['total_sincronizadas']);
        $this->assertSame(1, $res['total_errores']);
        $this->assertSame(ErrorCodes::ACCESO_DENEGADO, $res['errores'][0]['codigo']);
    }
}

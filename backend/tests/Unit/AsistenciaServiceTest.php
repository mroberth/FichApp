<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Auth;
use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ExcepcionApi;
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
use PDO;
use PHPUnit\Framework\TestCase;

final class AsistenciaServiceTest extends TestCase
{
    private const string ACADEMIA_ID = '11111111-1111-4111-8111-111111111111';
    private const string USUARIO_ADMIN_ID = '22222222-2222-4222-8222-222222222222';
    private const string USUARIO_ENTRENADOR_ID = '33333333-3333-4333-8333-333333333333';
    private const string EQUIPO_ID = '44444444-4444-4444-8444-444444444444';
    private const string EQUIPO_AJENO_ID = '55555555-5555-4555-8555-555555555555';
    private const string TEMPORADA_ID = '66666666-6666-4666-8666-666666666666';
    private const string JUGADOR_ID = '77777777-7777-4777-8777-777777777777';
    private const string SESION_UUID = '88888888-8888-4888-8888-888888888888';
    private const string REGISTRO_UUID = '99999999-9999-4999-8999-999999999999';

    protected function setUp(): void
    {
        parent::setUp();

        $pdoMock = $this->createMock(PDO::class);
        $pdoMock->method('inTransaction')->willReturn(false);
        $pdoMock->method('beginTransaction')->willReturn(true);
        $pdoMock->method('commit')->willReturn(true);
        $pdoMock->method('rollBack')->willReturn(true);
        Database::inyectarConexion($pdoMock);

        ContextoTenant::establecer(self::ACADEMIA_ID);
        Auth::establecer([
            'id' => self::USUARIO_ADMIN_ID,
            'rol' => 'administrador',
            'id_academia' => self::ACADEMIA_ID,
        ]);
    }

    protected function tearDown(): void
    {
        Database::limpiarConexion();
        ContextoTenant::limpiar();
        Auth::limpiar();
        parent::tearDown();
    }

    public function testAperturaSesionExitosaYRechazoPorDuplicadoEnMismaFecha(): void
    {
        $sesionRepo = $this->createMock(SesionAsistenciaRepository::class);
        $registroRepo = $this->createMock(RegistroAsistenciaRepository::class);
        $equipoRepo = $this->createMock(EquipoRepository::class);
        $temporadaRepo = $this->createMock(TemporadaRepository::class);
        $jugadorRepo = $this->createMock(JugadorRepository::class);
        $entrenadorRepo = $this->createMock(AsignacionEntrenadorRepository::class);
        $auditoriaRepo = $this->createMock(AuditoriaRepository::class);

        $equipoRepo->method('obtenerPorId')->willReturn([
            'id' => self::EQUIPO_ID,
            'estado' => 'activo',
        ]);
        $temporadaRepo->method('obtenerActiva')->willReturn([
            'id' => self::TEMPORADA_ID,
            'es_activa' => true,
        ]);

        // Primera llamada: no existe sesión; Segunda llamada: ya existe
        $sesionRepo->expects($this->exactly(2))
            ->method('obtenerPorEquipoYFecha')
            ->with(self::ACADEMIA_ID, self::EQUIPO_ID, '2026-12-02')
            ->willReturnOnConsecutiveCalls(null, ['id' => self::SESION_UUID]);

        $sesionRepo->expects($this->once())
            ->method('crear')
            ->willReturn([
                'id' => self::SESION_UUID,
                'id_academia' => self::ACADEMIA_ID,
                'id_equipo' => self::EQUIPO_ID,
                'id_temporada' => self::TEMPORADA_ID,
                'fecha' => '2026-12-02',
            ]);

        $auditoriaRepo->expects($this->once())->method('registrar');

        $servicio = new AsistenciaService(
            $sesionRepo,
            $registroRepo,
            $equipoRepo,
            $temporadaRepo,
            $jugadorRepo,
            $entrenadorRepo,
            $auditoriaRepo
        );

        $dto = CrearSesionAsistenciaDTO::desdeArray([
            'id' => self::SESION_UUID,
            'id_equipo' => self::EQUIPO_ID,
            'fecha' => '2026-12-02',
            'lugar' => 'Cancha Principal',
        ]);

        $creada = $servicio->crearSesion($dto);
        $this->assertSame(self::SESION_UUID, $creada['id']);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);
        $servicio->crearSesion($dto);
    }

    public function testValidacionEstadosPermitidosEnPaseDeLista(): void
    {
        $dtoValido = GuardarRegistrosAsistenciaDTO::desdeArray([
            'registros' => [
                ['id_jugador' => self::JUGADOR_ID, 'estado_asistencia' => 'asistio'],
                ['id_jugador' => self::JUGADOR_ID, 'estado_asistencia' => 'no_asistio'],
                ['id_jugador' => self::JUGADOR_ID, 'estado_asistencia' => 'justificado', 'observaciones' => 'Reposo médico'],
            ],
        ]);
        $this->assertCount(3, $dtoValido->registros);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);
        GuardarRegistrosAsistenciaDTO::desdeArray([
            'registros' => [
                ['id_jugador' => self::JUGADOR_ID, 'estado_asistencia' => 'tardanza_invalida'],
            ],
        ]);
    }

    public function testIdempotenciaSincronizacionLoteSinDuplicarFilas(): void
    {
        $sesionesAlmacenadas = [];
        $registrosAlmacenados = [];

        $sesionRepo = $this->createMock(SesionAsistenciaRepository::class);
        $sesionRepo->method('upsertSincronizacion')
            ->willReturnCallback(function (array $datos) use (&$sesionesAlmacenadas): array {
                $sesionesAlmacenadas[$datos['id']] = [
                    'id' => $datos['id'],
                    'id_academia' => $datos['id_academia'],
                    'id_equipo' => $datos['id_equipo'],
                    'id_temporada' => $datos['id_temporada'],
                    'fecha' => $datos['fecha'],
                    'sincronizado_en' => '2026-12-02T13:30:00Z',
                ];
                return $sesionesAlmacenadas[$datos['id']];
            });

        $registroRepo = $this->createMock(RegistroAsistenciaRepository::class);
        $registroRepo->method('upsertRegistro')
            ->willReturnCallback(function (array $datos) use (&$registrosAlmacenados): array {
                $clave = $datos['id_sesion_asistencia'] . ':' . $datos['id_jugador'];
                $registrosAlmacenados[$clave] = [
                    'id' => $datos['id'],
                    'id_sesion_asistencia' => $datos['id_sesion_asistencia'],
                    'id_jugador' => $datos['id_jugador'],
                    'estado_asistencia' => $datos['estado_asistencia'],
                ];
                return $registrosAlmacenados[$clave];
            });

        $equipoRepo = $this->createMock(EquipoRepository::class);
        $equipoRepo->method('obtenerPorId')->willReturn(['id' => self::EQUIPO_ID, 'estado' => 'activo']);

        $temporadaRepo = $this->createMock(TemporadaRepository::class);
        $temporadaRepo->method('obtenerActiva')->willReturn(['id' => self::TEMPORADA_ID, 'es_activa' => true]);

        $jugadorRepo = $this->createMock(JugadorRepository::class);
        $jugadorRepo->method('obtenerPorId')->willReturn(['id' => self::JUGADOR_ID]);

        $entrenadorRepo = $this->createMock(AsignacionEntrenadorRepository::class);
        $auditoriaRepo = $this->createMock(AuditoriaRepository::class);

        $servicio = new AsistenciaService(
            $sesionRepo,
            $registroRepo,
            $equipoRepo,
            $temporadaRepo,
            $jugadorRepo,
            $entrenadorRepo,
            $auditoriaRepo
        );

        $dto = SincronizarAsistenciaLoteDTO::desdeArray([
            'sesiones' => [
                [
                    'id' => self::SESION_UUID,
                    'id_equipo' => self::EQUIPO_ID,
                    'id_temporada' => self::TEMPORADA_ID,
                    'fecha' => '2026-12-02',
                    'registros' => [
                        [
                            'id' => self::REGISTRO_UUID,
                            'id_jugador' => self::JUGADOR_ID,
                            'estado_asistencia' => 'asistio',
                        ],
                    ],
                ],
            ],
        ]);

        // Enviar el mismo lote dos veces seguidas
        $res1 = $servicio->sincronizarLote($dto);
        $res2 = $servicio->sincronizarLote($dto);

        $this->assertSame(1, $res1['total_sincronizadas']);
        $this->assertSame(1, $res2['total_sincronizadas']);
        $this->assertCount(1, $sesionesAlmacenadas);
        $this->assertCount(1, $registrosAlmacenados);
    }

    public function testAislamientoPorRolEntrenadorYMultiTenancy(): void
    {
        Auth::establecer([
            'id' => self::USUARIO_ENTRENADOR_ID,
            'rol' => 'entrenador',
            'id_academia' => self::ACADEMIA_ID,
        ]);

        $sesionRepo = $this->createMock(SesionAsistenciaRepository::class);
        $registroRepo = $this->createMock(RegistroAsistenciaRepository::class);
        $equipoRepo = $this->createMock(EquipoRepository::class);
        $temporadaRepo = $this->createMock(TemporadaRepository::class);
        $jugadorRepo = $this->createMock(JugadorRepository::class);
        $entrenadorRepo = $this->createMock(AsignacionEntrenadorRepository::class);
        $auditoriaRepo = $this->createMock(AuditoriaRepository::class);

        $equipoRepo->method('obtenerPorId')->willReturn(['id' => self::EQUIPO_AJENO_ID, 'estado' => 'activo']);
        $temporadaRepo->method('obtenerActiva')->willReturn(['id' => self::TEMPORADA_ID, 'es_activa' => true]);

        // El entrenador NO está asignado al equipo ajeno
        $entrenadorRepo->expects($this->once())
            ->method('estaAsignado')
            ->with(self::ACADEMIA_ID, self::USUARIO_ENTRENADOR_ID, self::EQUIPO_AJENO_ID, self::TEMPORADA_ID)
            ->willReturn(false);

        $servicio = new AsistenciaService(
            $sesionRepo,
            $registroRepo,
            $equipoRepo,
            $temporadaRepo,
            $jugadorRepo,
            $entrenadorRepo,
            $auditoriaRepo
        );

        $dto = CrearSesionAsistenciaDTO::desdeArray([
            'id_equipo' => self::EQUIPO_AJENO_ID,
            'fecha' => '2026-12-02',
        ]);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(403);
        $servicio->crearSesion($dto);
    }
}

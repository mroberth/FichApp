<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarAsignacionEntrenadorDTO;
use App\DTOs\ActualizarAsignacionJugadorDTO;
use App\DTOs\AsignarEntrenadorEquipoDTO;
use App\DTOs\AsignarJugadorEquipoDTO;
use App\Repositories\AsignacionEntrenadorRepository;
use App\Repositories\AsignacionJugadorRepository;
use App\Repositories\AuditoriaRepository;
use App\Repositories\EquipoRepository;
use App\Repositories\JugadorRepository;
use App\Repositories\TemporadaRepository;
use App\Repositories\UsuarioRepository;
use App\Services\AsignacionPlantelService;
use PDO;
use PHPUnit\Framework\TestCase;

final class AsignacionPlantelServiceTest extends TestCase
{
    private const TENANT_ID = '11111111-1111-1111-1111-111111111111';
    private const ADMIN_ID = '22222222-2222-2222-2222-222222222222';
    private const ENTRENADOR_ID = '33333333-3333-3333-3333-333333333333';
    private const EQUIPO_A_ID = '44444444-4444-4444-4444-444444444441';
    private const EQUIPO_B_ID = '44444444-4444-4444-4444-444444444442';
    private const JUGADOR_ID = '55555555-5555-5555-5555-555555555555';
    private const TEMPORADA_ID = '66666666-6666-6666-6666-666666666666';
    private const ASIGNACION_ID = '77777777-7777-7777-7777-777777777777';

    private AsignacionJugadorRepository $asigJugadorRepo;
    private AsignacionEntrenadorRepository $asigEntrenadorRepo;
    private EquipoRepository $equipoRepo;
    private JugadorRepository $jugadorRepo;
    private TemporadaRepository $temporadaRepo;
    private UsuarioRepository $usuarioRepo;
    private AuditoriaRepository $auditoriaRepo;
    private Database $db;
    private PDO $pdo;
    private AsignacionPlantelService $servicio;

    protected function setUp(): void
    {
        $this->asigJugadorRepo = $this->createMock(AsignacionJugadorRepository::class);
        $this->asigEntrenadorRepo = $this->createMock(AsignacionEntrenadorRepository::class);
        $this->equipoRepo = $this->createMock(EquipoRepository::class);
        $this->jugadorRepo = $this->createMock(JugadorRepository::class);
        $this->temporadaRepo = $this->createMock(TemporadaRepository::class);
        $this->usuarioRepo = $this->createMock(UsuarioRepository::class);
        $this->auditoriaRepo = $this->createMock(AuditoriaRepository::class);
        $this->db = $this->createMock(Database::class);
        $this->pdo = $this->createMock(PDO::class);

        $this->db->method('obtenerPdo')->willReturn($this->pdo);

        $this->servicio = new AsignacionPlantelService(
            $this->asigJugadorRepo,
            $this->asigEntrenadorRepo,
            $this->equipoRepo,
            $this->jugadorRepo,
            $this->temporadaRepo,
            $this->usuarioRepo,
            $this->auditoriaRepo,
            $this->db
        );
    }

    public function testAsignarJugadorBaseExitosamenteConAuditoria(): void
    {
        $dto = AsignarJugadorEquipoDTO::desdePeticion([
            'id_jugador' => self::JUGADOR_ID,
            'tipo_asignacion' => 'base',
            'dorsal' => '10',
            'posicion' => 'Mediocampista'
        ]);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->with(self::EQUIPO_A_ID, self::TENANT_ID)
            ->willReturn([
                'id' => self::EQUIPO_A_ID,
                'nombre' => 'Sub-13 Rojinegro',
                'genero' => 'masculino',
                'estado' => 'activo',
                'id_categoria' => '88888888-8888-8888-8888-888888888888'
            ]);

        $this->jugadorRepo->method('buscarPorIdYAcademia')
            ->with(self::JUGADOR_ID, self::TENANT_ID)
            ->willReturn([
                'id' => self::JUGADOR_ID,
                'nombre' => 'Santiago',
                'apellido' => 'Morales',
                'fecha_nacimiento' => '2013-04-15',
                'tipo_cedula' => null,
                'cedula' => null,
                'genero' => 'M',
                'estado' => 'activo'
            ]);

        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->with(self::TENANT_ID)
            ->willReturn([
                'id' => self::TEMPORADA_ID,
                'nombre' => 'Apertura 2026',
                'anio' => 2026,
                'periodo' => 'apertura',
                'es_activa' => true
            ]);

        $this->asigJugadorRepo->method('buscarPorJugadorEquipoTemporada')->willReturn(null);
        $this->asigJugadorRepo->method('buscarAsignacionBasePorJugadorYTemporada')->willReturn(null);
        $this->asigJugadorRepo->method('existeDorsalEnEquipoYTemporada')->willReturn(false);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->asigJugadorRepo->expects($this->once())
            ->method('crear')
            ->with([
                'id_academia' => self::TENANT_ID,
                'id_jugador' => self::JUGADOR_ID,
                'id_equipo' => self::EQUIPO_A_ID,
                'id_temporada' => self::TEMPORADA_ID,
                'tipo_asignacion' => 'base',
                'dorsal' => '10',
                'posicion' => 'Mediocampista'
            ])
            ->willReturn([
                'id' => self::ASIGNACION_ID,
                'id_academia' => self::TENANT_ID,
                'id_jugador' => self::JUGADOR_ID,
                'id_equipo' => self::EQUIPO_A_ID,
                'id_temporada' => self::TEMPORADA_ID,
                'tipo_asignacion' => 'base',
                'dorsal' => '10',
                'posicion' => 'Mediocampista',
                'creado_en' => '2026-12-01T16:00:00Z'
            ]);

        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(
                self::TENANT_ID,
                self::ADMIN_ID,
                'ASIGNAR_JUGADOR_EQUIPO',
                'asignacion_jugador_equipo',
                self::ASIGNACION_ID
            );

        $res = $this->servicio->asignarJugador(self::EQUIPO_A_ID, $dto, self::TENANT_ID, self::ADMIN_ID);

        $this->assertSame(self::ASIGNACION_ID, $res['id']);
        $this->assertSame('base', $res['tipo_asignacion']);
        $this->assertSame('10', $res['dorsal']);
        $this->assertSame('Santiago', $res['nombre']);
    }

    public function testAsignarJugadorRechazaSegundoEquipoBaseEnMismaTemporada(): void
    {
        $dto = AsignarJugadorEquipoDTO::desdePeticion([
            'id_jugador' => self::JUGADOR_ID,
            'tipo_asignacion' => 'base',
            'dorsal' => '7'
        ]);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->with(self::EQUIPO_B_ID, self::TENANT_ID)
            ->willReturn([
                'id' => self::EQUIPO_B_ID,
                'nombre' => 'Sub-15 A',
                'estado' => 'activo'
            ]);

        $this->jugadorRepo->method('buscarPorIdYAcademia')
            ->with(self::JUGADOR_ID, self::TENANT_ID)
            ->willReturn([
                'id' => self::JUGADOR_ID,
                'estado' => 'activo'
            ]);

        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->willReturn(['id' => self::TEMPORADA_ID, 'nombre' => 'Apertura 2026']);

        $this->asigJugadorRepo->method('buscarPorJugadorEquipoTemporada')->willReturn(null);
        $this->asigJugadorRepo->method('buscarAsignacionBasePorJugadorYTemporada')
            ->with(self::JUGADOR_ID, self::TEMPORADA_ID, self::TENANT_ID)
            ->willReturn([
                'id' => self::ASIGNACION_ID,
                'id_equipo' => self::EQUIPO_A_ID,
                'equipo_nombre' => 'Sub-13 Rojinegro'
            ]);

        $this->pdo->expects($this->never())->method('beginTransaction');

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        try {
            $this->servicio->asignarJugador(self::EQUIPO_B_ID, $dto, self::TENANT_ID, self::ADMIN_ID);
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::CONFLICTO_REGISTRO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testAsignarJugadorComoRefuerzoConDorsalAlfanumericoEnMayusculas(): void
    {
        $dto = AsignarJugadorEquipoDTO::desdePeticion([
            'id_jugador' => self::JUGADOR_ID,
            'id_temporada' => self::TEMPORADA_ID,
            'tipo_asignacion' => 'refuerzo',
            'dorsal' => '10b',
            'posicion' => 'Delantero'
        ]);

        $this->assertSame('10B', $dto->dorsal);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->willReturn(['id' => self::EQUIPO_B_ID, 'nombre' => 'Sub-15 A', 'estado' => 'activo']);

        $this->jugadorRepo->method('buscarPorIdYAcademia')
            ->willReturn([
                'id' => self::JUGADOR_ID,
                'nombre' => 'Santiago',
                'apellido' => 'Morales',
                'fecha_nacimiento' => '2013-04-15',
                'tipo_cedula' => null,
                'cedula' => null,
                'genero' => 'M',
                'estado' => 'activo'
            ]);

        $this->temporadaRepo->method('buscarPorIdYAcademia')
            ->with(self::TEMPORADA_ID, self::TENANT_ID)
            ->willReturn(['id' => self::TEMPORADA_ID, 'nombre' => 'Apertura 2026']);

        $this->asigJugadorRepo->method('buscarPorJugadorEquipoTemporada')->willReturn(null);
        $this->asigJugadorRepo->expects($this->once())
            ->method('buscarAsignacionBasePorJugadorYTemporada')
            ->with(self::JUGADOR_ID, self::TEMPORADA_ID, self::TENANT_ID)
            ->willReturn(null);
        $this->asigJugadorRepo->method('existeDorsalEnEquipoYTemporada')
            ->with('10B', self::EQUIPO_B_ID, self::TEMPORADA_ID, self::TENANT_ID)
            ->willReturn(false);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->asigJugadorRepo->expects($this->once())
            ->method('crear')
            ->willReturn([
                'id' => self::ASIGNACION_ID,
                'id_academia' => self::TENANT_ID,
                'id_jugador' => self::JUGADOR_ID,
                'id_equipo' => self::EQUIPO_B_ID,
                'id_temporada' => self::TEMPORADA_ID,
                'tipo_asignacion' => 'refuerzo',
                'dorsal' => '10B',
                'posicion' => 'Delantero'
            ]);

        $res = $this->servicio->asignarJugador(self::EQUIPO_B_ID, $dto, self::TENANT_ID, self::ADMIN_ID);

        $this->assertSame('refuerzo', $res['tipo_asignacion']);
        $this->assertSame('10B', $res['dorsal']);
    }

    public function testAsignarJugadorRechazaDorsalDuplicadoEnMismoEquipoYTemporada(): void
    {
        $dto = AsignarJugadorEquipoDTO::desdePeticion([
            'id_jugador' => self::JUGADOR_ID,
            'tipo_asignacion' => 'refuerzo',
            'dorsal' => '10B'
        ]);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->willReturn(['id' => self::EQUIPO_A_ID, 'nombre' => 'Sub-13 A', 'estado' => 'activo']);
        $this->jugadorRepo->method('buscarPorIdYAcademia')
            ->willReturn(['id' => self::JUGADOR_ID, 'estado' => 'activo']);
        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->willReturn(['id' => self::TEMPORADA_ID, 'nombre' => 'Apertura 2026']);

        $this->asigJugadorRepo->method('buscarPorJugadorEquipoTemporada')->willReturn(null);
        $this->asigJugadorRepo->method('existeDorsalEnEquipoYTemporada')
            ->with('10B', self::EQUIPO_A_ID, self::TEMPORADA_ID, self::TENANT_ID)
            ->willReturn(true);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        $this->servicio->asignarJugador(self::EQUIPO_A_ID, $dto, self::TENANT_ID, self::ADMIN_ID);
    }

    public function testDtoRechazaDorsalInvalidoYPosicionInvalida(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        AsignarJugadorEquipoDTO::desdePeticion([
            'id_jugador' => self::JUGADOR_ID,
            'tipo_asignacion' => 'base',
            'dorsal' => '10-B'
        ]);
    }

    public function testActualizarAsignacionJugadorRechazaCambioABaseSiYaTieneOtroBase(): void
    {
        $dto = ActualizarAsignacionJugadorDTO::desdePeticion([
            'tipo_asignacion' => 'base',
            'dorsal' => '9'
        ]);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->willReturn(['id' => self::EQUIPO_B_ID, 'nombre' => 'Sub-15 A']);

        $this->asigJugadorRepo->method('buscarPorIdYEquipoYAcademia')
            ->with(self::ASIGNACION_ID, self::EQUIPO_B_ID, self::TENANT_ID)
            ->willReturn([
                'id' => self::ASIGNACION_ID,
                'id_jugador' => self::JUGADOR_ID,
                'id_equipo' => self::EQUIPO_B_ID,
                'id_temporada' => self::TEMPORADA_ID,
                'tipo_asignacion' => 'refuerzo',
                'dorsal' => '10B',
                'posicion' => 'Delantero'
            ]);

        $this->asigJugadorRepo->method('buscarAsignacionBasePorJugadorYTemporada')
            ->with(self::JUGADOR_ID, self::TEMPORADA_ID, self::TENANT_ID, self::ASIGNACION_ID)
            ->willReturn([
                'id' => 'otra-asignacion-id',
                'id_equipo' => self::EQUIPO_A_ID,
                'equipo_nombre' => 'Sub-13 Rojinegro'
            ]);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        $this->servicio->actualizarAsignacionJugador(
            self::EQUIPO_B_ID,
            self::ASIGNACION_ID,
            $dto,
            self::TENANT_ID,
            self::ADMIN_ID
        );
    }

    public function testRetirarJugadorDelPlantelEjecutaDeleteYAuditoria(): void
    {
        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->willReturn(['id' => self::EQUIPO_A_ID, 'nombre' => 'Sub-13 A']);

        $this->asigJugadorRepo->method('buscarPorIdYEquipoYAcademia')
            ->with(self::ASIGNACION_ID, self::EQUIPO_A_ID, self::TENANT_ID)
            ->willReturn([
                'id' => self::ASIGNACION_ID,
                'id_jugador' => self::JUGADOR_ID,
                'id_equipo' => self::EQUIPO_A_ID,
                'id_temporada' => self::TEMPORADA_ID,
                'tipo_asignacion' => 'base',
                'dorsal' => '10'
            ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->asigJugadorRepo->expects($this->once())
            ->method('eliminar')
            ->with(self::ASIGNACION_ID, self::EQUIPO_A_ID, self::TENANT_ID)
            ->willReturn(true);

        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(
                self::TENANT_ID,
                self::ADMIN_ID,
                'RETIRAR_JUGADOR_EQUIPO',
                'asignacion_jugador_equipo',
                self::ASIGNACION_ID
            );

        $this->servicio->retirarJugador(self::EQUIPO_A_ID, self::ASIGNACION_ID, self::TENANT_ID, self::ADMIN_ID);
    }

    public function testAsignarEntrenadorExitosamenteConValidacionDeRol(): void
    {
        $dto = AsignarEntrenadorEquipoDTO::desdePeticion([
            'id_usuario' => self::ENTRENADOR_ID,
            'rol_cuerpo_tecnico' => 'principal'
        ]);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->with(self::EQUIPO_A_ID, self::TENANT_ID)
            ->willReturn(['id' => self::EQUIPO_A_ID, 'nombre' => 'Sub-13 Rojinegro', 'estado' => 'activo']);

        $this->usuarioRepo->method('buscarPorIdYAcademia')
            ->with(self::ENTRENADOR_ID, self::TENANT_ID)
            ->willReturn([
                'id' => self::ENTRENADOR_ID,
                'nombre' => 'Carlos',
                'apellido' => 'Mendoza',
                'nombre_usuario' => 'cmendoza',
                'rol_codigo' => 'entrenador',
                'estado' => 'activo'
            ]);

        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->willReturn(['id' => self::TEMPORADA_ID, 'nombre' => 'Apertura 2026']);

        $this->asigEntrenadorRepo->method('buscarPorUsuarioEquipoTemporada')->willReturn(null);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->asigEntrenadorRepo->expects($this->once())
            ->method('crear')
            ->with([
                'id_academia' => self::TENANT_ID,
                'id_usuario' => self::ENTRENADOR_ID,
                'id_equipo' => self::EQUIPO_A_ID,
                'id_temporada' => self::TEMPORADA_ID,
                'rol_cuerpo_tecnico' => 'principal'
            ])
            ->willReturn([
                'id' => self::ASIGNACION_ID,
                'id_academia' => self::TENANT_ID,
                'id_usuario' => self::ENTRENADOR_ID,
                'id_equipo' => self::EQUIPO_A_ID,
                'id_temporada' => self::TEMPORADA_ID,
                'rol_cuerpo_tecnico' => 'principal'
            ]);

        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(
                self::TENANT_ID,
                self::ADMIN_ID,
                'ASIGNAR_ENTRENADOR_EQUIPO',
                'asignacion_entrenador_equipo',
                self::ASIGNACION_ID
            );

        $res = $this->servicio->asignarEntrenador(self::EQUIPO_A_ID, $dto, self::TENANT_ID, self::ADMIN_ID);

        $this->assertSame(self::ASIGNACION_ID, $res['id']);
        $this->assertSame('principal', $res['rol_cuerpo_tecnico']);
        $this->assertSame('entrenador', $res['rol_codigo']);
    }

    public function testAsignarEntrenadorRechazaUsuarioQueNoEsEntrenador(): void
    {
        $dto = AsignarEntrenadorEquipoDTO::desdePeticion([
            'id_usuario' => self::ADMIN_ID,
            'rol_cuerpo_tecnico' => 'asistente'
        ]);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->willReturn(['id' => self::EQUIPO_A_ID, 'nombre' => 'Sub-13', 'estado' => 'activo']);

        $this->usuarioRepo->method('buscarPorIdYAcademia')
            ->with(self::ADMIN_ID, self::TENANT_ID)
            ->willReturn([
                'id' => self::ADMIN_ID,
                'rol_codigo' => 'administrador',
                'estado' => 'activo'
            ]);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        $this->servicio->asignarEntrenador(self::EQUIPO_A_ID, $dto, self::TENANT_ID, self::ADMIN_ID);
    }

    public function testDtoRechazaRolCuerpoTecnicoInvalido(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        AsignarEntrenadorEquipoDTO::desdePeticion([
            'id_usuario' => self::ENTRENADOR_ID,
            'rol_cuerpo_tecnico' => 'aguatero'
        ]);
    }

    public function testActualizarRolYRetirarEntrenadorAuditanCorrectamente(): void
    {
        $dto = ActualizarAsignacionEntrenadorDTO::desdePeticion([
            'rol_cuerpo_tecnico' => 'preparador_fisico'
        ]);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->willReturn(['id' => self::EQUIPO_A_ID, 'nombre' => 'Sub-13']);

        $this->asigEntrenadorRepo->method('buscarPorIdYEquipoYAcademia')
            ->with(self::ASIGNACION_ID, self::EQUIPO_A_ID, self::TENANT_ID)
            ->willReturn([
                'id' => self::ASIGNACION_ID,
                'id_usuario' => self::ENTRENADOR_ID,
                'id_equipo' => self::EQUIPO_A_ID,
                'id_temporada' => self::TEMPORADA_ID,
                'rol_cuerpo_tecnico' => 'asistente'
            ]);

        $this->pdo->expects($this->exactly(2))->method('beginTransaction');
        $this->pdo->expects($this->exactly(2))->method('commit');

        $this->asigEntrenadorRepo->expects($this->once())
            ->method('actualizarRol')
            ->with(self::ASIGNACION_ID, self::EQUIPO_A_ID, self::TENANT_ID, 'preparador_fisico')
            ->willReturn([
                'id' => self::ASIGNACION_ID,
                'id_usuario' => self::ENTRENADOR_ID,
                'id_equipo' => self::EQUIPO_A_ID,
                'id_temporada' => self::TEMPORADA_ID,
                'rol_cuerpo_tecnico' => 'preparador_fisico'
            ]);

        $this->asigEntrenadorRepo->expects($this->once())
            ->method('eliminar')
            ->with(self::ASIGNACION_ID, self::EQUIPO_A_ID, self::TENANT_ID)
            ->willReturn(true);

        $this->auditoriaRepo->expects($this->exactly(2))->method('registrar');

        $actualizado = $this->servicio->actualizarRolEntrenador(
            self::EQUIPO_A_ID,
            self::ASIGNACION_ID,
            $dto,
            self::TENANT_ID,
            self::ADMIN_ID
        );

        $this->assertSame('preparador_fisico', $actualizado['rol_cuerpo_tecnico']);

        $this->servicio->retirarEntrenador(
            self::EQUIPO_A_ID,
            self::ASIGNACION_ID,
            self::TENANT_ID,
            self::ADMIN_ID
        );
    }

    public function testAislamientoMultiTenantRechazaRecursosDeOtraAcademia(): void
    {
        $otroTenant = '99999999-9999-9999-9999-999999999999';
        $dto = AsignarJugadorEquipoDTO::desdePeticion([
            'id_jugador' => self::JUGADOR_ID,
            'tipo_asignacion' => 'base'
        ]);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->with(self::EQUIPO_A_ID, $otroTenant)
            ->willReturn(null);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(404);

        $this->servicio->asignarJugador(self::EQUIPO_A_ID, $dto, $otroTenant, self::ADMIN_ID);
    }

    public function testEntrenadorNoAsignadoNoPuedeLeerPlantelDeOtroEquipo(): void
    {
        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->with(self::EQUIPO_B_ID, self::TENANT_ID)
            ->willReturn([
                'id' => self::EQUIPO_B_ID,
                'nombre' => 'Sub-17 B',
                'genero' => 'masculino',
                'estado' => 'activo',
                'id_categoria' => '88888888-8888-8888-8888-888888888888'
            ]);

        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->with(self::TENANT_ID)
            ->willReturn([
                'id' => self::TEMPORADA_ID,
                'nombre' => 'Apertura 2026',
                'anio' => 2026,
                'periodo' => 'apertura',
                'es_activa' => true
            ]);

        $this->asigEntrenadorRepo->method('estaEntrenadorAsignadoAEquipo')
            ->with(self::ENTRENADOR_ID, self::EQUIPO_B_ID, self::TEMPORADA_ID, self::TENANT_ID)
            ->willReturn(false);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(403);

        try {
            $this->servicio->listarJugadoresDeEquipo(
                self::EQUIPO_B_ID,
                self::TENANT_ID,
                self::ENTRENADOR_ID,
                'entrenador'
            );
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::ACCESO_DENEGADO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testEntrenadorAsignadoConsultaSusEquiposConConteoReal(): void
    {
        $this->usuarioRepo->method('buscarPorIdYAcademia')
            ->with(self::ENTRENADOR_ID, self::TENANT_ID)
            ->willReturn([
                'id' => self::ENTRENADOR_ID,
                'nombre' => 'Carlos',
                'apellido' => 'Mendoza',
                'nombre_usuario' => 'cmendoza',
                'rol_codigo' => 'entrenador'
            ]);

        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->with(self::TENANT_ID)
            ->willReturn([
                'id' => self::TEMPORADA_ID,
                'nombre' => 'Apertura 2026',
                'anio' => 2026,
                'periodo' => 'apertura',
                'es_activa' => true
            ]);

        $this->asigEntrenadorRepo->method('listarEquiposPorEntrenadorYTemporada')
            ->with(self::ENTRENADOR_ID, self::TEMPORADA_ID, self::TENANT_ID)
            ->willReturn([
                [
                    'id_asignacion' => self::ASIGNACION_ID,
                    'id_equipo' => self::EQUIPO_A_ID,
                    'id' => self::EQUIPO_A_ID,
                    'nombre' => 'Sub-13 Rojinegro',
                    'rol_cuerpo_tecnico' => 'principal',
                    'total_jugadores' => 18
                ]
            ]);

        $res = $this->servicio->listarEquiposDeEntrenador(
            self::ENTRENADOR_ID,
            self::TENANT_ID,
            self::ENTRENADOR_ID,
            'entrenador'
        );

        $this->assertSame(1, $res['total']);
        $this->assertSame(18, $res['equipos'][0]['total_jugadores']);
    }

    public function testAsignarJugadorRechazaAtletaMayorEnCategoriaInferiorComoSub6(): void
    {
        $dto = AsignarJugadorEquipoDTO::desdePeticion([
            'id_jugador' => self::JUGADOR_ID,
            'tipo_asignacion' => 'refuerzo',
            'dorsal' => '10'
        ]);

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->willReturn([
                'id' => self::EQUIPO_B_ID,
                'nombre' => 'Formativo Sub-6',
                'estado' => 'activo',
                'categoria_nombre' => 'Sub-6',
                'categoria_anio_base' => 2021
            ]);

        $this->jugadorRepo->method('buscarPorIdYAcademia')
            ->willReturn([
                'id' => self::JUGADOR_ID,
                'fecha_nacimiento' => '2016-05-10',
                'estado' => 'activo'
            ]);

        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->willReturn(['id' => self::TEMPORADA_ID, 'nombre' => 'Apertura 2026', 'anio' => 2026]);

        $this->asigJugadorRepo->method('buscarPorJugadorEquipoTemporada')->willReturn(null);
        $this->asigJugadorRepo->method('buscarAsignacionBasePorJugadorYTemporada')->willReturn([
            'id' => self::ASIGNACION_ID,
            'id_equipo' => self::EQUIPO_A_ID,
            'equipo_nombre' => 'Sub-10 Competitivo',
            'categoria_nombre' => 'Sub-10',
            'categoria_anio_base' => 2016
        ]);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        $this->servicio->asignarJugador(self::EQUIPO_B_ID, $dto, self::TENANT_ID, self::ADMIN_ID);
    }

    public function testAsignarJugadorPermiteHastaDosCategoriasPorEncima(): void
    {
        $dto = AsignarJugadorEquipoDTO::desdePeticion([
            'id_jugador' => self::JUGADOR_ID,
            'tipo_asignacion' => 'refuerzo',
            'dorsal' => '11'
        ]);

        // Nacido 2016 (10 años en 2026 -> Sub-11 natural) jugando en Sub-13 (+2 categorías, año base 2014)
        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->willReturn([
                'id' => self::EQUIPO_B_ID,
                'nombre' => 'Sub-13 A',
                'estado' => 'activo',
                'categoria_nombre' => 'Sub-13',
                'categoria_anio_base' => 2014
            ]);

        $this->jugadorRepo->method('buscarPorIdYAcademia')
            ->willReturn([
                'id' => self::JUGADOR_ID,
                'nombre' => 'Abraam',
                'apellido' => 'Castillo',
                'fecha_nacimiento' => '2016-05-10',
                'tipo_cedula' => null,
                'cedula' => null,
                'genero' => 'M',
                'estado' => 'activo'
            ]);

        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->willReturn(['id' => self::TEMPORADA_ID, 'nombre' => 'Apertura 2026', 'anio' => 2026]);

        $this->asigJugadorRepo->method('buscarPorJugadorEquipoTemporada')->willReturn(null);
        $this->asigJugadorRepo->method('buscarAsignacionBasePorJugadorYTemporada')->willReturn([
            'id' => self::ASIGNACION_ID,
            'id_equipo' => self::EQUIPO_A_ID,
            'equipo_nombre' => 'Sub-11 A',
            'categoria_nombre' => 'Sub-11',
            'categoria_anio_base' => 2016
        ]);
        $this->asigJugadorRepo->method('existeDorsalEnEquipoYTemporada')->willReturn(false);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');
        $this->asigJugadorRepo->expects($this->once())->method('crear')->willReturn([
            'id' => self::ASIGNACION_ID,
            'id_academia' => self::TENANT_ID,
            'id_jugador' => self::JUGADOR_ID,
            'id_equipo' => self::EQUIPO_B_ID,
            'id_temporada' => self::TEMPORADA_ID,
            'tipo_asignacion' => 'refuerzo',
            'dorsal' => '11',
            'posicion' => null
        ]);

        $res = $this->servicio->asignarJugador(self::EQUIPO_B_ID, $dto, self::TENANT_ID, self::ADMIN_ID);
        $this->assertSame('refuerzo', $res['tipo_asignacion']);
    }

    public function testAsignarJugadorRechazaMasDeDosCategoriasPorEncima(): void
    {
        $dto = AsignarJugadorEquipoDTO::desdePeticion([
            'id_jugador' => self::JUGADOR_ID,
            'tipo_asignacion' => 'refuerzo'
        ]);

        // Nacido 2016 (Sub-11 natural) intentando entrar en Sub-14 (+3 categorías, año base 2013)
        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->willReturn([
                'id' => self::EQUIPO_B_ID,
                'nombre' => 'Sub-14 A',
                'estado' => 'activo',
                'categoria_nombre' => 'Sub-14',
                'categoria_anio_base' => 2013
            ]);

        $this->jugadorRepo->method('buscarPorIdYAcademia')
            ->willReturn([
                'id' => self::JUGADOR_ID,
                'fecha_nacimiento' => '2016-05-10',
                'estado' => 'activo'
            ]);

        $this->temporadaRepo->method('buscarActivaPorAcademia')
            ->willReturn(['id' => self::TEMPORADA_ID, 'nombre' => 'Apertura 2026', 'anio' => 2026]);

        $this->asigJugadorRepo->method('buscarPorJugadorEquipoTemporada')->willReturn(null);
        $this->asigJugadorRepo->method('buscarAsignacionBasePorJugadorYTemporada')->willReturn(null);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        $this->servicio->asignarJugador(self::EQUIPO_B_ID, $dto, self::TENANT_ID, self::ADMIN_ID);
    }
}

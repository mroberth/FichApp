<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarVinculoFamiliarDTO;
use App\DTOs\CrearRepresentanteDTO;
use App\DTOs\VincularRepresentanteDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\JugadorRepresentanteRepository;
use App\Repositories\JugadorRepository;
use App\Repositories\RepresentanteRepository;
use App\Services\RepresentanteService;
use PDO;
use PHPUnit\Framework\TestCase;

final class RepresentanteServiceTest extends TestCase
{
    private RepresentanteRepository $representanteRepo;
    private JugadorRepresentanteRepository $vinculoRepo;
    private JugadorRepository $jugadorRepo;
    private AuditoriaRepository $auditoriaRepo;
    private Database $db;
    private PDO $pdo;
    private RepresentanteService $servicio;

    protected function setUp(): void
    {
        $this->representanteRepo = $this->createMock(RepresentanteRepository::class);
        $this->vinculoRepo = $this->createMock(JugadorRepresentanteRepository::class);
        $this->jugadorRepo = $this->createMock(JugadorRepository::class);
        $this->auditoriaRepo = $this->createMock(AuditoriaRepository::class);
        $this->db = $this->createMock(Database::class);
        $this->pdo = $this->createMock(PDO::class);

        $this->db->method('obtenerPdo')->willReturn($this->pdo);

        $this->servicio = new RepresentanteService(
            $this->representanteRepo,
            $this->vinculoRepo,
            $this->jugadorRepo,
            $this->auditoriaRepo,
            $this->db
        );
    }

    public function testCrearRepresentanteExitosamente(): void
    {
        $dto = CrearRepresentanteDTO::desdePeticion([
            'nombre' => 'María Elena',
            'apellido' => 'Rodríguez',
            'tipo_cedula' => 'V',
            'cedula' => '15444333',
            'telefono' => '04141234567',
            'correo' => 'maria.rodriguez@ejemplo.com',
            'direccion' => 'Av. Lara, Barquisimeto'
        ]);

        $this->representanteRepo->method('buscarPorCedulaYAcademia')
            ->with('V', '15444333', 'tenant-uuid-1')
            ->willReturn(null);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->representanteRepo->expects($this->once())
            ->method('crear')
            ->willReturn([
                'id' => 'rep-uuid-1',
                'id_academia' => 'tenant-uuid-1',
                'nombre' => 'María Elena',
                'apellido' => 'Rodríguez',
                'tipo_cedula' => 'V',
                'cedula' => '15444333',
                'telefono' => '04141234567',
                'correo' => 'maria.rodriguez@ejemplo.com',
                'direccion' => 'Av. Lara, Barquisimeto',
                'estado' => 'activo'
            ]);

        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(
                'tenant-uuid-1',
                'admin-uuid-1',
                'CREAR_REPRESENTANTE',
                'representante',
                'rep-uuid-1'
            );

        $resultado = $this->servicio->crear($dto, 'tenant-uuid-1', 'admin-uuid-1');

        $this->assertSame('rep-uuid-1', $resultado['id']);
        $this->assertSame('04141234567', $resultado['telefono']);
        $this->assertSame([], $resultado['jugadores']);
    }

    public function testCrearRepresentanteLanzaConflictoSiCedulaYaExisteEnAcademia(): void
    {
        $dto = CrearRepresentanteDTO::desdePeticion([
            'nombre' => 'Carlos',
            'apellido' => 'Pérez',
            'tipo_cedula' => 'V',
            'cedula' => '15444333',
            'telefono' => '04129876543'
        ]);

        $this->representanteRepo->method('buscarPorCedulaYAcademia')
            ->with('V', '15444333', 'tenant-uuid-1')
            ->willReturn(['id' => 'rep-existente']);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        try {
            $this->servicio->crear($dto, 'tenant-uuid-1', 'admin-uuid-1');
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::CONFLICTO_REGISTRO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testDtoRechazaPrefijoTelefonicoVenezolanoInvalido(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        CrearRepresentanteDTO::desdePeticion([
            'nombre' => 'Ana',
            'apellido' => 'López',
            'tipo_cedula' => 'V',
            'cedula' => '18222111',
            'telefono' => '04151234567'
        ]);
    }

    public function testDtoRechazaNombreConNumeros(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        CrearRepresentanteDTO::desdePeticion([
            'nombre' => 'Ana123',
            'apellido' => 'López',
            'tipo_cedula' => 'V',
            'cedula' => '18222111',
            'telefono' => '04141234567'
        ]);
    }

    public function testDtoRechazaParentescoFueraDeCatalogo(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        VincularRepresentanteDTO::desdePeticion([
            'id_representante' => '11111111-1111-1111-1111-111111111111',
            'parentesco' => 'primo',
            'es_contacto_principal' => true
        ]);
    }

    public function testVerificarDisponibilidadDevuelveDatosParaReutilizacionFamiliar(): void
    {
        $this->representanteRepo->method('buscarPorCedulaYAcademia')
            ->with('V', '15444333', 'tenant-uuid-1', null)
            ->willReturn([
                'id' => 'rep-uuid-1',
                'nombre' => 'María Elena',
                'apellido' => 'Rodríguez',
                'tipo_cedula' => 'V',
                'cedula' => '15444333',
                'telefono' => '04141234567',
                'estado' => 'activo'
            ]);

        $res = $this->servicio->verificarDisponibilidad('tenant-uuid-1', 'V', '15444333');

        $this->assertFalse($res['disponible']);
        $this->assertTrue($res['existe']);
        $this->assertSame('rep-uuid-1', $res['representante']['id']);
    }

    public function testVincularMismoRepresentanteADosHermanosNM(): void
    {
        $repUuid = '11111111-1111-1111-1111-111111111111';
        $jugador1Uuid = '22222222-2222-2222-2222-222222222221';
        $jugador2Uuid = '22222222-2222-2222-2222-222222222222';

        $dto = VincularRepresentanteDTO::desdePeticion([
            'id_representante' => $repUuid,
            'parentesco' => 'madre',
            'es_contacto_principal' => true
        ]);

        $this->jugadorRepo->method('buscarPorIdYAcademia')
            ->willReturnMap([
                [$jugador1Uuid, 'tenant-uuid-1', ['id' => $jugador1Uuid, 'id_academia' => 'tenant-uuid-1']],
                [$jugador2Uuid, 'tenant-uuid-1', ['id' => $jugador2Uuid, 'id_academia' => 'tenant-uuid-1']]
            ]);

        $this->representanteRepo->method('buscarPorIdYAcademia')
            ->with($repUuid, 'tenant-uuid-1')
            ->willReturn(['id' => $repUuid, 'id_academia' => 'tenant-uuid-1']);

        $this->vinculoRepo->method('buscarVinculo')->willReturn(null);

        $this->pdo->expects($this->exactly(2))->method('beginTransaction');
        $this->pdo->expects($this->exactly(2))->method('commit');

        $this->vinculoRepo->expects($this->exactly(2))
            ->method('desmarcarContactoPrincipal');

        $this->vinculoRepo->expects($this->exactly(2))
            ->method('crearVinculo')
            ->willReturnOnConsecutiveCalls(
                [
                    'id' => 'vinculo-1',
                    'id_academia' => 'tenant-uuid-1',
                    'id_jugador' => $jugador1Uuid,
                    'id_representante' => $repUuid,
                    'parentesco' => 'madre',
                    'es_contacto_principal' => true
                ],
                [
                    'id' => 'vinculo-2',
                    'id_academia' => 'tenant-uuid-1',
                    'id_jugador' => $jugador2Uuid,
                    'id_representante' => $repUuid,
                    'parentesco' => 'madre',
                    'es_contacto_principal' => true
                ]
            );

        $v1 = $this->servicio->vincularAJugador($jugador1Uuid, $dto, 'tenant-uuid-1', 'admin-uuid-1');
        $v2 = $this->servicio->vincularAJugador($jugador2Uuid, $dto, 'tenant-uuid-1', 'admin-uuid-1');

        $this->assertSame($jugador1Uuid, $v1['id_jugador']);
        $this->assertSame($jugador2Uuid, $v2['id_jugador']);
        $this->assertSame($repUuid, $v1['id_representante']);
        $this->assertSame($repUuid, $v2['id_representante']);
    }

    public function testActualizarVinculoDesmarcaContactoPrincipalAnterior(): void
    {
        $repUuid = '11111111-1111-1111-1111-111111111111';
        $jugadorUuid = '22222222-2222-2222-2222-222222222221';

        $dto = ActualizarVinculoFamiliarDTO::desdePeticion([
            'parentesco' => 'padre',
            'es_contacto_principal' => true
        ]);

        $this->vinculoRepo->method('buscarVinculo')
            ->with($jugadorUuid, $repUuid, 'tenant-uuid-1')
            ->willReturn([
                'id' => 'vinculo-1',
                'id_jugador' => $jugadorUuid,
                'id_representante' => $repUuid,
                'parentesco' => 'tutor_legal',
                'es_contacto_principal' => false
            ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->vinculoRepo->expects($this->once())
            ->method('desmarcarContactoPrincipal')
            ->with($jugadorUuid, 'tenant-uuid-1', $repUuid);

        $this->vinculoRepo->expects($this->once())
            ->method('actualizarVinculo')
            ->with($jugadorUuid, $repUuid, 'tenant-uuid-1', 'padre', true)
            ->willReturn([
                'id' => 'vinculo-1',
                'id_academia' => 'tenant-uuid-1',
                'id_jugador' => $jugadorUuid,
                'id_representante' => $repUuid,
                'parentesco' => 'padre',
                'es_contacto_principal' => true
            ]);

        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(
                'tenant-uuid-1',
                'admin-uuid-1',
                'ACTUALIZAR_VINCULO_FAMILIAR',
                'jugador_representante',
                'vinculo-1'
            );

        $res = $this->servicio->actualizarVinculo($jugadorUuid, $repUuid, $dto, 'tenant-uuid-1', 'admin-uuid-1');

        $this->assertTrue($res['es_contacto_principal']);
        $this->assertSame('padre', $res['parentesco']);
    }

    public function testVincularRechazaCruceEntreAcademias(): void
    {
        $repOtraAcademia = '99999999-9999-9999-9999-999999999999';
        $jugadorUuid = '22222222-2222-2222-2222-222222222221';

        $dto = VincularRepresentanteDTO::desdePeticion([
            'id_representante' => $repOtraAcademia,
            'parentesco' => 'padre',
            'es_contacto_principal' => false
        ]);

        $this->jugadorRepo->method('buscarPorIdYAcademia')
            ->with($jugadorUuid, 'tenant-uuid-1')
            ->willReturn(['id' => $jugadorUuid, 'id_academia' => 'tenant-uuid-1']);

        $this->representanteRepo->method('buscarPorIdYAcademia')
            ->with($repOtraAcademia, 'tenant-uuid-1')
            ->willReturn(null);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(404);

        $this->servicio->vincularAJugador($jugadorUuid, $dto, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testDesvincularEliminaSoloRelacionPivoteYAudita(): void
    {
        $repUuid = '11111111-1111-1111-1111-111111111111';
        $jugadorUuid = '22222222-2222-2222-2222-222222222221';

        $this->vinculoRepo->method('buscarVinculo')
            ->with($jugadorUuid, $repUuid, 'tenant-uuid-1')
            ->willReturn([
                'id' => 'vinculo-1',
                'id_jugador' => $jugadorUuid,
                'id_representante' => $repUuid,
                'parentesco' => 'madre',
                'es_contacto_principal' => false
            ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->vinculoRepo->expects($this->once())
            ->method('eliminarVinculo')
            ->with($jugadorUuid, $repUuid, 'tenant-uuid-1')
            ->willReturn(true);

        $this->representanteRepo->expects($this->never())->method('cambiarEstado');

        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(
                'tenant-uuid-1',
                'admin-uuid-1',
                'DESVINCULAR_REPRESENTANTE_JUGADOR',
                'jugador_representante',
                'vinculo-1'
            );

        $this->servicio->desvincularDeJugador($jugadorUuid, $repUuid, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testVerificarDisponibilidadDetectaCedulaEnPersonalYJugadores(): void
    {
        $this->representanteRepo->method('buscarPorCedulaYAcademia')->willReturn(null);
        $this->representanteRepo->method('existeCedulaEnPersonal')
            ->with('V', '28281433', 'tenant-uuid-1')
            ->willReturn(true);

        $resPersonal = $this->servicio->verificarDisponibilidad('tenant-uuid-1', 'V', '28281433');
        $this->assertFalse($resPersonal['disponible']);
        $this->assertFalse($resPersonal['cedula_disponible']);
        $this->assertFalse($resPersonal['existe']);
        $this->assertSame('personal', $resPersonal['origen_conflicto']);
    }

    public function testCrearRepresentanteRechazaTelefonoYCorreoDuplicados(): void
    {
        $dto = CrearRepresentanteDTO::desdePeticion([
            'nombre' => 'Luis',
            'apellido' => 'Gómez',
            'tipo_cedula' => 'V',
            'cedula' => '19888777',
            'telefono' => '04141234567',
            'correo' => 'duplicado@ejemplo.com'
        ]);

        $this->representanteRepo->method('buscarPorCedulaYAcademia')->willReturn(null);
        $this->representanteRepo->method('existeCedulaEnPersonal')->willReturn(false);
        $this->representanteRepo->method('existeCedulaEnJugadores')->willReturn(false);
        $this->representanteRepo->method('existeTelefonoEnRepresentantes')->willReturn(false);
        $this->representanteRepo->method('existeTelefonoEnPersonal')
            ->with('04141234567', 'tenant-uuid-1')
            ->willReturn(true);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        $this->servicio->crear($dto, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testVincularRechazaSegundaMadreOPadreParaMismoAtleta(): void
    {
        $rep2Uuid = '11111111-1111-1111-1111-111111111112';
        $jugadorUuid = '22222222-2222-2222-2222-222222222221';

        $dto = VincularRepresentanteDTO::desdePeticion([
            'id_representante' => $rep2Uuid,
            'parentesco' => 'madre',
            'es_contacto_principal' => true
        ]);

        $this->jugadorRepo->method('buscarPorIdYAcademia')
            ->with($jugadorUuid, 'tenant-uuid-1')
            ->willReturn(['id' => $jugadorUuid, 'id_academia' => 'tenant-uuid-1']);

        $this->representanteRepo->method('buscarPorIdYAcademia')
            ->with($rep2Uuid, 'tenant-uuid-1')
            ->willReturn(['id' => $rep2Uuid, 'id_academia' => 'tenant-uuid-1']);

        $this->vinculoRepo->method('buscarVinculo')->willReturn(null);
        $this->vinculoRepo->method('buscarPorParentescoYJugador')
            ->with($jugadorUuid, 'madre', 'tenant-uuid-1', null)
            ->willReturn([
                'id' => 'vinculo-existente',
                'id_representante' => '11111111-1111-1111-1111-111111111111',
                'parentesco' => 'madre',
                'nombre' => 'María',
                'apellido' => 'Morales'
            ]);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        try {
            $this->servicio->vincularAJugador($jugadorUuid, $dto, 'tenant-uuid-1', 'admin-uuid-1');
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::CONFLICTO_REGISTRO, $e->obtenerCodigoError());
            throw $e;
        }
    }
}

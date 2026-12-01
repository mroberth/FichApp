<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarJugadorDTO;
use App\DTOs\CambiarEstadoJugadorDTO;
use App\DTOs\CrearJugadorDTO;
use App\DTOs\GuardarFichaMedicaDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\FichaMedicaRepository;
use App\Repositories\JugadorRepository;
use App\Services\JugadorService;
use PDO;
use PHPUnit\Framework\TestCase;

final class JugadorServiceTest extends TestCase
{
    private JugadorRepository $jugadorRepo;
    private FichaMedicaRepository $fichaMedicaRepo;
    private AuditoriaRepository $auditoriaRepo;
    private Database $db;
    private PDO $pdo;
    private JugadorService $servicio;

    protected function setUp(): void
    {
        $this->jugadorRepo = $this->createMock(JugadorRepository::class);
        $this->fichaMedicaRepo = $this->createMock(FichaMedicaRepository::class);
        $this->auditoriaRepo = $this->createMock(AuditoriaRepository::class);
        $this->db = $this->createMock(Database::class);
        $this->pdo = $this->createMock(PDO::class);

        $this->db->method('obtenerPdo')->willReturn($this->pdo);

        $this->servicio = new JugadorService(
            $this->jugadorRepo,
            $this->fichaMedicaRepo,
            $this->auditoriaRepo,
            $this->db
        );
    }

    public function testCrearJugadorSinCedulaExitosamente(): void
    {
        $dto = new CrearJugadorDTO(
            nombre: 'Mateo',
            apellido: 'Pérez',
            fechaNacimiento: '2018-05-12',
            tipoCedula: null,
            cedula: null,
            genero: 'M',
            estado: 'activo'
        );

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->jugadorRepo->expects($this->once())
            ->method('crear')
            ->willReturn([
                'id' => 'jugador-uuid-1',
                'id_academia' => 'tenant-uuid-1',
                'nombre' => 'Mateo',
                'apellido' => 'Pérez',
                'fecha_nacimiento' => '2018-05-12',
                'tipo_cedula' => null,
                'cedula' => null,
                'genero' => 'M',
                'estado' => 'activo'
            ]);

        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(
                'tenant-uuid-1',
                'admin-uuid-1',
                'CREAR_JUGADOR',
                'jugador',
                'jugador-uuid-1'
            );

        $resultado = $this->servicio->crear($dto, null, 'tenant-uuid-1', 'admin-uuid-1');

        $this->assertSame('jugador-uuid-1', $resultado['id']);
        $this->assertNull($resultado['cedula']);
        $this->assertFalse($resultado['tiene_ficha_medica']);
    }

    public function testCrearJugadorLanzaConflictoSiCedulaYaExisteEnAcademia(): void
    {
        $dto = new CrearJugadorDTO(
            nombre: 'Diego',
            apellido: 'Gómez',
            fechaNacimiento: '2012-03-20',
            tipoCedula: 'V',
            cedula: '31555666',
            genero: 'M',
            estado: 'activo'
        );

        $this->jugadorRepo->method('buscarPorCedulaYAcademia')
            ->with('V', '31555666', 'tenant-uuid-1')
            ->willReturn(['id' => 'jugador-existente']);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        try {
            $this->servicio->crear($dto, null, 'tenant-uuid-1', 'admin-uuid-1');
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::CONFLICTO_REGISTRO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testCrearJugadorLanzaConflictoSiCedulaPerteneceAPersonal(): void
    {
        $dto = new CrearJugadorDTO(
            nombre: 'Carlos',
            apellido: 'Méndez',
            fechaNacimiento: '2004-06-10',
            tipoCedula: 'V',
            cedula: '28281433',
            genero: 'M',
            estado: 'activo'
        );

        $this->jugadorRepo->method('buscarPorCedulaYAcademia')
            ->willReturn(null);

        $this->jugadorRepo->method('existeCedulaEnPersonal')
            ->with('V', '28281433', 'tenant-uuid-1')
            ->willReturn(true);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        $this->servicio->crear($dto, null, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testCrearJugadorRechazaEdadMenorATresAnios(): void
    {
        $fechaReciente = (new \DateTimeImmutable('-6 months'))->format('Y-m-d');

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        CrearJugadorDTO::desdePeticion([
            'nombre' => 'Bebé',
            'apellido' => 'Prueba',
            'fecha_nacimiento' => $fechaReciente,
            'genero' => 'M',
        ]);
    }

    public function testCrearJugadorConFichaMedicaSatelite(): void
    {
        $dtoJugador = new CrearJugadorDTO(
            nombre: 'Andrés',
            apellido: 'Salas',
            fechaNacimiento: '2014-08-15',
            tipoCedula: 'V',
            cedula: '33111222',
            genero: 'M',
            estado: 'activo'
        );

        $dtoFicha = new GuardarFichaMedicaDTO(
            grupoSanguineo: 'O+',
            alergias: 'Penicilina',
            condicionMedica: null,
            contactoEmergencia: 'Carlos Salas',
            numeroEmergencia: '04141234567',
            fechaCertificadoMedico: '2026-01-10'
        );

        $this->jugadorRepo->method('buscarPorCedulaYAcademia')
            ->willReturn(null);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->jugadorRepo->method('crear')
            ->willReturn([
                'id' => 'jugador-uuid-2',
                'id_academia' => 'tenant-uuid-1',
                'nombre' => 'Andrés',
                'apellido' => 'Salas',
                'fecha_nacimiento' => '2014-08-15',
                'tipo_cedula' => 'V',
                'cedula' => '33111222',
                'genero' => 'M',
                'estado' => 'activo'
            ]);

        $this->fichaMedicaRepo->expects($this->once())
            ->method('upsert')
            ->willReturn([
                'id_jugador' => 'jugador-uuid-2',
                'id_academia' => 'tenant-uuid-1',
                'grupo_sanguineo' => 'O+',
                'alergias' => 'Penicilina',
                'condicion_medica' => null,
                'contacto_emergencia' => 'Carlos Salas',
                'numero_emergencia' => '04141234567',
                'fecha_certificado_medico' => '2026-01-10'
            ]);

        $resultado = $this->servicio->crear($dtoJugador, $dtoFicha, 'tenant-uuid-1', 'admin-uuid-1');

        $this->assertTrue($resultado['tiene_ficha_medica']);
        $this->assertNotNull($resultado['ficha_medica']);
        $this->assertSame('O+', $resultado['ficha_medica']['grupo_sanguineo']);
    }

    public function testActualizarJugadorLanzaConflictoSiCedulaPerteneceAOtroAtleta(): void
    {
        $dto = new ActualizarJugadorDTO(
            nombre: 'Andrés',
            apellido: 'Salas',
            fechaNacimiento: '2014-08-15',
            tipoCedula: 'V',
            cedula: '33999888',
            genero: 'M'
        );

        $this->jugadorRepo->method('buscarPorIdYAcademia')
            ->with('jugador-uuid-2', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'jugador-uuid-2',
                'id_academia' => 'tenant-uuid-1',
                'nombre' => 'Andrés',
                'apellido' => 'Salas',
                'cedula' => '33111222'
            ]);

        $this->jugadorRepo->method('buscarPorCedulaYAcademia')
            ->with('V', '33999888', 'tenant-uuid-1', 'jugador-uuid-2')
            ->willReturn(['id' => 'otro-jugador-uuid']);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        $this->servicio->actualizar('jugador-uuid-2', $dto, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testGuardarFichaMedicaSateliteUPSERT(): void
    {
        $dto = new GuardarFichaMedicaDTO(
            grupoSanguineo: 'A+',
            alergias: 'Ninguna',
            condicionMedica: 'Asma leve controlada',
            contactoEmergencia: 'María Gómez',
            numeroEmergencia: '04245558899',
            fechaCertificadoMedico: '2026-02-01'
        );

        $this->jugadorRepo->method('buscarPorIdYAcademia')
            ->with('jugador-uuid-3', 'tenant-uuid-1')
            ->willReturn(['id' => 'jugador-uuid-3']);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->fichaMedicaRepo->expects($this->once())
            ->method('upsert')
            ->willReturn([
                'id_jugador' => 'jugador-uuid-3',
                'id_academia' => 'tenant-uuid-1',
                'grupo_sanguineo' => 'A+',
                'condicion_medica' => 'Asma leve controlada'
            ]);

        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(
                'tenant-uuid-1',
                'admin-uuid-1',
                'GUARDAR_FICHA_MEDICA',
                'ficha_medica',
                'jugador-uuid-3'
            );

        $resultado = $this->servicio->guardarFichaMedica('jugador-uuid-3', $dto, 'tenant-uuid-1', 'admin-uuid-1');

        $this->assertSame('A+', $resultado['grupo_sanguineo']);
    }

    public function testEliminarJugadorRealizaBorradoLogico(): void
    {
        $this->jugadorRepo->method('buscarPorIdYAcademia')
            ->with('jugador-uuid-4', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'jugador-uuid-4',
                'nombre' => 'Luis',
                'apellido' => 'Márquez',
                'cedula' => null
            ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->jugadorRepo->expects($this->once())
            ->method('eliminarLogico')
            ->with('jugador-uuid-4', 'tenant-uuid-1')
            ->willReturn(true);

        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(
                'tenant-uuid-1',
                'admin-uuid-1',
                'ELIMINAR_JUGADOR',
                'jugador',
                'jugador-uuid-4'
            );

        $this->servicio->eliminar('jugador-uuid-4', 'tenant-uuid-1', 'admin-uuid-1');
    }
}

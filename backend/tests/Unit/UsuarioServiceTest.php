<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\CambiarEstadoUsuarioDTO;
use App\DTOs\CrearUsuarioDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\SesionTokenRepository;
use App\Repositories\UsuarioRepository;
use App\Services\UsuarioService;
use PDO;
use PHPUnit\Framework\TestCase;

final class UsuarioServiceTest extends TestCase
{
    private UsuarioRepository $usuarioRepo;
    private SesionTokenRepository $sesionRepo;
    private AuditoriaRepository $auditoriaRepo;
    private Database $db;
    private PDO $pdo;
    private UsuarioService $servicio;

    protected function setUp(): void
    {
        $this->usuarioRepo = $this->createMock(UsuarioRepository::class);
        $this->sesionRepo = $this->createMock(SesionTokenRepository::class);
        $this->auditoriaRepo = $this->createMock(AuditoriaRepository::class);
        $this->db = $this->createMock(Database::class);
        $this->pdo = $this->createMock(PDO::class);

        $this->db->method('obtenerPdo')->willReturn($this->pdo);

        $this->servicio = new UsuarioService(
            $this->usuarioRepo,
            $this->sesionRepo,
            $this->auditoriaRepo,
            $this->db
        );
    }

    public function testCrearLanzaConflictoSiNombreUsuarioYaExisteEnAcademia(): void
    {
        $dto = new CrearUsuarioDTO(
            nombre: 'Juan',
            apellido: 'Perez',
            tipoCedula: 'V',
            cedula: '11222333',
            nombreUsuario: 'juan.perez',
            clave: 'Password123',
            rol: 'entrenador',
            correo: null,
            telefono: null
        );

        $this->usuarioRepo->method('existeNombreUsuarioEnAcademia')
            ->with('juan.perez', 'tenant-uuid-1')
            ->willReturn(true);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        try {
            $this->servicio->crear($dto, 'tenant-uuid-1', 'admin-uuid-1');
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::CONFLICTO_REGISTRO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testCrearLanzaConflictoSiCedulaYaExisteEnAcademia(): void
    {
        $dto = new CrearUsuarioDTO(
            nombre: 'Juan',
            apellido: 'Perez',
            tipoCedula: 'V',
            cedula: '11222333',
            nombreUsuario: 'juan.perez',
            clave: 'Password123',
            rol: 'entrenador',
            correo: null,
            telefono: null
        );

        $this->usuarioRepo->method('existeNombreUsuarioEnAcademia')->willReturn(false);
        $this->usuarioRepo->method('existeCedulaEnAcademia')
            ->with('V', '11222333', 'tenant-uuid-1')
            ->willReturn(true);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        $this->servicio->crear($dto, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testCambiarEstadoImpideAutoDesactivacion(): void
    {
        $dto = new CambiarEstadoUsuarioDTO('inactivo');

        $this->usuarioRepo->method('buscarPorIdYAcademia')
            ->with('admin-uuid-1', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'admin-uuid-1',
                'estado' => 'activo',
                'rol_codigo' => 'administrador'
            ]);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(403);

        try {
            $this->servicio->cambiarEstado('admin-uuid-1', $dto, 'tenant-uuid-1', 'admin-uuid-1');
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::ACCESO_DENEGADO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testCambiarEstadoImpideDesactivarAlUnicoAdministradorActivo(): void
    {
        $dto = new CambiarEstadoUsuarioDTO('inactivo');

        $this->usuarioRepo->method('buscarPorIdYAcademia')
            ->with('admin-uuid-2', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'admin-uuid-2',
                'estado' => 'activo',
                'rol_codigo' => 'administrador'
            ]);

        $this->usuarioRepo->method('contarAdministradoresActivos')
            ->with('tenant-uuid-1')
            ->willReturn(1);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        $this->servicio->cambiarEstado('admin-uuid-2', $dto, 'tenant-uuid-1', 'ejecutor-uuid');
    }

    public function testCrearUsuarioExitoso(): void
    {
        $dto = new CrearUsuarioDTO(
            nombre: 'Carlos',
            apellido: 'Mendoza',
            tipoCedula: 'V',
            cedula: '19888777',
            nombreUsuario: 'carlos.mendoza',
            clave: 'SecretPass123*',
            rol: 'entrenador',
            correo: 'carlos@obelisco.com',
            telefono: null
        );

        $this->usuarioRepo->method('existeNombreUsuarioEnAcademia')->willReturn(false);
        $this->usuarioRepo->method('existeCedulaEnAcademia')->willReturn(false);
        $this->usuarioRepo->method('obtenerIdRolPorCodigo')->with('entrenador')->willReturn(3);

        $this->usuarioRepo->method('crear')->willReturn([
            'id' => 'nuevo-user-uuid',
            'id_academia' => 'tenant-uuid-1',
            'id_rol' => 3,
            'nombre' => 'Carlos',
            'apellido' => 'Mendoza',
            'tipo_cedula' => 'V',
            'cedula' => '19888777',
            'nombre_usuario' => 'carlos.mendoza',
            'correo' => 'carlos@obelisco.com',
            'telefono' => null,
            'estado' => 'activo'
        ]);

        $this->auditoriaRepo->expects($this->once())->method('registrar');

        $resultado = $this->servicio->crear($dto, 'tenant-uuid-1', 'admin-uuid-1');

        $this->assertSame('nuevo-user-uuid', $resultado['id']);
        $this->assertSame('entrenador', $resultado['rol_codigo']);
    }

    public function testCambiarEstadoExitosoRevocaSesiones(): void
    {
        $dto = new CambiarEstadoUsuarioDTO('inactivo');

        $this->usuarioRepo->method('buscarPorIdYAcademia')
            ->with('entrenador-uuid', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'entrenador-uuid',
                'estado' => 'activo',
                'rol_codigo' => 'entrenador'
            ]);

        $this->usuarioRepo->method('actualizarEstado')
            ->with('entrenador-uuid', 'tenant-uuid-1', 'inactivo')
            ->willReturn([
                'id' => 'entrenador-uuid',
                'estado' => 'inactivo',
                'rol_codigo' => 'entrenador'
            ]);

        $this->sesionRepo->expects($this->once())
            ->method('revocarTodosDelUsuario')
            ->with('entrenador-uuid');

        $this->auditoriaRepo->expects($this->once())->method('registrar');

        $resultado = $this->servicio->cambiarEstado('entrenador-uuid', $dto, 'tenant-uuid-1', 'admin-uuid-1');

        $this->assertSame('inactivo', $resultado['estado']);
    }

    public function testVerificarDisponibilidadRetornaEstadosCorrectos(): void
    {
        $this->usuarioRepo->method('existeNombreUsuarioEnAcademia')
            ->with('carlos.mendoza', 'tenant-uuid-1', null)
            ->willReturn(false);

        $this->usuarioRepo->method('existeCedulaEnAcademia')
            ->with('V', '12345678', 'tenant-uuid-1', null)
            ->willReturn(true);

        $resultado = $this->servicio->verificarDisponibilidad(
            'tenant-uuid-1',
            'carlos.mendoza',
            'V',
            '12345678'
        );

        $this->assertTrue($resultado['nombre_usuario_disponible']);
        $this->assertFalse($resultado['cedula_disponible']);
    }
}

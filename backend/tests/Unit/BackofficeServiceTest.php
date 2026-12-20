<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarAcademiaDTO;
use App\DTOs\CambiarEstadoAcademiaDTO;
use App\DTOs\CambiarEstadoUsuarioDTO;
use App\DTOs\ConsultarAuditoriaDTO;
use App\DTOs\CrearAcademiaDTO;
use App\DTOs\CrearUsuarioDTO;
use App\DTOs\RestablecerClaveAdminDTO;
use App\Repositories\AcademiaRepository;
use App\Repositories\AuditoriaRepository;
use App\Repositories\SesionTokenRepository;
use App\Repositories\UsuarioRepository;
use App\Services\BackofficeService;
use PDO;
use PHPUnit\Framework\TestCase;

final class BackofficeServiceTest extends TestCase
{
    private const SUPERADMIN_ID = '00000000-0000-0000-0000-000000000001';
    private const ACADEMIA_ID = '11111111-1111-1111-1111-111111111111';
    private const ADMIN_ID = '22222222-2222-2222-2222-222222222222';

    private AcademiaRepository $academiaRepo;
    private UsuarioRepository $usuarioRepo;
    private SesionTokenRepository $sesionRepo;
    private AuditoriaRepository $auditoriaRepo;
    private Database $db;
    private PDO $pdo;
    private BackofficeService $servicio;

    protected function setUp(): void
    {
        $this->academiaRepo = $this->createMock(AcademiaRepository::class);
        $this->usuarioRepo = $this->createMock(UsuarioRepository::class);
        $this->sesionRepo = $this->createMock(SesionTokenRepository::class);
        $this->auditoriaRepo = $this->createMock(AuditoriaRepository::class);
        $this->db = $this->createMock(Database::class);
        $this->pdo = $this->createMock(PDO::class);

        $this->db->method('obtenerPdo')->willReturn($this->pdo);

        $this->servicio = new BackofficeService(
            $this->academiaRepo,
            $this->usuarioRepo,
            $this->sesionRepo,
            $this->auditoriaRepo,
            $this->db
        );
    }

    public function testCrearAcademiaConAdminInicialEnTransaccionYAudita(): void
    {
        $dto = CrearAcademiaDTO::desdePeticion([
            'nombre' => 'Academia Lara FC',
            'documento_fiscal' => 'J-40123456-7',
            'telefono' => '04141234567',
            'correo' => 'contacto@larafc.com',
            'zona_horaria' => 'America/Caracas',
            'admin_inicial' => [
                'nombre' => 'Carlos',
                'apellido' => 'Mendoza',
                'tipo_cedula' => 'V',
                'cedula' => '21456789',
                'nombre_usuario' => 'lara_admin',
                'clave' => 'Admin2026*',
                'correo' => 'carlos@larafc.com',
                'telefono' => '04127654321'
            ]
        ]);

        $this->academiaRepo->method('existeNombre')->willReturn(false);
        $this->academiaRepo->method('existeDocumentoFiscal')->willReturn(false);
        $this->usuarioRepo->method('existeNombreUsuarioGlobal')->willReturn(false);
        $this->usuarioRepo->method('obtenerIdRolPorCodigo')->with('administrador')->willReturn(2);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->academiaRepo->expects($this->once())->method('crear')->willReturn([
            'id' => self::ACADEMIA_ID,
            'nombre' => 'Academia Lara FC',
            'documento_fiscal' => 'J-40123456-7',
            'estado' => 'activo',
            'zona_horaria' => 'America/Caracas'
        ]);

        $this->usuarioRepo->expects($this->once())->method('crear')->willReturn([
            'id' => self::ADMIN_ID,
            'id_academia' => self::ACADEMIA_ID,
            'nombre' => 'Carlos',
            'apellido' => 'Mendoza',
            'nombre_usuario' => 'lara_admin',
            'estado' => 'activo'
        ]);

        $this->auditoriaRepo->expects($this->exactly(2))->method('registrar');

        $resultado = $this->servicio->crearAcademia($dto, self::SUPERADMIN_ID);

        $this->assertSame(self::ACADEMIA_ID, $resultado['id']);
        $this->assertNotNull($resultado['administrador_inicial']);
        $this->assertSame('administrador', $resultado['administrador_inicial']['rol_codigo']);
    }

    public function testCrearAcademiaRechazaNombreDuplicado(): void
    {
        $dto = CrearAcademiaDTO::desdePeticion([
            'nombre' => 'Obelisco FC'
        ]);

        $this->academiaRepo->method('existeNombre')->willReturn(true);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        try {
            $this->servicio->crearAcademia($dto, self::SUPERADMIN_ID);
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::CONFLICTO_REGISTRO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testCrearAcademiaRechazaTelefonoIgualAlDelAdminInicial(): void
    {
        $dto = CrearAcademiaDTO::desdePeticion([
            'nombre' => 'Academia Duplicada FC',
            'telefono' => '04221234567',
            'admin_inicial' => [
                'nombre' => 'Carlos',
                'apellido' => 'Mendoza',
                'tipo_cedula' => 'V',
                'cedula' => '21456789',
                'nombre_usuario' => 'duplicada_admin',
                'clave' => 'Admin2026*',
                'telefono' => '+584221234567'
            ]
        ]);

        $this->academiaRepo->method('existeNombre')->willReturn(false);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        try {
            $this->servicio->crearAcademia($dto, self::SUPERADMIN_ID);
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::CONFLICTO_REGISTRO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testSuspenderAcademiaRevocaSesionesDeSusUsuariosYAudita(): void
    {
        $dto = CambiarEstadoAcademiaDTO::desdePeticion([
            'estado' => 'suspendido',
            'motivo' => 'Suscripción vencida'
        ]);

        $this->academiaRepo->method('buscarPorId')->with(self::ACADEMIA_ID)->willReturn([
            'id' => self::ACADEMIA_ID,
            'nombre' => 'Obelisco FC',
            'estado' => 'activo'
        ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->academiaRepo->expects($this->once())
            ->method('actualizarEstado')
            ->with(self::ACADEMIA_ID, 'suspendido')
            ->willReturn([
                'id' => self::ACADEMIA_ID,
                'nombre' => 'Obelisco FC',
                'estado' => 'suspendido'
            ]);

        $this->sesionRepo->expects($this->once())
            ->method('revocarTodosDeAcademia')
            ->with(self::ACADEMIA_ID)
            ->willReturn(4);

        $this->auditoriaRepo->expects($this->once())->method('registrar');

        $resultado = $this->servicio->cambiarEstadoAcademia(self::ACADEMIA_ID, $dto, self::SUPERADMIN_ID);

        $this->assertSame('suspendido', $resultado['estado']);
        $this->assertSame(4, $resultado['sesiones_revocadas']);
    }

    public function testCrearAdministradorValidaUnicidadGlobalDeUsuario(): void
    {
        $dto = CrearUsuarioDTO::desdePeticion([
            'nombre' => 'Luis',
            'apellido' => 'Rojas',
            'tipo_cedula' => 'V',
            'cedula' => '22334455',
            'nombre_usuario' => 'obelisco_admin',
            'clave' => 'Admin2026*',
            'rol' => 'administrador'
        ]);

        $this->academiaRepo->method('buscarPorId')->willReturn([
            'id' => self::ACADEMIA_ID,
            'nombre' => 'Academia Lara FC',
            'estado' => 'activo'
        ]);
        $this->usuarioRepo->method('existeNombreUsuarioGlobal')->willReturn(true);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        $this->servicio->crearAdministrador(self::ACADEMIA_ID, $dto, self::SUPERADMIN_ID);
    }

    public function testRestablecerClaveAdministradorActualizaHashRevocaSesionesYAudita(): void
    {
        $dto = RestablecerClaveAdminDTO::desdePeticion([
            'clave_nueva' => 'NuevaClave2026*',
            'cerrar_sesiones' => true,
            'motivo' => 'Olvido de clave reportado por directiva'
        ]);

        $this->academiaRepo->method('buscarPorId')->willReturn([
            'id' => self::ACADEMIA_ID,
            'nombre' => 'Obelisco FC',
            'estado' => 'activo'
        ]);
        $this->usuarioRepo->method('buscarAdministradorPorIdYAcademia')
            ->with(self::ADMIN_ID, self::ACADEMIA_ID)
            ->willReturn([
                'id' => self::ADMIN_ID,
                'id_academia' => self::ACADEMIA_ID,
                'nombre_usuario' => 'obelisco_admin',
                'estado' => 'activo'
            ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->usuarioRepo->expects($this->once())
            ->method('actualizarClaveHash')
            ->with(self::ADMIN_ID, $this->callback(fn(string $hash): bool => password_verify('NuevaClave2026*', $hash)))
            ->willReturn(true);

        $this->sesionRepo->expects($this->once())
            ->method('revocarTodosDelUsuario')
            ->with(self::ADMIN_ID)
            ->willReturn(2);

        $this->auditoriaRepo->expects($this->once())->method('registrar');

        $res = $this->servicio->restablecerClaveAdministrador(
            self::ACADEMIA_ID,
            self::ADMIN_ID,
            $dto,
            self::SUPERADMIN_ID
        );

        $this->assertSame(2, $res['sesiones_revocadas']);
        $this->assertSame('obelisco_admin', $res['nombre_usuario']);
    }

    public function testActualizarAcademiaRechazaZonaHorariaInvalida(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        ActualizarAcademiaDTO::desdePeticion([
            'nombre' => 'Obelisco FC',
            'zona_horaria' => 'Planeta/Marte'
        ]);
    }

    public function testNormalizaRifValidosYRechazaInvalidos(): void
    {
        $this->assertSame('J-12345678-9', CrearAcademiaDTO::normalizarDocumentoFiscal('j-123456789'));
        $this->assertSame('V-12345678-9', CrearAcademiaDTO::normalizarDocumentoFiscal('V-12345678-9'));
        $this->assertSame('V-12345678', CrearAcademiaDTO::normalizarDocumentoFiscal('v-12345678'));
        $this->assertNull(CrearAcademiaDTO::normalizarDocumentoFiscal(''));

        $invalidos = ['J-1234A567', 'J-1234567890', 'P-12345678', 'J-1234'];
        foreach ($invalidos as $invalido) {
            try {
                CrearAcademiaDTO::normalizarDocumentoFiscal($invalido);
                $this->fail("Se esperaba ExcepcionApi para RIF inválido: {$invalido}");
            } catch (ExcepcionApi $e) {
                $this->assertSame(422, $e->obtenerCodigoHttp());
                $this->assertSame(ErrorCodes::DATOS_INVALIDOS, $e->obtenerCodigoError());
            }
        }
    }

    public function testRestablecerClaveRechazaClaveDebil(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        RestablecerClaveAdminDTO::desdePeticion([
            'clave_nueva' => '12345678'
        ]);
    }

    public function testCambiarEstadoAdministradorInactivoRevocaSusSesiones(): void
    {
        $dto = CambiarEstadoUsuarioDTO::desdePeticion(['estado' => 'inactivo']);

        $this->academiaRepo->method('buscarPorId')->willReturn([
            'id' => self::ACADEMIA_ID,
            'nombre' => 'Obelisco FC',
            'estado' => 'activo'
        ]);
        $this->usuarioRepo->method('buscarAdministradorPorIdYAcademia')->willReturn([
            'id' => self::ADMIN_ID,
            'id_academia' => self::ACADEMIA_ID,
            'nombre_usuario' => 'obelisco_admin',
            'estado' => 'activo'
        ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->usuarioRepo->expects($this->once())
            ->method('actualizarEstado')
            ->with(self::ADMIN_ID, self::ACADEMIA_ID, 'inactivo')
            ->willReturn([
                'id' => self::ADMIN_ID,
                'estado' => 'inactivo'
            ]);

        $this->sesionRepo->expects($this->once())
            ->method('revocarTodosDelUsuario')
            ->with(self::ADMIN_ID)
            ->willReturn(1);

        $this->auditoriaRepo->expects($this->once())->method('registrar');

        $res = $this->servicio->cambiarEstadoAdministrador(
            self::ACADEMIA_ID,
            self::ADMIN_ID,
            $dto,
            self::SUPERADMIN_ID
        );

        $this->assertSame('inactivo', $res['estado']);
        $this->assertSame(1, $res['sesiones_revocadas']);
    }

    public function testListarAuditoriaGlobalDevuelveRegistrosCrossTenant(): void
    {
        $dto = ConsultarAuditoriaDTO::desdeQuery(['limite' => '20', 'offset' => '0']);

        $this->auditoriaRepo->expects($this->once())
            ->method('listarGlobal')
            ->with(self::ACADEMIA_ID, null, null, null, null, null, null, 20, 0)
            ->willReturn([
                [
                    'id' => '33333333-3333-3333-3333-333333333333',
                    'accion' => 'CREAR_ACADEMIA',
                    'academia_nombre' => 'Obelisco FC'
                ]
            ]);

        $this->auditoriaRepo->expects($this->once())
            ->method('contarGlobal')
            ->willReturn(1);

        $res = $this->servicio->listarAuditoriaGlobal($dto, self::ACADEMIA_ID);

        $this->assertSame(1, $res['total']);
        $this->assertSame('CREAR_ACADEMIA', $res['registros'][0]['accion']);
    }
}

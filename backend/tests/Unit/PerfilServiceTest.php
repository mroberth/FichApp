<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarPerfilDTO;
use App\DTOs\CambiarClaveDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\RateLimitRepository;
use App\Repositories\SesionTokenRepository;
use App\Repositories\UsuarioRepository;
use App\Services\AuthService;
use App\Services\RateLimitService;
use PDO;
use PHPUnit\Framework\TestCase;

final class PerfilServiceTest extends TestCase
{
    private const TENANT_ID = '11111111-1111-1111-1111-111111111111';
    private const USUARIO_ID = '22222222-2222-2222-2222-222222222222';

    private UsuarioRepository $usuarioRepo;
    private SesionTokenRepository $sesionRepo;
    private RateLimitService $rateLimitService;
    private AuditoriaRepository $auditoriaRepo;
    private Database $db;
    private PDO $pdo;
    private AuthService $authService;

    protected function setUp(): void
    {
        $this->usuarioRepo = $this->createMock(UsuarioRepository::class);
        $this->sesionRepo = $this->createMock(SesionTokenRepository::class);
        $this->rateLimitService = new RateLimitService($this->createMock(RateLimitRepository::class));
        $this->auditoriaRepo = $this->createMock(AuditoriaRepository::class);
        $this->db = $this->createMock(Database::class);
        $this->pdo = $this->createMock(PDO::class);

        $this->db->method('obtenerPdo')->willReturn($this->pdo);

        $this->authService = new AuthService(
            $this->usuarioRepo,
            $this->sesionRepo,
            $this->rateLimitService,
            $this->db,
            $this->auditoriaRepo
        );
    }

    public function testActualizarPerfilPropioExitosamenteYAudita(): void
    {
        $dto = ActualizarPerfilDTO::desdePeticion([
            'nombre' => 'Roberth',
            'apellido' => 'Matos',
            'correo' => 'roberth@obeliscofc.com',
            'telefono' => '04141234567'
        ]);

        $this->usuarioRepo->method('buscarPorId')
            ->willReturnOnConsecutiveCalls(
                [
                    'id' => self::USUARIO_ID,
                    'id_academia' => self::TENANT_ID,
                    'id_rol' => 2,
                    'rol_codigo' => 'administrador',
                    'nombre' => 'Admin',
                    'apellido' => 'Viejo',
                    'tipo_cedula' => 'V',
                    'cedula' => '25123456',
                    'nombre_usuario' => 'obelisco_admin',
                    'correo' => 'viejo@obeliscofc.com',
                    'telefono' => '04121112233',
                    'academia_nombre' => 'Obelisco FC'
                ],
                [
                    'id' => self::USUARIO_ID,
                    'id_academia' => self::TENANT_ID,
                    'id_rol' => 2,
                    'rol_codigo' => 'administrador',
                    'nombre' => 'Roberth',
                    'apellido' => 'Matos',
                    'tipo_cedula' => 'V',
                    'cedula' => '25123456',
                    'nombre_usuario' => 'obelisco_admin',
                    'correo' => 'roberth@obeliscofc.com',
                    'telefono' => '04141234567',
                    'academia_nombre' => 'Obelisco FC'
                ]
            );

        $this->usuarioRepo->method('existeCorreoEnAcademia')->willReturn(false);
        $this->usuarioRepo->method('existeTelefonoEnAcademia')->willReturn(false);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->usuarioRepo->expects($this->once())->method('actualizarPerfilPropio');
        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(self::TENANT_ID, self::USUARIO_ID, 'ACTUALIZAR_PERFIL_PROPIO', 'usuario', self::USUARIO_ID);

        $res = $this->authService->actualizarPerfilPropio(self::USUARIO_ID, $dto);

        $this->assertSame('Roberth', $res['nombre']);
        $this->assertSame('04141234567', $res['telefono']);
    }

    public function testActualizarPerfilRechazaCorreoDuplicadoEnAcademia(): void
    {
        $dto = ActualizarPerfilDTO::desdePeticion([
            'nombre' => 'Roberth',
            'apellido' => 'Matos',
            'correo' => 'duplicado@obeliscofc.com',
            'telefono' => '04141234567'
        ]);

        $this->usuarioRepo->method('buscarPorId')->willReturn([
            'id' => self::USUARIO_ID,
            'id_academia' => self::TENANT_ID
        ]);
        $this->usuarioRepo->method('existeCorreoEnAcademia')->willReturn(true);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        try {
            $this->authService->actualizarPerfilPropio(self::USUARIO_ID, $dto);
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::CONFLICTO_REGISTRO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testCambiarClaveVerificaClaveActualYRevocaOtrasSesiones(): void
    {
        $hashActual = password_hash('Admin2026*', PASSWORD_BCRYPT);
        $dto = CambiarClaveDTO::desdePeticion([
            'clave_actual' => 'Admin2026*',
            'clave_nueva' => 'NuevaClave2026#',
            'cerrar_otras_sesiones' => true
        ]);

        $this->usuarioRepo->method('buscarConClavePorId')->willReturn([
            'id' => self::USUARIO_ID,
            'id_academia' => self::TENANT_ID,
            'clave_hash' => $hashActual
        ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->usuarioRepo->expects($this->once())->method('actualizarClaveHash');
        $this->sesionRepo->expects($this->once())
            ->method('revocarOtrasDelUsuario')
            ->willReturn(2);

        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(self::TENANT_ID, self::USUARIO_ID, 'CAMBIAR_CLAVE_PROPIA', 'usuario', self::USUARIO_ID);

        $res = $this->authService->cambiarClavePropia(self::USUARIO_ID, $dto, 'token-actual-plano');

        $this->assertSame(2, $res['sesiones_cerradas']);
    }

    public function testCambiarClaveRechazaClaveActualIncorrecta(): void
    {
        $hashActual = password_hash('Admin2026*', PASSWORD_BCRYPT);
        $dto = CambiarClaveDTO::desdePeticion([
            'clave_actual' => 'ClaveEquivocada1*',
            'clave_nueva' => 'NuevaClave2026#'
        ]);

        $this->usuarioRepo->method('buscarConClavePorId')->willReturn([
            'id' => self::USUARIO_ID,
            'id_academia' => self::TENANT_ID,
            'clave_hash' => $hashActual
        ]);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(401);

        $this->authService->cambiarClavePropia(self::USUARIO_ID, $dto, 'token-actual');
    }
}

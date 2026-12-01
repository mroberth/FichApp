<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\Env;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\LoginDTO;
use App\Repositories\SesionTokenRepository;
use App\Repositories\UsuarioRepository;

final class AuthService
{
    public function __construct(
        private UsuarioRepository $usuarioRepo,
        private SesionTokenRepository $sesionRepo,
        private RateLimitService $rateLimitService,
        private Database $db
    ) {}

    public function autenticar(LoginDTO $dto, ?string $ip = null, ?string $userAgent = null): array
    {
        $claveLockout = 'login:user:' . $dto->nombreUsuario;

        if ($this->rateLimitService->estaBloqueado($claveLockout)) {
            throw new ExcepcionApi(
                'Tu cuenta ha sido bloqueada temporalmente por exceso de intentos fallidos. Intenta más tarde.',
                ErrorCodes::CUENTA_BLOQUEADA_TEMPORALMENTE,
                429
            );
        }

        $usuario = $this->usuarioRepo->buscarPorNombreUsuario($dto->nombreUsuario);

        if (!$usuario || !password_verify($dto->clave, $usuario['clave_hash'])) {
            $this->rateLimitService->registrarFallo($claveLockout, maxIntentos: 5, minutosBloqueo: 15);

            throw new ExcepcionApi(
                'Credenciales de acceso incorrectas.',
                ErrorCodes::CREDENCIALES_INVALIDAS,
                401
            );
        }

        if ($usuario['estado'] !== 'activo') {
            throw new ExcepcionApi(
                'El usuario no tiene acceso activo al sistema.',
                ErrorCodes::USUARIO_INACTIVO,
                403
            );
        }

        if ($usuario['id_academia'] !== null && $usuario['academia_estado'] !== 'activo') {
            throw new ExcepcionApi(
                'La academia asociada a esta cuenta se encuentra suspendida o inactiva.',
                ErrorCodes::TENANT_INVALIDO,
                403
            );
        }

        // Limpiar contador de lockout tras login exitoso
        $this->rateLimitService->limpiar($claveLockout);

        // Generar token criptográfico Bearer
        $tokenPlano = bin2hex(random_bytes(32));
        $tokenHash = hash('sha256', $tokenPlano);

        $diasExpiracion = (int) Env::obtener('SESION_DURACION_DIAS', 30);
        $expiraEn = date('Y-m-d H:i:s', strtotime("+{$diasExpiracion} days"));

        $this->sesionRepo->crear([
            'id_usuario' => $usuario['id'],
            'token_hash' => $tokenHash,
            'ip_origen' => $ip,
            'user_agent' => $userAgent,
            'expira_en' => $expiraEn
        ]);

        return [
            'token' => $tokenPlano,
            'tipo_token' => 'Bearer',
            'expira_en' => $expiraEn,
            'usuario' => [
                'id' => $usuario['id'],
                'nombre' => $usuario['nombre'],
                'apellido' => $usuario['apellido'],
                'nombre_usuario' => $usuario['nombre_usuario'],
                'correo' => $usuario['correo'],
                'telefono' => $usuario['telefono'],
                'rol' => $usuario['rol_codigo'],
                'id_academia' => $usuario['id_academia'],
                'academia_nombre' => $usuario['academia_nombre']
            ]
        ];
    }

    public function cerrarSesion(string $tokenPlano): void
    {
        $token = trim($tokenPlano);
        if ($token === '') {
            return;
        }

        $tokenHash = hash('sha256', $token);
        $this->sesionRepo->revocarPorHash($tokenHash);
    }

    public function cerrarTodasLasSesiones(string $idUsuario): void
    {
        $this->sesionRepo->revocarTodosDelUsuario($idUsuario);
    }
}

<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\Env;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarPerfilDTO;
use App\DTOs\CambiarClaveDTO;
use App\DTOs\LoginDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\SesionTokenRepository;
use App\Repositories\UsuarioRepository;

final class AuthService
{
    public function __construct(
        private UsuarioRepository $usuarioRepo,
        private SesionTokenRepository $sesionRepo,
        private RateLimitService $rateLimitService,
        private Database $db,
        private ?AuditoriaRepository $auditoriaRepo = null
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
                'tipo_cedula' => $usuario['tipo_cedula'],
                'cedula' => $usuario['cedula'],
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

    public function listarSesionesActivas(string $idUsuario, string $tokenActualPlano): array
    {
        $tokenHashActual = trim($tokenActualPlano) !== ''
            ? hash('sha256', trim($tokenActualPlano))
            : '';

        $sesiones = $this->sesionRepo->listarActivasPorUsuario($idUsuario, $tokenHashActual);
        $limpias = array_map(static function (array $sesion): array {
            unset($sesion['token_hash']);
            $sesion['es_actual'] = (bool)($sesion['es_actual'] ?? false);
            return $sesion;
        }, $sesiones);

        return [
            'total' => count($limpias),
            'sesiones' => $limpias,
        ];
    }

    public function revocarSesionPuntual(
        string $idUsuario,
        string $idSesion,
        string $tokenActualPlano,
        ?string $idAcademia = null
    ): array {
        $idLimpio = trim($idSesion);
        if (
            $idLimpio === ''
            || !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $idLimpio)
        ) {
            throw new ExcepcionApi(
                'El identificador de la sesión no tiene formato UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $tokenHashActual = trim($tokenActualPlano) !== ''
            ? hash('sha256', trim($tokenActualPlano))
            : '';

        $sesion = $this->sesionRepo->buscarActivaPorIdYUsuario($idLimpio, $idUsuario, $tokenHashActual);
        if (!$sesion) {
            throw new ExcepcionApi(
                'La sesión solicitada no existe o ya fue cerrada.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $revocada = $this->sesionRepo->revocarPorIdYUsuario($idLimpio, $idUsuario);
        if (!$revocada) {
            throw new ExcepcionApi(
                'La sesión solicitada no existe o ya fue cerrada.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $esActual = (bool)($sesion['es_actual'] ?? false);

        if ($this->auditoriaRepo !== null && $idAcademia !== null) {
            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'REVOCAR_SESION',
                'sesion_token',
                $idLimpio,
                [
                    'ip_origen' => $sesion['ip_origen'] ?? null,
                    'es_actual' => $esActual,
                ]
            );
        }

        return [
            'mensaje' => 'Sesión cerrada correctamente.',
            'id' => $idLimpio,
            'es_actual' => $esActual,
        ];
    }

    public function actualizarPerfilPropio(string $idUsuario, ActualizarPerfilDTO $dto): array
    {
        $actual = $this->usuarioRepo->buscarPorId($idUsuario);
        if (!$actual) {
            throw new ExcepcionApi(
                'El usuario autenticado no fue encontrado.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $idAcademia = $actual['id_academia'];

        if ($idAcademia !== null) {
            if ($dto->correo !== null && $this->usuarioRepo->existeCorreoEnAcademia($dto->correo, $idAcademia, $idUsuario)) {
                throw new ExcepcionApi(
                    'Este correo electrónico ya pertenece a otro usuario de la academia.',
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }

            if ($dto->telefono !== null && $this->usuarioRepo->existeTelefonoEnAcademia($dto->telefono, $idAcademia, $idUsuario)) {
                throw new ExcepcionApi(
                    'Este número de teléfono ya pertenece a otro usuario de la academia.',
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $this->usuarioRepo->actualizarPerfilPropio($idUsuario, [
                'nombre' => $dto->nombre,
                'apellido' => $dto->apellido,
                'correo' => $dto->correo,
                'telefono' => $dto->telefono
            ]);

            if ($this->auditoriaRepo !== null && $idAcademia !== null) {
                $this->auditoriaRepo->registrar(
                    $idAcademia,
                    $idUsuario,
                    'ACTUALIZAR_PERFIL_PROPIO',
                    'usuario',
                    $idUsuario,
                    [
                        'nombre' => $dto->nombre . ' ' . $dto->apellido,
                        'correo' => $dto->correo,
                        'telefono' => $dto->telefono
                    ]
                );
            }

            $pdo->commit();

            $actualizado = $this->usuarioRepo->buscarPorId($idUsuario) ?? $actual;

            return [
                'id' => $actualizado['id'],
                'id_academia' => $actualizado['id_academia'],
                'id_rol' => $actualizado['id_rol'],
                'rol' => $actualizado['rol_codigo'],
                'nombre' => $actualizado['nombre'],
                'apellido' => $actualizado['apellido'],
                'tipo_cedula' => $actualizado['tipo_cedula'],
                'cedula' => $actualizado['cedula'],
                'nombre_usuario' => $actualizado['nombre_usuario'],
                'correo' => $actualizado['correo'],
                'telefono' => $actualizado['telefono'],
                'academia_nombre' => $actualizado['academia_nombre']
            ];
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function cambiarClavePropia(
        string $idUsuario,
        CambiarClaveDTO $dto,
        string $tokenActualPlano
    ): array {
        $usuario = $this->usuarioRepo->buscarConClavePorId($idUsuario);
        if (!$usuario) {
            throw new ExcepcionApi(
                'El usuario autenticado no fue encontrado.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if (!password_verify($dto->claveActual, (string)$usuario['clave_hash'])) {
            throw new ExcepcionApi(
                'La contraseña actual es incorrecta.',
                ErrorCodes::CREDENCIALES_INVALIDAS,
                401
            );
        }

        $nuevoHash = password_hash($dto->claveNueva, PASSWORD_BCRYPT, ['cost' => 12]);
        $sesionesRevocadas = 0;

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $this->usuarioRepo->actualizarClaveHash($idUsuario, $nuevoHash);

            if ($dto->cerrarOtrasSesiones && trim($tokenActualPlano) !== '') {
                $tokenHashActual = hash('sha256', trim($tokenActualPlano));
                $sesionesRevocadas = $this->sesionRepo->revocarOtrasDelUsuario($idUsuario, $tokenHashActual);
            }

            if ($this->auditoriaRepo !== null && $usuario['id_academia'] !== null) {
                $this->auditoriaRepo->registrar(
                    $usuario['id_academia'],
                    $idUsuario,
                    'CAMBIAR_CLAVE_PROPIA',
                    'usuario',
                    $idUsuario,
                    [
                        'sesiones_cerradas' => $sesionesRevocadas
                    ]
                );
            }

            $pdo->commit();

            return [
                'mensaje' => 'Contraseña actualizada correctamente.',
                'sesiones_cerradas' => $sesionesRevocadas
            ];
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}

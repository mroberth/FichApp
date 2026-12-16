<?php

declare(strict_types=1);

namespace App\Middlewares;

use App\Core\Auth;
use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Repositories\SesionTokenRepository;

final class AuthMiddleware
{
    private SesionTokenRepository $sesionRepo;

    public function __construct()
    {
        $pdo = Database::obtenerInstancia()->obtenerPdo();
        $this->sesionRepo = new SesionTokenRepository($pdo);
    }

    public function manejar(array &$peticion): void
    {
        $token = trim((string)($peticion['token_bearer'] ?? ''));

        if ($token === '') {
            throw new ExcepcionApi(
                'Token de autenticación no suministrado.',
                ErrorCodes::TOKEN_NO_SUMINISTRADO,
                401
            );
        }

        $tokenHash = hash('sha256', $token);
        $sesion = $this->sesionRepo->buscarActivoPorHash($tokenHash);

        if (!$sesion) {
            throw new ExcepcionApi(
                'Sesión inválida, revocada o expirada.',
                ErrorCodes::TOKEN_INVALIDO_O_EXPIRADO,
                401
            );
        }

        if ($sesion['usuario_estado'] !== 'activo') {
            throw new ExcepcionApi(
                'El usuario no tiene acceso activo al sistema.',
                ErrorCodes::USUARIO_INACTIVO,
                403
            );
        }

        // Si pertenece a una academia, verificar que el tenant esté activo
        if ($sesion['id_academia'] !== null && $sesion['academia_estado'] !== 'activo') {
            throw new ExcepcionApi(
                'La academia asociada a esta cuenta se encuentra inactiva o suspendida.',
                ErrorCodes::TENANT_INVALIDO,
                403
            );
        }

        // Actualizar último uso de sesión
        $this->sesionRepo->actualizarUltimoUso($sesion['id']);

        $usuario = [
            'id' => $sesion['usuario_id'],
            'id_academia' => $sesion['id_academia'],
            'id_rol' => $sesion['id_rol'],
            'rol' => $sesion['rol_codigo'],
            'nombre' => $sesion['nombre'],
            'apellido' => $sesion['apellido'],
            'tipo_cedula' => $sesion['tipo_cedula'],
            'cedula' => $sesion['cedula'],
            'nombre_usuario' => $sesion['nombre_usuario'],
            'correo' => $sesion['correo'],
            'telefono' => $sesion['telefono'],
            'academia_nombre' => $sesion['academia_nombre']
        ];

        Auth::establecerUsuario($usuario);
        ContextoTenant::establecer($sesion['id_academia']);

        $peticion['usuario'] = $usuario;
    }
}

<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarUsuarioDTO;
use App\DTOs\CambiarEstadoUsuarioDTO;
use App\DTOs\CrearUsuarioDTO;
use App\DTOs\RestablecerClaveAdminDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\SesionTokenRepository;
use App\Repositories\UsuarioRepository;

final class UsuarioService
{
    public function __construct(
        private UsuarioRepository $usuarioRepo,
        private SesionTokenRepository $sesionRepo,
        private AuditoriaRepository $auditoriaRepo,
        private Database $db
    ) {}

    public function listar(string $idAcademia, ?string $rol = null, ?string $estado = null): array
    {
        return $this->usuarioRepo->listarPorAcademia($idAcademia, $rol, $estado);
    }

    public function verificarDisponibilidad(
        string $idAcademia,
        ?string $nombreUsuario = null,
        ?string $tipoCedula = null,
        ?string $cedula = null,
        ?string $correo = null,
        ?string $telefono = null,
        ?string $excluirId = null
    ): array {
        $resultado = [];

        if ($nombreUsuario !== null && trim($nombreUsuario) !== '') {
            $limpioUsuario = strtolower(trim($nombreUsuario));
            $resultado['nombre_usuario_disponible'] = !$this->usuarioRepo->existeNombreUsuarioEnAcademia(
                $limpioUsuario,
                $idAcademia,
                $excluirId
            );
        }

        if ($cedula !== null && trim($cedula) !== '') {
            $tipo = strtoupper(trim($tipoCedula ?? 'V'));
            $limpiaCedula = trim($cedula);
            $resultado['cedula_disponible'] = !$this->usuarioRepo->existeCedulaEnAcademia(
                $tipo,
                $limpiaCedula,
                $idAcademia,
                $excluirId
            );
        }

        if ($correo !== null && trim($correo) !== '') {
            $limpioCorreo = strtolower(trim($correo));
            $resultado['correo_disponible'] = !$this->usuarioRepo->existeCorreoEnAcademia(
                $limpioCorreo,
                $idAcademia,
                $excluirId
            );
        }

        if ($telefono !== null && trim($telefono) !== '') {
            $limpioTelefono = trim($telefono);
            $resultado['telefono_disponible'] = !$this->usuarioRepo->existeTelefonoEnAcademia(
                $limpioTelefono,
                $idAcademia,
                $excluirId
            );
        }

        return $resultado;
    }

    public function obtenerPorId(string $id, string $idAcademia): array
    {
        $usuario = $this->usuarioRepo->buscarPorIdYAcademia($id, $idAcademia);

        if (!$usuario) {
            throw new ExcepcionApi(
                'El usuario solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        return $usuario;
    }

    public function crear(CrearUsuarioDTO $dto, string $idAcademia, string $idUsuarioEjecutor): array
    {
        if ($this->usuarioRepo->existeNombreUsuarioEnAcademia($dto->nombreUsuario, $idAcademia)) {
            throw new ExcepcionApi(
                'El nombre de usuario ya se encuentra registrado en esta academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($this->usuarioRepo->existeCedulaEnAcademia($dto->tipoCedula, $dto->cedula, $idAcademia)) {
            throw new ExcepcionApi(
                'El documento de identidad ya se encuentra registrado en esta academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($dto->correo !== null && $this->usuarioRepo->existeCorreoEnAcademia($dto->correo, $idAcademia)) {
            throw new ExcepcionApi(
                'El correo electrónico ya se encuentra registrado en esta academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($dto->telefono !== null && $this->usuarioRepo->existeTelefonoEnAcademia($dto->telefono, $idAcademia)) {
            throw new ExcepcionApi(
                'El número de teléfono ya se encuentra registrado en esta academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $idRol = $this->usuarioRepo->obtenerIdRolPorCodigo($dto->rol);
        if ($idRol === null) {
            throw new ExcepcionApi(
                'El rol asignado no existe en el sistema.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $claveHash = password_hash($dto->clave, PASSWORD_BCRYPT);
        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $nuevoUsuario = $this->usuarioRepo->crear([
                'id_academia' => $idAcademia,
                'id_rol' => $idRol,
                'nombre' => $dto->nombre,
                'apellido' => $dto->apellido,
                'tipo_cedula' => $dto->tipoCedula,
                'cedula' => $dto->cedula,
                'nombre_usuario' => $dto->nombreUsuario,
                'correo' => $dto->correo,
                'telefono' => $dto->telefono,
                'clave_hash' => $claveHash,
                'estado' => 'activo'
            ]);

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idUsuarioEjecutor,
                accion: 'USUARIO_CREADO',
                tipoEntidad: 'usuario',
                idEntidad: $nuevoUsuario['id'],
                metadatos: [
                    'nombre_usuario' => $dto->nombreUsuario,
                    'rol' => $dto->rol,
                    'tipo_cedula' => $dto->tipoCedula,
                    'cedula' => $dto->cedula
                ]
            );

            $pdo->commit();

            $nuevoUsuario['rol_codigo'] = $dto->rol;
            return $nuevoUsuario;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function actualizar(string $id, ActualizarUsuarioDTO $dto, string $idAcademia, string $idUsuarioEjecutor): array
    {
        $existente = $this->usuarioRepo->buscarPorIdYAcademia($id, $idAcademia);
        if (!$existente) {
            throw new ExcepcionApi(
                'El usuario a modificar no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $idRol = $this->usuarioRepo->obtenerIdRolPorCodigo($dto->rol);
        if ($idRol === null) {
            throw new ExcepcionApi(
                'El rol asignado no existe en el sistema.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        // Si se cambia de administrador a otro rol, validar que no sea el único administrador activo
        if ($existente['rol_codigo'] === 'administrador' && $dto->rol !== 'administrador' && $existente['estado'] === 'activo') {
            if ($this->usuarioRepo->contarAdministradoresActivos($idAcademia) <= 1) {
                throw new ExcepcionApi(
                    'No es posible cambiar el rol del único administrador activo de la academia.',
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }
        }

        $nuevoTipoCedula = $dto->tipoCedula ?? $existente['tipo_cedula'];
        $nuevaCedula = $dto->cedula ?? $existente['cedula'];
        $nuevoNombreUsuario = $dto->nombreUsuario ?? $existente['nombre_usuario'];

        if ($this->usuarioRepo->existeNombreUsuarioEnAcademia($nuevoNombreUsuario, $idAcademia, $id)) {
            throw new ExcepcionApi(
                'El nombre de usuario ya está en uso en esta academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($this->usuarioRepo->existeCedulaEnAcademia($nuevoTipoCedula, $nuevaCedula, $idAcademia, $id)) {
            throw new ExcepcionApi(
                'Ya existe un usuario registrado con esta cédula en la academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($dto->correo !== null && $this->usuarioRepo->existeCorreoEnAcademia($dto->correo, $idAcademia, $id)) {
            throw new ExcepcionApi(
                'El correo electrónico ya se encuentra registrado en esta academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($dto->telefono !== null && $this->usuarioRepo->existeTelefonoEnAcademia($dto->telefono, $idAcademia, $id)) {
            throw new ExcepcionApi(
                'El número de teléfono ya se encuentra registrado en esta academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $actualizado = $this->usuarioRepo->actualizar($id, $idAcademia, [
                'nombre' => $dto->nombre,
                'apellido' => $dto->apellido,
                'tipo_cedula' => $nuevoTipoCedula,
                'cedula' => $nuevaCedula,
                'nombre_usuario' => $nuevoNombreUsuario,
                'correo' => $dto->correo,
                'telefono' => $dto->telefono,
                'id_rol' => $idRol
            ]);

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idUsuarioEjecutor,
                accion: 'USUARIO_ACTUALIZADO',
                tipoEntidad: 'usuario',
                idEntidad: $id,
                metadatos: [
                    'rol_anterior' => $existente['rol_codigo'],
                    'nuevo_rol' => $dto->rol,
                    'nombre_usuario_anterior' => $existente['nombre_usuario'],
                    'nuevo_nombre_usuario' => $nuevoNombreUsuario,
                    'documento_anterior' => $existente['tipo_cedula'] . '-' . $existente['cedula'],
                    'nuevo_documento' => $nuevoTipoCedula . '-' . $nuevaCedula
                ]
            );

            $pdo->commit();

            $actualizado['rol_codigo'] = $dto->rol;
            return $actualizado;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function cambiarEstado(string $id, CambiarEstadoUsuarioDTO $dto, string $idAcademia, string $idUsuarioEjecutor): array
    {
        $existente = $this->usuarioRepo->buscarPorIdYAcademia($id, $idAcademia);
        if (!$existente) {
            throw new ExcepcionApi(
                'El usuario solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($existente['estado'] === $dto->estado) {
            return $existente;
        }

        if ($dto->estado !== 'activo') {
            if ($id === $idUsuarioEjecutor) {
                throw new ExcepcionApi(
                    'No puedes desactivar o bloquear tu propia cuenta de usuario en sesión.',
                    ErrorCodes::ACCESO_DENEGADO,
                    403
                );
            }

            if ($existente['rol_codigo'] === 'administrador' && $existente['estado'] === 'activo') {
                if ($this->usuarioRepo->contarAdministradoresActivos($idAcademia) <= 1) {
                    throw new ExcepcionApi(
                        'No es posible desactivar al único administrador activo de la academia.',
                        ErrorCodes::CONFLICTO_REGISTRO,
                        409
                    );
                }
            }
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $actualizado = $this->usuarioRepo->actualizarEstado($id, $idAcademia, $dto->estado);

            // Si el nuevo estado es inactivo o bloqueado, revocar de inmediato todas sus sesiones activas
            if ($dto->estado !== 'activo') {
                $this->sesionRepo->revocarTodosDelUsuario($id);
            }

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idUsuarioEjecutor,
                accion: 'USUARIO_ESTADO_CAMBIADO',
                tipoEntidad: 'usuario',
                idEntidad: $id,
                metadatos: [
                    'estado_anterior' => $existente['estado'],
                    'nuevo_estado' => $dto->estado
                ]
            );

            $pdo->commit();

            $actualizado['rol_codigo'] = $existente['rol_codigo'];
            return $actualizado;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function restablecerClave(
        string $id,
        RestablecerClaveAdminDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $existente = $this->usuarioRepo->buscarPorIdYAcademia($id, $idAcademia);
        if (!$existente) {
            throw new ExcepcionApi(
                'El usuario solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($id === $idUsuarioEjecutor) {
            throw new ExcepcionApi(
                'Para cambiar tu propia contraseña utiliza la opción de Mi Perfil.',
                ErrorCodes::ACCESO_DENEGADO,
                403
            );
        }

        $nuevoHash = password_hash($dto->claveNueva, PASSWORD_BCRYPT, ['cost' => 12]);
        $sesionesRevocadas = 0;

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $this->usuarioRepo->actualizarClaveHash($id, $nuevoHash);

            if ($dto->cerrarSesiones) {
                $sesionesRevocadas = $this->sesionRepo->revocarTodosDelUsuario($id);
            }

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idUsuarioEjecutor,
                accion: 'RESTABLECER_CLAVE_USUARIO',
                tipoEntidad: 'usuario',
                idEntidad: $id,
                metadatos: [
                    'nombre_usuario' => $existente['nombre_usuario'],
                    'rol' => $existente['rol_codigo'],
                    'sesiones_revocadas' => $sesionesRevocadas,
                    'motivo' => $dto->motivo
                ]
            );

            $pdo->commit();

            return [
                'id_usuario' => $id,
                'nombre_usuario' => $existente['nombre_usuario'],
                'sesiones_revocadas' => $sesionesRevocadas,
                'mensaje' => 'Contraseña restablecida correctamente.'
            ];
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}

<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarAcademiaDTO;
use App\DTOs\ActualizarUsuarioDTO;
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

final class BackofficeService
{
    public function __construct(
        private AcademiaRepository $academiaRepo,
        private UsuarioRepository $usuarioRepo,
        private SesionTokenRepository $sesionRepo,
        private AuditoriaRepository $auditoriaRepo,
        private Database $db
    ) {}

    public function obtenerResumenGlobal(): array
    {
        return $this->academiaRepo->obtenerMetricasGlobales();
    }

    public function listarAcademias(?string $estado = null, ?string $termino = null): array
    {
        $estadoLimpio = $estado !== null && trim($estado) !== '' ? strtolower(trim($estado)) : null;
        if ($estadoLimpio !== null && !in_array($estadoLimpio, ['activo', 'suspendido', 'inactivo'], true)) {
            throw new ExcepcionApi(
                'El filtro de estado debe ser "activo", "suspendido" o "inactivo".',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return $this->academiaRepo->listarConResumen($estadoLimpio, $termino);
    }

    public function obtenerAcademia(string $id): array
    {
        $academia = $this->academiaRepo->buscarPorId($id);
        if (!$academia) {
            throw new ExcepcionApi(
                'La academia solicitada no existe.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $academia['administradores'] = $this->usuarioRepo->listarAdministradoresPorAcademia($id);
        return $academia;
    }

    public function verificarDisponibilidadAcademia(
        ?string $nombre = null,
        ?string $documentoFiscal = null,
        ?string $nombreUsuario = null,
        ?string $excluirId = null
    ): array {
        $resultado = [];

        if ($nombre !== null && trim($nombre) !== '') {
            $resultado['nombre_disponible'] = !$this->academiaRepo->existeNombre(trim($nombre), $excluirId);
        }

        if ($documentoFiscal !== null && trim($documentoFiscal) !== '') {
            $resultado['documento_fiscal_disponible'] = !$this->academiaRepo->existeDocumentoFiscal(
                strtoupper(trim($documentoFiscal)),
                $excluirId
            );
        }

        if ($nombreUsuario !== null && trim($nombreUsuario) !== '') {
            $resultado['nombre_usuario_disponible'] = !$this->usuarioRepo->existeNombreUsuarioGlobal(
                strtolower(trim($nombreUsuario))
            );
        }

        return $resultado;
    }

    public function crearAcademia(CrearAcademiaDTO $dto, string $idSuperadmin): array
    {
        if ($this->academiaRepo->existeNombre($dto->nombre)) {
            throw new ExcepcionApi(
                'Ya existe una academia registrada con ese nombre.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($dto->documentoFiscal !== null && $this->academiaRepo->existeDocumentoFiscal($dto->documentoFiscal)) {
            throw new ExcepcionApi(
                'El documento fiscal (RIF/NIT) ya está asociado a otra academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $idRolAdmin = null;
        if ($dto->adminInicial !== null) {
            if (
                $dto->telefono !== null
                && $dto->adminInicial->telefono !== null
                && $this->normalizarTelefonoComparacion($dto->telefono) === $this->normalizarTelefonoComparacion($dto->adminInicial->telefono)
            ) {
                throw new ExcepcionApi(
                    'El teléfono del administrador inicial no puede ser igual al teléfono de la academia.',
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }

            if ($this->usuarioRepo->existeNombreUsuarioGlobal($dto->adminInicial->nombreUsuario)) {
                throw new ExcepcionApi(
                    'El nombre de usuario del administrador inicial ya está en uso en la plataforma.',
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }

            $idRolAdmin = $this->usuarioRepo->obtenerIdRolPorCodigo('administrador');
            if ($idRolAdmin === null) {
                throw new ExcepcionApi(
                    'El rol administrador no está configurado en el sistema.',
                    ErrorCodes::ERROR_INTERNO_SERVIDOR,
                    500
                );
            }
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $academia = $this->academiaRepo->crear([
                'nombre' => $dto->nombre,
                'documento_fiscal' => $dto->documentoFiscal,
                'logo_url' => $dto->logoUrl,
                'telefono' => $dto->telefono,
                'correo' => $dto->correo,
                'estado' => 'activo',
                'zona_horaria' => $dto->zonaHoraria
            ]);

            $this->auditoriaRepo->registrar(
                idAcademia: $academia['id'],
                idUsuario: $idSuperadmin,
                accion: 'CREAR_ACADEMIA',
                tipoEntidad: 'academia',
                idEntidad: $academia['id'],
                metadatos: [
                    'nombre' => $academia['nombre'],
                    'documento_fiscal' => $academia['documento_fiscal'],
                    'zona_horaria' => $academia['zona_horaria'],
                    'con_admin_inicial' => $dto->adminInicial !== null
                ]
            );

            $adminCreado = null;
            if ($dto->adminInicial !== null && $idRolAdmin !== null) {
                $claveHash = password_hash($dto->adminInicial->clave, PASSWORD_BCRYPT, ['cost' => 12]);
                $adminCreado = $this->usuarioRepo->crear([
                    'id_academia' => $academia['id'],
                    'id_rol' => $idRolAdmin,
                    'nombre' => $dto->adminInicial->nombre,
                    'apellido' => $dto->adminInicial->apellido,
                    'tipo_cedula' => $dto->adminInicial->tipoCedula,
                    'cedula' => $dto->adminInicial->cedula,
                    'nombre_usuario' => $dto->adminInicial->nombreUsuario,
                    'correo' => $dto->adminInicial->correo,
                    'telefono' => $dto->adminInicial->telefono,
                    'clave_hash' => $claveHash,
                    'estado' => 'activo'
                ]);
                $adminCreado['rol_codigo'] = 'administrador';

                $this->auditoriaRepo->registrar(
                    idAcademia: $academia['id'],
                    idUsuario: $idSuperadmin,
                    accion: 'APROVISIONAR_ADMIN_ACADEMIA',
                    tipoEntidad: 'usuario',
                    idEntidad: $adminCreado['id'],
                    metadatos: [
                        'nombre' => $dto->adminInicial->nombre . ' ' . $dto->adminInicial->apellido,
                        'nombre_usuario' => $dto->adminInicial->nombreUsuario,
                        'academia' => $academia['nombre']
                    ]
                );
            }

            $pdo->commit();

            $academia['administrador_inicial'] = $adminCreado;
            return $academia;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function actualizarAcademia(string $id, ActualizarAcademiaDTO $dto, string $idSuperadmin): array
    {
        $existente = $this->academiaRepo->buscarPorId($id);
        if (!$existente) {
            throw new ExcepcionApi(
                'La academia a modificar no existe.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($this->academiaRepo->existeNombre($dto->nombre, $id)) {
            throw new ExcepcionApi(
                'Ya existe otra academia registrada con ese nombre.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($dto->documentoFiscal !== null && $this->academiaRepo->existeDocumentoFiscal($dto->documentoFiscal, $id)) {
            throw new ExcepcionApi(
                'El documento fiscal (RIF/NIT) ya está asociado a otra academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $actualizada = $this->academiaRepo->actualizar($id, [
                'nombre' => $dto->nombre,
                'documento_fiscal' => $dto->documentoFiscal,
                'logo_url' => $dto->logoUrl,
                'telefono' => $dto->telefono,
                'correo' => $dto->correo,
                'zona_horaria' => $dto->zonaHoraria
            ]);

            $this->auditoriaRepo->registrar(
                idAcademia: $id,
                idUsuario: $idSuperadmin,
                accion: 'ACTUALIZAR_ACADEMIA',
                tipoEntidad: 'academia',
                idEntidad: $id,
                metadatos: [
                    'nombre' => $dto->nombre,
                    'documento_fiscal' => $dto->documentoFiscal,
                    'zona_horaria' => $dto->zonaHoraria
                ]
            );

            $pdo->commit();

            return $actualizada;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function cambiarEstadoAcademia(string $id, CambiarEstadoAcademiaDTO $dto, string $idSuperadmin): array
    {
        $existente = $this->academiaRepo->buscarPorId($id);
        if (!$existente) {
            throw new ExcepcionApi(
                'La academia solicitada no existe.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($existente['estado'] === $dto->estado) {
            return $existente;
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $actualizada = $this->academiaRepo->actualizarEstado($id, $dto->estado);
            $sesionesRevocadas = 0;

            if ($dto->estado !== 'activo') {
                $sesionesRevocadas = $this->sesionRepo->revocarTodosDeAcademia($id);
            }

            $this->auditoriaRepo->registrar(
                idAcademia: $id,
                idUsuario: $idSuperadmin,
                accion: 'CAMBIAR_ESTADO_ACADEMIA',
                tipoEntidad: 'academia',
                idEntidad: $id,
                metadatos: [
                    'nombre' => $existente['nombre'],
                    'estado_anterior' => $existente['estado'],
                    'estado_nuevo' => $dto->estado,
                    'motivo' => $dto->motivo,
                    'sesiones_revocadas' => $sesionesRevocadas
                ]
            );

            $pdo->commit();

            $actualizada['sesiones_revocadas'] = $sesionesRevocadas;
            return $actualizada;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function listarAdministradores(string $idAcademia, ?string $estado = null): array
    {
        $this->exigirAcademiaExistente($idAcademia);
        return $this->usuarioRepo->listarAdministradoresPorAcademia($idAcademia, $estado);
    }

    public function verificarDisponibilidadAdmin(
        string $idAcademia,
        ?string $nombreUsuario = null,
        ?string $tipoCedula = null,
        ?string $cedula = null,
        ?string $correo = null,
        ?string $telefono = null,
        ?string $excluirId = null
    ): array {
        $this->exigirAcademiaExistente($idAcademia);

        $resultado = [];

        if ($nombreUsuario !== null && trim($nombreUsuario) !== '') {
            $resultado['nombre_usuario_disponible'] = !$this->usuarioRepo->existeNombreUsuarioGlobal(
                strtolower(trim($nombreUsuario)),
                $excluirId
            );
        }

        if ($cedula !== null && trim($cedula) !== '') {
            $resultado['cedula_disponible'] = !$this->usuarioRepo->existeCedulaEnAcademia(
                strtoupper(trim($tipoCedula ?? 'V')),
                trim($cedula),
                $idAcademia,
                $excluirId
            );
        }

        if ($correo !== null && trim($correo) !== '') {
            $resultado['correo_disponible'] = !$this->usuarioRepo->existeCorreoEnAcademia(
                strtolower(trim($correo)),
                $idAcademia,
                $excluirId
            );
        }

        if ($telefono !== null && trim($telefono) !== '') {
            $resultado['telefono_disponible'] = !$this->usuarioRepo->existeTelefonoEnAcademia(
                trim($telefono),
                $idAcademia,
                $excluirId
            );
        }

        return $resultado;
    }

    public function crearAdministrador(string $idAcademia, CrearUsuarioDTO $dto, string $idSuperadmin): array
    {
        $academia = $this->exigirAcademiaExistente($idAcademia);

        if ($this->usuarioRepo->existeNombreUsuarioGlobal($dto->nombreUsuario)) {
            throw new ExcepcionApi(
                'El nombre de usuario ya se encuentra registrado en la plataforma.',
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

        $idRolAdmin = $this->usuarioRepo->obtenerIdRolPorCodigo('administrador');
        if ($idRolAdmin === null) {
            throw new ExcepcionApi(
                'El rol administrador no está configurado en el sistema.',
                ErrorCodes::ERROR_INTERNO_SERVIDOR,
                500
            );
        }

        $claveHash = password_hash($dto->clave, PASSWORD_BCRYPT, ['cost' => 12]);
        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $nuevo = $this->usuarioRepo->crear([
                'id_academia' => $idAcademia,
                'id_rol' => $idRolAdmin,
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
                idUsuario: $idSuperadmin,
                accion: 'APROVISIONAR_ADMIN_ACADEMIA',
                tipoEntidad: 'usuario',
                idEntidad: $nuevo['id'],
                metadatos: [
                    'nombre' => $dto->nombre . ' ' . $dto->apellido,
                    'nombre_usuario' => $dto->nombreUsuario,
                    'academia' => $academia['nombre']
                ]
            );

            $pdo->commit();

            $nuevo['rol_codigo'] = 'administrador';
            return $nuevo;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function actualizarAdministrador(
        string $idAcademia,
        string $idUsuario,
        ActualizarUsuarioDTO $dto,
        string $idSuperadmin
    ): array {
        $this->exigirAcademiaExistente($idAcademia);
        $existente = $this->usuarioRepo->buscarAdministradorPorIdYAcademia($idUsuario, $idAcademia);

        if (!$existente) {
            throw new ExcepcionApi(
                'El administrador solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $nuevoTipoCedula = $dto->tipoCedula ?? $existente['tipo_cedula'];
        $nuevaCedula = $dto->cedula ?? $existente['cedula'];
        $nuevoNombreUsuario = $dto->nombreUsuario ?? $existente['nombre_usuario'];

        if ($this->usuarioRepo->existeNombreUsuarioGlobal($nuevoNombreUsuario, $idUsuario)) {
            throw new ExcepcionApi(
                'El nombre de usuario ya está en uso en la plataforma.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($this->usuarioRepo->existeCedulaEnAcademia($nuevoTipoCedula, $nuevaCedula, $idAcademia, $idUsuario)) {
            throw new ExcepcionApi(
                'Ya existe un usuario registrado con esta cédula en la academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($dto->correo !== null && $this->usuarioRepo->existeCorreoEnAcademia($dto->correo, $idAcademia, $idUsuario)) {
            throw new ExcepcionApi(
                'El correo electrónico ya se encuentra registrado en esta academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($dto->telefono !== null && $this->usuarioRepo->existeTelefonoEnAcademia($dto->telefono, $idAcademia, $idUsuario)) {
            throw new ExcepcionApi(
                'El número de teléfono ya se encuentra registrado en esta academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $actualizado = $this->usuarioRepo->actualizar($idUsuario, $idAcademia, [
                'nombre' => $dto->nombre,
                'apellido' => $dto->apellido,
                'tipo_cedula' => $nuevoTipoCedula,
                'cedula' => $nuevaCedula,
                'nombre_usuario' => $nuevoNombreUsuario,
                'correo' => $dto->correo,
                'telefono' => $dto->telefono,
                'id_rol' => (int)$existente['id_rol']
            ]);

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idSuperadmin,
                accion: 'ACTUALIZAR_ADMIN_ACADEMIA',
                tipoEntidad: 'usuario',
                idEntidad: $idUsuario,
                metadatos: [
                    'nombre' => $dto->nombre . ' ' . $dto->apellido,
                    'nombre_usuario' => $nuevoNombreUsuario
                ]
            );

            $pdo->commit();

            $actualizado['rol_codigo'] = 'administrador';
            return $actualizado;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function cambiarEstadoAdministrador(
        string $idAcademia,
        string $idUsuario,
        CambiarEstadoUsuarioDTO $dto,
        string $idSuperadmin
    ): array {
        $this->exigirAcademiaExistente($idAcademia);
        $existente = $this->usuarioRepo->buscarAdministradorPorIdYAcademia($idUsuario, $idAcademia);

        if (!$existente) {
            throw new ExcepcionApi(
                'El administrador solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($existente['estado'] === $dto->estado) {
            return $existente;
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $actualizado = $this->usuarioRepo->actualizarEstado($idUsuario, $idAcademia, $dto->estado);
            $sesionesRevocadas = 0;

            if ($dto->estado !== 'activo') {
                $sesionesRevocadas = $this->sesionRepo->revocarTodosDelUsuario($idUsuario);
            }

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idSuperadmin,
                accion: 'CAMBIAR_ESTADO_ADMIN_ACADEMIA',
                tipoEntidad: 'usuario',
                idEntidad: $idUsuario,
                metadatos: [
                    'nombre_usuario' => $existente['nombre_usuario'],
                    'estado_anterior' => $existente['estado'],
                    'estado_nuevo' => $dto->estado,
                    'sesiones_revocadas' => $sesionesRevocadas
                ]
            );

            $pdo->commit();

            $actualizado['rol_codigo'] = 'administrador';
            $actualizado['sesiones_revocadas'] = $sesionesRevocadas;
            return $actualizado;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function restablecerClaveAdministrador(
        string $idAcademia,
        string $idUsuario,
        RestablecerClaveAdminDTO $dto,
        string $idSuperadmin
    ): array {
        $this->exigirAcademiaExistente($idAcademia);
        $existente = $this->usuarioRepo->buscarAdministradorPorIdYAcademia($idUsuario, $idAcademia);

        if (!$existente) {
            throw new ExcepcionApi(
                'El administrador solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $nuevoHash = password_hash($dto->claveNueva, PASSWORD_BCRYPT, ['cost' => 12]);
        $sesionesRevocadas = 0;

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $this->usuarioRepo->actualizarClaveHash($idUsuario, $nuevoHash);

            if ($dto->cerrarSesiones) {
                $sesionesRevocadas = $this->sesionRepo->revocarTodosDelUsuario($idUsuario);
            }

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idSuperadmin,
                accion: 'RESTABLECER_CLAVE_ADMIN',
                tipoEntidad: 'usuario',
                idEntidad: $idUsuario,
                metadatos: [
                    'nombre_usuario' => $existente['nombre_usuario'],
                    'sesiones_revocadas' => $sesionesRevocadas,
                    'motivo' => $dto->motivo
                ]
            );

            $pdo->commit();

            return [
                'id_usuario' => $idUsuario,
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

    public function listarAuditoriaGlobal(ConsultarAuditoriaDTO $dto, ?string $idAcademia = null): array
    {
        $registros = $this->auditoriaRepo->listarGlobal(
            $idAcademia,
            $dto->accion,
            $dto->tipoEntidad,
            $dto->idUsuario,
            $dto->fechaDesde,
            $dto->fechaHasta,
            $dto->termino,
            $dto->limite,
            $dto->offset
        );

        $total = $this->auditoriaRepo->contarGlobal(
            $idAcademia,
            $dto->accion,
            $dto->tipoEntidad,
            $dto->idUsuario,
            $dto->fechaDesde,
            $dto->fechaHasta,
            $dto->termino
        );

        return [
            'total' => $total,
            'limite' => $dto->limite,
            'offset' => $dto->offset,
            'registros' => $registros
        ];
    }

    public function obtenerFiltrosAuditoriaGlobal(?string $idAcademia = null): array
    {
        return $this->auditoriaRepo->listarFiltrosDisponiblesGlobal($idAcademia);
    }

    public function obtenerDetalleAuditoriaGlobal(string $id): array
    {
        $registro = $this->auditoriaRepo->buscarPorIdGlobal($id);
        if (!$registro) {
            throw new ExcepcionApi(
                'El registro de auditoría solicitado no existe.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        return $registro;
    }

    private function exigirAcademiaExistente(string $idAcademia): array
    {
        $academia = $this->academiaRepo->buscarPorId($idAcademia);
        if (!$academia) {
            throw new ExcepcionApi(
                'La academia solicitada no existe.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        return $academia;
    }

    private function normalizarTelefonoComparacion(string $telefono): string
    {
        $digitos = preg_replace('/\D/', '', $telefono) ?? '';
        if (strlen($digitos) === 12 && str_starts_with($digitos, '58')) {
            return '0' . substr($digitos, 2);
        }

        return $digitos;
    }
}

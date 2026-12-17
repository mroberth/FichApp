<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class UsuarioRepository
{
    public function __construct(private PDO $db) {}

    public function buscarPorNombreUsuario(string $nombreUsuario): ?array
    {
        $sql = "SELECT u.id, u.id_academia, u.id_rol, u.nombre, u.apellido, 
                       u.tipo_cedula, u.cedula, u.nombre_usuario, u.correo, u.telefono,
                       u.clave_hash, u.estado, r.codigo AS rol_codigo,
                       a.nombre AS academia_nombre, a.estado AS academia_estado
                FROM seguridad.usuario u
                INNER JOIN seguridad.rol r ON r.id = u.id_rol
                LEFT JOIN seguridad.academia a ON a.id = u.id_academia
                WHERE LOWER(u.nombre_usuario) = LOWER(:nombre_usuario)
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['nombre_usuario' => $nombreUsuario]);
        $registro = $stmt->fetch(PDO::FETCH_ASSOC);

        return $registro ?: null;
    }

    public function buscarPorId(string $id): ?array
    {
        $sql = "SELECT u.id, u.id_academia, u.id_rol, u.nombre, u.apellido, 
                       u.tipo_cedula, u.cedula, u.nombre_usuario, u.correo, u.telefono,
                       u.estado, r.codigo AS rol_codigo, r.nombre AS rol_nombre,
                       a.nombre AS academia_nombre, a.estado AS academia_estado
                FROM seguridad.usuario u
                INNER JOIN seguridad.rol r ON r.id = u.id_rol
                LEFT JOIN seguridad.academia a ON a.id = u.id_academia
                WHERE u.id = :id
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id' => $id]);
        $registro = $stmt->fetch(PDO::FETCH_ASSOC);

        return $registro ?: null;
    }

    public function buscarPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT u.id, u.id_academia, u.id_rol, u.nombre, u.apellido, 
                       u.tipo_cedula, u.cedula, u.nombre_usuario, u.correo, u.telefono,
                       u.estado, u.creado_en, u.actualizado_en,
                       r.codigo AS rol_codigo, r.nombre AS rol_nombre,
                       a.nombre AS academia_nombre, a.estado AS academia_estado
                FROM seguridad.usuario u
                INNER JOIN seguridad.rol r ON r.id = u.id_rol
                LEFT JOIN seguridad.academia a ON a.id = u.id_academia
                WHERE u.id = :id AND u.id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);
        $registro = $stmt->fetch(PDO::FETCH_ASSOC);

        return $registro ?: null;
    }

    public function listarPorAcademia(string $idAcademia, ?string $rol = null, ?string $estado = null): array
    {
        $sql = "SELECT u.id, u.id_academia, u.id_rol, u.nombre, u.apellido, 
                       u.tipo_cedula, u.cedula, u.nombre_usuario, u.correo, u.telefono,
                       u.estado, u.creado_en, u.actualizado_en,
                       r.codigo AS rol_codigo, r.nombre AS rol_nombre
                FROM seguridad.usuario u
                INNER JOIN seguridad.rol r ON r.id = u.id_rol
                WHERE u.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($rol !== null && $rol !== '') {
            $sql .= " AND r.codigo = :rol";
            $params['rol'] = $rol;
        }

        if ($estado !== null && $estado !== '') {
            $sql .= " AND u.estado = :estado";
            $params['estado'] = $estado;
        }

        $sql .= " ORDER BY u.creado_en DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function obtenerIdRolPorCodigo(string $codigoRol): ?int
    {
        $sql = "SELECT id FROM seguridad.rol WHERE codigo = :codigo LIMIT 1";
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['codigo' => $codigoRol]);
        $columna = $stmt->fetchColumn();

        return $columna !== false ? (int)$columna : null;
    }

    public function existeNombreUsuarioEnAcademia(string $nombreUsuario, string $idAcademia, ?string $excluirId = null): bool
    {
        $sql = "SELECT 1 FROM seguridad.usuario 
                WHERE id_academia = :id_academia 
                  AND LOWER(nombre_usuario) = LOWER(:nombre_usuario)";
        $params = [
            'id_academia' => $idAcademia,
            'nombre_usuario' => $nombreUsuario
        ];

        if ($excluirId !== null) {
            $sql .= " AND id != :excluir_id";
            $params['excluir_id'] = $excluirId;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (bool)$stmt->fetchColumn();
    }

    public function existeCedulaEnAcademia(string $tipoCedula, string $cedula, string $idAcademia, ?string $excluirId = null): bool
    {
        $sql = "SELECT 1 FROM seguridad.usuario 
                WHERE id_academia = :id_academia 
                  AND tipo_cedula = :tipo_cedula 
                  AND cedula = :cedula";
        $params = [
            'id_academia' => $idAcademia,
            'tipo_cedula' => $tipoCedula,
            'cedula' => $cedula
        ];

        if ($excluirId !== null) {
            $sql .= " AND id != :excluir_id";
            $params['excluir_id'] = $excluirId;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (bool)$stmt->fetchColumn();
    }

    public function existeCorreoEnAcademia(string $correo, string $idAcademia, ?string $excluirId = null): bool
    {
        $sql = "SELECT 1 FROM seguridad.usuario 
                WHERE id_academia = :id_academia 
                  AND LOWER(correo) = LOWER(:correo)";
        $params = [
            'id_academia' => $idAcademia,
            'correo' => $correo
        ];

        if ($excluirId !== null) {
            $sql .= " AND id != :excluir_id";
            $params['excluir_id'] = $excluirId;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (bool)$stmt->fetchColumn();
    }

    public function existeTelefonoEnAcademia(string $telefono, string $idAcademia, ?string $excluirId = null): bool
    {
        $sql = "SELECT 1 FROM seguridad.usuario 
                WHERE id_academia = :id_academia 
                  AND telefono = :telefono";
        $params = [
            'id_academia' => $idAcademia,
            'telefono' => $telefono
        ];

        if ($excluirId !== null) {
            $sql .= " AND id != :excluir_id";
            $params['excluir_id'] = $excluirId;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (bool)$stmt->fetchColumn();
    }

    public function contarAdministradoresActivos(string $idAcademia): int
    {
        $sql = "SELECT COUNT(*) 
                FROM seguridad.usuario u
                INNER JOIN seguridad.rol r ON r.id = u.id_rol
                WHERE u.id_academia = :id_academia 
                  AND r.codigo = 'administrador' 
                  AND u.estado = 'activo'";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id_academia' => $idAcademia]);

        return (int)$stmt->fetchColumn();
    }

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO seguridad.usuario (
                    id_academia, id_rol, nombre, apellido, tipo_cedula, cedula,
                    nombre_usuario, correo, telefono, clave_hash, estado
                ) VALUES (
                    :id_academia, :id_rol, :nombre, :apellido, :tipo_cedula, :cedula,
                    :nombre_usuario, :correo, :telefono, :clave_hash, :estado
                ) RETURNING id, id_academia, id_rol, nombre, apellido, tipo_cedula, cedula,
                            nombre_usuario, correo, telefono, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'id_rol' => $datos['id_rol'],
            'nombre' => $datos['nombre'],
            'apellido' => $datos['apellido'],
            'tipo_cedula' => $datos['tipo_cedula'],
            'cedula' => $datos['cedula'],
            'nombre_usuario' => $datos['nombre_usuario'],
            'correo' => $datos['correo'] ?? null,
            'telefono' => $datos['telefono'] ?? null,
            'clave_hash' => $datos['clave_hash'],
            'estado' => $datos['estado'] ?? 'activo'
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function actualizar(string $id, string $idAcademia, array $datos): ?array
    {
        $sql = "UPDATE seguridad.usuario
                SET nombre = :nombre,
                    apellido = :apellido,
                    tipo_cedula = :tipo_cedula,
                    cedula = :cedula,
                    nombre_usuario = :nombre_usuario,
                    correo = :correo,
                    telefono = :telefono,
                    id_rol = :id_rol
                WHERE id = :id AND id_academia = :id_academia
                RETURNING id, id_academia, id_rol, nombre, apellido, tipo_cedula, cedula,
                          nombre_usuario, correo, telefono, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'nombre' => $datos['nombre'],
            'apellido' => $datos['apellido'],
            'tipo_cedula' => $datos['tipo_cedula'],
            'cedula' => $datos['cedula'],
            'nombre_usuario' => $datos['nombre_usuario'],
            'correo' => $datos['correo'] ?? null,
            'telefono' => $datos['telefono'] ?? null,
            'id_rol' => $datos['id_rol']
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function actualizarEstado(string $id, string $idAcademia, string $estado): ?array
    {
        $sql = "UPDATE seguridad.usuario
                SET estado = :estado
                WHERE id = :id AND id_academia = :id_academia
                RETURNING id, id_academia, id_rol, nombre, apellido, tipo_cedula, cedula,
                          nombre_usuario, correo, telefono, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'estado' => $estado
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function buscarConClavePorId(string $id): ?array
    {
        $sql = "SELECT u.id, u.id_academia, u.id_rol, u.nombre, u.apellido,
                       u.tipo_cedula, u.cedula, u.nombre_usuario, u.correo, u.telefono,
                       u.clave_hash, u.estado, r.codigo AS rol_codigo,
                       a.nombre AS academia_nombre
                FROM seguridad.usuario u
                INNER JOIN seguridad.rol r ON r.id = u.id_rol
                LEFT JOIN seguridad.academia a ON a.id = u.id_academia
                WHERE u.id = :id
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id' => $id]);
        $registro = $stmt->fetch(PDO::FETCH_ASSOC);

        return $registro ?: null;
    }

    public function actualizarPerfilPropio(string $id, array $datos): ?array
    {
        $sql = "UPDATE seguridad.usuario
                SET nombre = :nombre,
                    apellido = :apellido,
                    correo = :correo,
                    telefono = :telefono
                WHERE id = :id
                RETURNING id, id_academia, id_rol, nombre, apellido, tipo_cedula, cedula,
                          nombre_usuario, correo, telefono, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'nombre' => $datos['nombre'],
            'apellido' => $datos['apellido'],
            'correo' => $datos['correo'] ?? null,
            'telefono' => $datos['telefono'] ?? null
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function actualizarClaveHash(string $id, string $claveHash): bool
    {
        $sql = "UPDATE seguridad.usuario
                SET clave_hash = :clave_hash
                WHERE id = :id";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'clave_hash' => $claveHash
        ]);

        return $stmt->rowCount() > 0;
    }

    public function existeNombreUsuarioGlobal(string $nombreUsuario, ?string $excluirId = null): bool
    {
        $sql = "SELECT 1 FROM seguridad.usuario
                WHERE LOWER(nombre_usuario) = LOWER(:nombre_usuario)";
        $params = ['nombre_usuario' => $nombreUsuario];

        if ($excluirId !== null) {
            $sql .= " AND id != :excluir_id";
            $params['excluir_id'] = $excluirId;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (bool)$stmt->fetchColumn();
    }

    public function listarAdministradoresPorAcademia(string $idAcademia, ?string $estado = null): array
    {
        return $this->listarPorAcademia($idAcademia, 'administrador', $estado);
    }

    public function buscarAdministradorPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT u.id, u.id_academia, u.id_rol, u.nombre, u.apellido,
                       u.tipo_cedula, u.cedula, u.nombre_usuario, u.correo, u.telefono,
                       u.estado, u.creado_en, u.actualizado_en,
                       r.codigo AS rol_codigo, r.nombre AS rol_nombre,
                       a.nombre AS academia_nombre, a.estado AS academia_estado
                FROM seguridad.usuario u
                INNER JOIN seguridad.rol r ON r.id = u.id_rol
                INNER JOIN seguridad.academia a ON a.id = u.id_academia
                WHERE u.id = :id
                  AND u.id_academia = :id_academia
                  AND r.codigo = 'administrador'
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);
        $registro = $stmt->fetch(PDO::FETCH_ASSOC);

        return $registro ?: null;
    }
}

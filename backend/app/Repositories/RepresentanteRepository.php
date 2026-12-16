<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class RepresentanteRepository
{
    public function __construct(private PDO $db) {}

    public function buscarPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT r.id, r.id_academia, r.nombre, r.apellido, r.tipo_cedula, r.cedula,
                       r.telefono, r.correo, r.direccion, r.estado, r.creado_en, r.actualizado_en
                FROM negocio.representante r
                WHERE r.id = :id
                  AND r.id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function buscarPorCedulaYAcademia(
        string $tipoCedula,
        string $cedula,
        string $idAcademia,
        ?string $excluirId = null
    ): ?array {
        $sql = "SELECT id, id_academia, nombre, apellido, tipo_cedula, cedula, telefono, correo, direccion, estado, creado_en, actualizado_en
                FROM negocio.representante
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

        $sql .= " LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function existeCedulaEnPersonal(
        string $tipoCedula,
        string $cedula,
        string $idAcademia
    ): bool {
        $sql = "SELECT 1
                FROM seguridad.usuario
                WHERE (id_academia = :id_academia OR id_academia IS NULL)
                  AND tipo_cedula = :tipo_cedula
                  AND cedula = :cedula
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'tipo_cedula' => $tipoCedula,
            'cedula' => $cedula
        ]);

        return $stmt->fetchColumn() !== false;
    }

    public function existeCedulaEnJugadores(
        string $tipoCedula,
        string $cedula,
        string $idAcademia
    ): bool {
        $sql = "SELECT 1
                FROM negocio.jugador
                WHERE id_academia = :id_academia
                  AND tipo_cedula = :tipo_cedula
                  AND cedula = :cedula
                  AND eliminado_en IS NULL
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'tipo_cedula' => $tipoCedula,
            'cedula' => $cedula
        ]);

        return $stmt->fetchColumn() !== false;
    }

    public function existeTelefonoEnRepresentantes(
        string $telefono,
        string $idAcademia,
        ?string $excluirId = null
    ): bool {
        $sql = "SELECT 1
                FROM negocio.representante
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

        $sql .= " LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return $stmt->fetchColumn() !== false;
    }

    public function existeTelefonoEnPersonal(string $telefono, string $idAcademia): bool
    {
        $sql = "SELECT 1
                FROM seguridad.usuario
                WHERE (id_academia = :id_academia OR id_academia IS NULL)
                  AND telefono = :telefono
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'telefono' => $telefono
        ]);

        return $stmt->fetchColumn() !== false;
    }

    public function existeCorreoEnRepresentantes(
        string $correo,
        string $idAcademia,
        ?string $excluirId = null
    ): bool {
        $sql = "SELECT 1
                FROM negocio.representante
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

        $sql .= " LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return $stmt->fetchColumn() !== false;
    }

    public function existeCorreoEnPersonal(string $correo, string $idAcademia): bool
    {
        $sql = "SELECT 1
                FROM seguridad.usuario
                WHERE (id_academia = :id_academia OR id_academia IS NULL)
                  AND LOWER(correo) = LOWER(:correo)
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'correo' => $correo
        ]);

        return $stmt->fetchColumn() !== false;
    }

    public function listarPorAcademia(
        string $idAcademia,
        ?string $estado = null,
        ?string $termino = null,
        int $limite = 50,
        int $offset = 0
    ): array {
        $sql = "SELECT r.id, r.id_academia, r.nombre, r.apellido, r.tipo_cedula, r.cedula,
                       r.telefono, r.correo, r.direccion, r.estado, r.creado_en, r.actualizado_en,
                       COUNT(j.id)::INT AS total_jugadores
                FROM negocio.representante r
                LEFT JOIN negocio.jugador_representante jr
                    ON jr.id_representante = r.id AND jr.id_academia = r.id_academia
                LEFT JOIN negocio.jugador j
                    ON j.id = jr.id_jugador AND j.eliminado_en IS NULL
                WHERE r.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($estado !== null && $estado !== '') {
            $sql .= " AND r.estado = :estado";
            $params['estado'] = $estado;
        }

        if ($termino !== null && trim($termino) !== '') {
            $sql .= " AND (
                LOWER(r.nombre) LIKE :termino_like
                OR LOWER(r.apellido) LIKE :termino_like
                OR LOWER(CONCAT(r.nombre, ' ', r.apellido)) LIKE :termino_like
                OR r.cedula LIKE :termino_exacto
                OR r.telefono LIKE :termino_exacto
            )";
            $params['termino_like'] = '%' . mb_strtolower(trim($termino)) . '%';
            $params['termino_exacto'] = '%' . trim($termino) . '%';
        }

        $sql .= " GROUP BY r.id ORDER BY r.apellido ASC, r.nombre ASC LIMIT :limite OFFSET :offset";

        $stmt = $this->db->prepare($sql);
        foreach ($params as $clave => $valor) {
            $stmt->bindValue($clave, $valor);
        }
        $stmt->bindValue('limite', $limite, PDO::PARAM_INT);
        $stmt->bindValue('offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);

        return array_map(function (array $fila): array {
            $fila['total_jugadores'] = (int)$fila['total_jugadores'];
            return $fila;
        }, $filas);
    }

    public function contarPorAcademia(
        string $idAcademia,
        ?string $estado = null,
        ?string $termino = null
    ): int {
        $sql = "SELECT COUNT(*)::INT
                FROM negocio.representante r
                WHERE r.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($estado !== null && $estado !== '') {
            $sql .= " AND r.estado = :estado";
            $params['estado'] = $estado;
        }

        if ($termino !== null && trim($termino) !== '') {
            $sql .= " AND (
                LOWER(r.nombre) LIKE :termino_like
                OR LOWER(r.apellido) LIKE :termino_like
                OR LOWER(CONCAT(r.nombre, ' ', r.apellido)) LIKE :termino_like
                OR r.cedula LIKE :termino_exacto
                OR r.telefono LIKE :termino_exacto
            )";
            $params['termino_like'] = '%' . mb_strtolower(trim($termino)) . '%';
            $params['termino_exacto'] = '%' . trim($termino) . '%';
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (int)$stmt->fetchColumn();
    }

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.representante (
                    id_academia, nombre, apellido, tipo_cedula, cedula, telefono, correo, direccion, estado
                ) VALUES (
                    :id_academia, :nombre, :apellido, :tipo_cedula, :cedula, :telefono, :correo, :direccion, :estado
                ) RETURNING id, id_academia, nombre, apellido, tipo_cedula, cedula, telefono, correo, direccion, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'nombre' => $datos['nombre'],
            'apellido' => $datos['apellido'],
            'tipo_cedula' => $datos['tipo_cedula'],
            'cedula' => $datos['cedula'],
            'telefono' => $datos['telefono'],
            'correo' => $datos['correo'],
            'direccion' => $datos['direccion'],
            'estado' => $datos['estado'] ?? 'activo'
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function actualizar(string $id, string $idAcademia, array $datos): ?array
    {
        $sql = "UPDATE negocio.representante
                SET nombre = :nombre,
                    apellido = :apellido,
                    tipo_cedula = :tipo_cedula,
                    cedula = :cedula,
                    telefono = :telefono,
                    correo = :correo,
                    direccion = :direccion,
                    actualizado_en = CURRENT_TIMESTAMP
                WHERE id = :id
                  AND id_academia = :id_academia
                RETURNING id, id_academia, nombre, apellido, tipo_cedula, cedula, telefono, correo, direccion, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'nombre' => $datos['nombre'],
            'apellido' => $datos['apellido'],
            'tipo_cedula' => $datos['tipo_cedula'],
            'cedula' => $datos['cedula'],
            'telefono' => $datos['telefono'],
            'correo' => $datos['correo'],
            'direccion' => $datos['direccion']
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function cambiarEstado(string $id, string $idAcademia, string $nuevoEstado): ?array
    {
        $sql = "UPDATE negocio.representante
                SET estado = :estado,
                    actualizado_en = CURRENT_TIMESTAMP
                WHERE id = :id
                  AND id_academia = :id_academia
                RETURNING id, id_academia, nombre, apellido, tipo_cedula, cedula, telefono, correo, direccion, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'estado' => $nuevoEstado
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }
}

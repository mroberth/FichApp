<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class CategoriaRepository
{
    public function __construct(private PDO $db) {}

    public function buscarPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT c.id, c.id_academia, c.nombre, c.modalidad, c.anio_base, 
                       c.estado, c.creado_en, c.actualizado_en,
                       (SELECT COUNT(*)::INT FROM negocio.equipo e WHERE e.id_categoria = c.id AND e.id_academia = c.id_academia) AS total_equipos
                FROM negocio.categoria c
                WHERE c.id = :id AND c.id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function buscarPorNombreModalidadYAcademia(
        string $nombre,
        string $modalidad,
        string $idAcademia,
        ?string $excluirId = null
    ): ?array {
        $sql = "SELECT id, id_academia, nombre, modalidad, anio_base, estado, creado_en, actualizado_en
                FROM negocio.categoria
                WHERE LOWER(nombre) = LOWER(:nombre) 
                  AND modalidad = :modalidad 
                  AND id_academia = :id_academia";

        $params = [
            'nombre' => $nombre,
            'modalidad' => $modalidad,
            'id_academia' => $idAcademia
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

    public function listarPorAcademia(
        string $idAcademia,
        ?string $modalidad = null,
        ?string $estado = null
    ): array {
        $sql = "SELECT c.id, c.id_academia, c.nombre, c.modalidad, c.anio_base, 
                       c.estado, c.creado_en, c.actualizado_en,
                       (SELECT COUNT(*)::INT FROM negocio.equipo e WHERE e.id_categoria = c.id AND e.id_academia = c.id_academia) AS total_equipos
                FROM negocio.categoria c
                WHERE c.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($modalidad !== null && $modalidad !== '') {
            $sql .= " AND c.modalidad = :modalidad";
            $params['modalidad'] = $modalidad;
        }

        if ($estado !== null && $estado !== '') {
            $sql .= " AND c.estado = :estado";
            $params['estado'] = $estado;
        }

        $sql .= " ORDER BY c.anio_base DESC NULLS LAST, c.nombre ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.categoria (
                    id_academia, nombre, modalidad, anio_base, estado
                ) VALUES (
                    :id_academia, :nombre, :modalidad, :anio_base, :estado
                ) RETURNING id, id_academia, nombre, modalidad, anio_base, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'nombre' => $datos['nombre'],
            'modalidad' => $datos['modalidad'],
            'anio_base' => $datos['anio_base'],
            'estado' => $datos['estado']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function actualizar(string $id, string $idAcademia, array $datos): array
    {
        $sql = "UPDATE negocio.categoria
                SET nombre = :nombre,
                    modalidad = :modalidad,
                    anio_base = :anio_base
                WHERE id = :id AND id_academia = :id_academia
                RETURNING id, id_academia, nombre, modalidad, anio_base, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'nombre' => $datos['nombre'],
            'modalidad' => $datos['modalidad'],
            'anio_base' => $datos['anio_base']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function cambiarEstado(string $id, string $idAcademia, string $estado): array
    {
        $sql = "UPDATE negocio.categoria
                SET estado = :estado
                WHERE id = :id AND id_academia = :id_academia
                RETURNING id, id_academia, nombre, modalidad, anio_base, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'estado' => $estado
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function contarEquipos(string $id, string $idAcademia): int
    {
        $sql = "SELECT COUNT(*)::INT
                FROM negocio.equipo
                WHERE id_categoria = :id AND id_academia = :id_academia";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        return (int)$stmt->fetchColumn();
    }
}

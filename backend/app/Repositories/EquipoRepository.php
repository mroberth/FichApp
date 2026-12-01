<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class EquipoRepository
{
    public function __construct(private PDO $db) {}

    public function buscarPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT e.id, e.id_academia, e.id_categoria, e.nombre, e.genero, 
                       e.estado, e.creado_en, e.actualizado_en,
                       c.nombre AS categoria_nombre, c.modalidad AS categoria_modalidad,
                       c.anio_base AS categoria_anio_base
                FROM negocio.equipo e
                INNER JOIN negocio.categoria c ON c.id = e.id_categoria
                WHERE e.id = :id AND e.id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function buscarPorNombreCategoriaYAcademia(
        string $nombre,
        string $idCategoria,
        string $idAcademia,
        ?string $excluirId = null
    ): ?array {
        $sql = "SELECT id, id_academia, id_categoria, nombre, genero, estado, creado_en, actualizado_en
                FROM negocio.equipo
                WHERE LOWER(nombre) = LOWER(:nombre) 
                  AND id_categoria = :id_categoria 
                  AND id_academia = :id_academia";

        $params = [
            'nombre' => $nombre,
            'id_categoria' => $idCategoria,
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
        ?string $idCategoria = null,
        ?string $genero = null,
        ?string $estado = null
    ): array {
        $sql = "SELECT e.id, e.id_academia, e.id_categoria, e.nombre, e.genero, 
                       e.estado, e.creado_en, e.actualizado_en,
                       c.nombre AS categoria_nombre, c.modalidad AS categoria_modalidad,
                       c.anio_base AS categoria_anio_base
                FROM negocio.equipo e
                INNER JOIN negocio.categoria c ON c.id = e.id_categoria
                WHERE e.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($idCategoria !== null && $idCategoria !== '') {
            $sql .= " AND e.id_categoria = :id_categoria";
            $params['id_categoria'] = $idCategoria;
        }

        if ($genero !== null && $genero !== '') {
            $sql .= " AND e.genero = :genero";
            $params['genero'] = $genero;
        }

        if ($estado !== null && $estado !== '') {
            $sql .= " AND e.estado = :estado";
            $params['estado'] = $estado;
        }

        $sql .= " ORDER BY c.anio_base DESC NULLS LAST, c.nombre ASC, e.nombre ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.equipo (
                    id_academia, id_categoria, nombre, genero, estado
                ) VALUES (
                    :id_academia, :id_categoria, :nombre, :genero, :estado
                ) RETURNING id, id_academia, id_categoria, nombre, genero, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'id_categoria' => $datos['id_categoria'],
            'nombre' => $datos['nombre'],
            'genero' => $datos['genero'],
            'estado' => $datos['estado']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function actualizar(string $id, string $idAcademia, array $datos): array
    {
        $sql = "UPDATE negocio.equipo
                SET id_categoria = :id_categoria,
                    nombre = :nombre,
                    genero = :genero
                WHERE id = :id AND id_academia = :id_academia
                RETURNING id, id_academia, id_categoria, nombre, genero, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'id_categoria' => $datos['id_categoria'],
            'nombre' => $datos['nombre'],
            'genero' => $datos['genero']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function cambiarEstado(string $id, string $idAcademia, string $estado): array
    {
        $sql = "UPDATE negocio.equipo
                SET estado = :estado
                WHERE id = :id AND id_academia = :id_academia
                RETURNING id, id_academia, id_categoria, nombre, genero, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'estado' => $estado
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
}

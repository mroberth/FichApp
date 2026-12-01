<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class TemporadaRepository
{
    public function __construct(private PDO $db) {}

    public function buscarPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT id, id_academia, nombre, anio, periodo, es_activa, 
                       fecha_inicio, fecha_fin, creado_en
                FROM negocio.temporada
                WHERE id = :id AND id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function buscarPorNombreYAcademia(string $nombre, string $idAcademia, ?string $excluirId = null): ?array
    {
        $sql = "SELECT id, id_academia, nombre, anio, periodo, es_activa, 
                       fecha_inicio, fecha_fin, creado_en
                FROM negocio.temporada
                WHERE LOWER(nombre) = LOWER(:nombre) AND id_academia = :id_academia";

        $params = [
            'nombre' => $nombre,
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

    public function buscarActivaPorAcademia(string $idAcademia): ?array
    {
        $sql = "SELECT id, id_academia, nombre, anio, periodo, es_activa, 
                       fecha_inicio, fecha_fin, creado_en
                FROM negocio.temporada
                WHERE id_academia = :id_academia AND es_activa = TRUE
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id_academia' => $idAcademia]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function listarPorAcademia(string $idAcademia, ?bool $soloActiva = null): array
    {
        $sql = "SELECT id, id_academia, nombre, anio, periodo, es_activa, 
                       fecha_inicio, fecha_fin, creado_en
                FROM negocio.temporada
                WHERE id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($soloActiva !== null) {
            $sql .= " AND es_activa = :es_activa";
            $params['es_activa'] = $soloActiva ? 'true' : 'false';
        }

        $sql .= " ORDER BY anio DESC, creado_en DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.temporada (
                    id_academia, nombre, anio, periodo, es_activa, fecha_inicio, fecha_fin
                ) VALUES (
                    :id_academia, :nombre, :anio, :periodo, :es_activa, :fecha_inicio, :fecha_fin
                ) RETURNING id, id_academia, nombre, anio, periodo, es_activa, fecha_inicio, fecha_fin, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'nombre' => $datos['nombre'],
            'anio' => $datos['anio'],
            'periodo' => $datos['periodo'],
            'es_activa' => $datos['es_activa'] ? 'true' : 'false',
            'fecha_inicio' => $datos['fecha_inicio'],
            'fecha_fin' => $datos['fecha_fin']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function actualizar(string $id, string $idAcademia, array $datos): array
    {
        $sql = "UPDATE negocio.temporada
                SET nombre = :nombre,
                    anio = :anio,
                    periodo = :periodo,
                    fecha_inicio = :fecha_inicio,
                    fecha_fin = :fecha_fin
                WHERE id = :id AND id_academia = :id_academia
                RETURNING id, id_academia, nombre, anio, periodo, es_activa, fecha_inicio, fecha_fin, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'nombre' => $datos['nombre'],
            'anio' => $datos['anio'],
            'periodo' => $datos['periodo'],
            'fecha_inicio' => $datos['fecha_inicio'],
            'fecha_fin' => $datos['fecha_fin']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function desactivarTodas(string $idAcademia): void
    {
        $sql = "UPDATE negocio.temporada
                SET es_activa = FALSE
                WHERE id_academia = :id_academia AND es_activa = TRUE";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id_academia' => $idAcademia]);
    }

    public function activar(string $id, string $idAcademia): array
    {
        $sql = "UPDATE negocio.temporada
                SET es_activa = TRUE
                WHERE id = :id AND id_academia = :id_academia
                RETURNING id, id_academia, nombre, anio, periodo, es_activa, fecha_inicio, fecha_fin, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
}

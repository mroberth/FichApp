<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class AsignacionJugadorRepository
{
    public function __construct(private PDO $db) {}

    public function listarPorEquipoYTemporada(string $idEquipo, string $idTemporada, string $idAcademia): array
    {
        $sql = "SELECT aje.id, aje.id_academia, aje.id_jugador, aje.id_equipo, aje.id_temporada,
                       aje.tipo_asignacion, aje.dorsal, aje.posicion, aje.creado_en,
                       j.nombre, j.apellido, j.fecha_nacimiento, j.tipo_cedula, j.cedula,
                       j.genero, j.estado
                FROM negocio.asignacion_jugador_equipo aje
                INNER JOIN negocio.jugador j
                    ON j.id = aje.id_jugador AND j.id_academia = aje.id_academia
                WHERE aje.id_academia = :id_academia
                  AND aje.id_equipo = :id_equipo
                  AND aje.id_temporada = :id_temporada
                  AND j.eliminado_en IS NULL
                ORDER BY CASE WHEN aje.tipo_asignacion = 'base' THEN 0 ELSE 1 END,
                         j.apellido ASC, j.nombre ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_equipo' => $idEquipo,
            'id_temporada' => $idTemporada
        ]);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function listarPorJugador(string $idJugador, string $idAcademia, ?string $idTemporada = null): array
    {
        $sql = "SELECT aje.id, aje.id_academia, aje.id_jugador, aje.id_equipo, aje.id_temporada,
                       aje.tipo_asignacion, aje.dorsal, aje.posicion, aje.creado_en,
                       e.nombre AS equipo_nombre, e.genero AS equipo_genero, e.estado AS equipo_estado,
                       c.id AS categoria_id, c.nombre AS categoria_nombre, c.modalidad AS categoria_modalidad,
                       c.anio_base AS categoria_anio_base,
                       t.nombre AS temporada_nombre, t.anio AS temporada_anio,
                       t.periodo AS temporada_periodo, t.es_activa AS temporada_es_activa
                FROM negocio.asignacion_jugador_equipo aje
                INNER JOIN negocio.equipo e
                    ON e.id = aje.id_equipo AND e.id_academia = aje.id_academia
                INNER JOIN negocio.categoria c
                    ON c.id = e.id_categoria AND c.id_academia = e.id_academia
                INNER JOIN negocio.temporada t
                    ON t.id = aje.id_temporada AND t.id_academia = aje.id_academia
                WHERE aje.id_academia = :id_academia
                  AND aje.id_jugador = :id_jugador";

        $params = [
            'id_academia' => $idAcademia,
            'id_jugador' => $idJugador
        ];

        if ($idTemporada !== null) {
            $sql .= " AND aje.id_temporada = :id_temporada";
            $params['id_temporada'] = $idTemporada;
        }

        $sql .= " ORDER BY t.es_activa DESC, t.anio DESC,
                           CASE WHEN aje.tipo_asignacion = 'base' THEN 0 ELSE 1 END,
                           e.nombre ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);

        return array_map(function (array $fila): array {
            $fila['temporada_es_activa'] = (bool)$fila['temporada_es_activa'];
            return $fila;
        }, $filas);
    }

    public function buscarPorIdYEquipoYAcademia(string $idAsignacion, string $idEquipo, string $idAcademia): ?array
    {
        $sql = "SELECT id, id_academia, id_jugador, id_equipo, id_temporada,
                       tipo_asignacion, dorsal, posicion, creado_en
                FROM negocio.asignacion_jugador_equipo
                WHERE id = :id
                  AND id_equipo = :id_equipo
                  AND id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $idAsignacion,
            'id_equipo' => $idEquipo,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function buscarPorJugadorEquipoTemporada(
        string $idJugador,
        string $idEquipo,
        string $idTemporada,
        string $idAcademia
    ): ?array {
        $sql = "SELECT id, id_academia, id_jugador, id_equipo, id_temporada,
                       tipo_asignacion, dorsal, posicion, creado_en
                FROM negocio.asignacion_jugador_equipo
                WHERE id_academia = :id_academia
                  AND id_jugador = :id_jugador
                  AND id_equipo = :id_equipo
                  AND id_temporada = :id_temporada
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_jugador' => $idJugador,
            'id_equipo' => $idEquipo,
            'id_temporada' => $idTemporada
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function buscarAsignacionBasePorJugadorYTemporada(
        string $idJugador,
        string $idTemporada,
        string $idAcademia,
        ?string $excluirId = null
    ): ?array {
        $sql = "SELECT aje.id, aje.id_equipo, e.nombre AS equipo_nombre,
                       c.nombre AS categoria_nombre, c.anio_base AS categoria_anio_base
                FROM negocio.asignacion_jugador_equipo aje
                INNER JOIN negocio.equipo e
                    ON e.id = aje.id_equipo AND e.id_academia = aje.id_academia
                INNER JOIN negocio.categoria c
                    ON c.id = e.id_categoria AND c.id_academia = e.id_academia
                WHERE aje.id_academia = :id_academia
                  AND aje.id_jugador = :id_jugador
                  AND aje.id_temporada = :id_temporada
                  AND aje.tipo_asignacion = 'base'";

        $params = [
            'id_academia' => $idAcademia,
            'id_jugador' => $idJugador,
            'id_temporada' => $idTemporada
        ];

        if ($excluirId !== null) {
            $sql .= " AND aje.id != :excluir_id";
            $params['excluir_id'] = $excluirId;
        }

        $sql .= " LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function existeDorsalEnEquipoYTemporada(
        string $dorsal,
        string $idEquipo,
        string $idTemporada,
        string $idAcademia,
        ?string $excluirId = null
    ): bool {
        $sql = "SELECT 1
                FROM negocio.asignacion_jugador_equipo
                WHERE id_academia = :id_academia
                  AND id_equipo = :id_equipo
                  AND id_temporada = :id_temporada
                  AND UPPER(dorsal) = UPPER(:dorsal)";

        $params = [
            'id_academia' => $idAcademia,
            'id_equipo' => $idEquipo,
            'id_temporada' => $idTemporada,
            'dorsal' => $dorsal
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

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.asignacion_jugador_equipo (
                    id_academia, id_jugador, id_equipo, id_temporada,
                    tipo_asignacion, dorsal, posicion
                ) VALUES (
                    :id_academia, :id_jugador, :id_equipo, :id_temporada,
                    :tipo_asignacion, :dorsal, :posicion
                ) RETURNING id, id_academia, id_jugador, id_equipo, id_temporada,
                            tipo_asignacion, dorsal, posicion, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'id_jugador' => $datos['id_jugador'],
            'id_equipo' => $datos['id_equipo'],
            'id_temporada' => $datos['id_temporada'],
            'tipo_asignacion' => $datos['tipo_asignacion'],
            'dorsal' => $datos['dorsal'],
            'posicion' => $datos['posicion']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function actualizar(string $idAsignacion, string $idEquipo, string $idAcademia, array $datos): ?array
    {
        $sql = "UPDATE negocio.asignacion_jugador_equipo
                SET tipo_asignacion = :tipo_asignacion,
                    dorsal = :dorsal,
                    posicion = :posicion
                WHERE id = :id
                  AND id_equipo = :id_equipo
                  AND id_academia = :id_academia
                RETURNING id, id_academia, id_jugador, id_equipo, id_temporada,
                          tipo_asignacion, dorsal, posicion, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $idAsignacion,
            'id_equipo' => $idEquipo,
            'id_academia' => $idAcademia,
            'tipo_asignacion' => $datos['tipo_asignacion'],
            'dorsal' => $datos['dorsal'],
            'posicion' => $datos['posicion']
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function eliminar(string $idAsignacion, string $idEquipo, string $idAcademia): bool
    {
        $sql = "DELETE FROM negocio.asignacion_jugador_equipo
                WHERE id = :id
                  AND id_equipo = :id_equipo
                  AND id_academia = :id_academia";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $idAsignacion,
            'id_equipo' => $idEquipo,
            'id_academia' => $idAcademia
        ]);

        return $stmt->rowCount() > 0;
    }
}

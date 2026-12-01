<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class AsignacionEntrenadorRepository
{
    public function __construct(private PDO $db) {}

    public function listarPorEquipoYTemporada(string $idEquipo, string $idTemporada, string $idAcademia): array
    {
        $sql = "SELECT aee.id, aee.id_academia, aee.id_usuario, aee.id_equipo, aee.id_temporada,
                       aee.rol_cuerpo_tecnico, aee.creado_en,
                       u.nombre, u.apellido, u.tipo_cedula, u.cedula,
                       u.nombre_usuario, u.correo, u.telefono, u.estado,
                       r.codigo AS rol_codigo, r.nombre AS rol_nombre
                FROM negocio.asignacion_entrenador_equipo aee
                INNER JOIN seguridad.usuario u
                    ON u.id = aee.id_usuario AND u.id_academia = aee.id_academia
                INNER JOIN seguridad.rol r ON r.id = u.id_rol
                WHERE aee.id_academia = :id_academia
                  AND aee.id_equipo = :id_equipo
                  AND aee.id_temporada = :id_temporada
                ORDER BY CASE aee.rol_cuerpo_tecnico
                             WHEN 'principal' THEN 1
                             WHEN 'asistente' THEN 2
                             WHEN 'preparador_fisico' THEN 3
                             WHEN 'entrenador_porteros' THEN 4
                             ELSE 5
                         END,
                         u.apellido ASC, u.nombre ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_equipo' => $idEquipo,
            'id_temporada' => $idTemporada
        ]);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function listarEquiposPorEntrenadorYTemporada(
        string $idUsuario,
        string $idTemporada,
        string $idAcademia
    ): array {
        $sql = "SELECT aee.id AS id_asignacion, aee.rol_cuerpo_tecnico, aee.id_temporada,
                       aee.creado_en AS asignado_en,
                       e.id, e.id_academia, e.id_categoria, e.nombre, e.genero, e.estado,
                       c.nombre AS categoria_nombre, c.modalidad AS categoria_modalidad,
                       c.anio_base AS categoria_anio_base,
                       t.nombre AS temporada_nombre, t.anio AS temporada_anio,
                       t.periodo AS temporada_periodo, t.es_activa AS temporada_es_activa,
                       (
                           SELECT COUNT(*)::INT
                           FROM negocio.asignacion_jugador_equipo aje
                           INNER JOIN negocio.jugador j
                               ON j.id = aje.id_jugador AND j.id_academia = aje.id_academia
                           WHERE aje.id_academia = aee.id_academia
                             AND aje.id_equipo = aee.id_equipo
                             AND aje.id_temporada = aee.id_temporada
                             AND j.eliminado_en IS NULL
                       ) AS total_jugadores
                FROM negocio.asignacion_entrenador_equipo aee
                INNER JOIN negocio.equipo e
                    ON e.id = aee.id_equipo AND e.id_academia = aee.id_academia
                INNER JOIN negocio.categoria c
                    ON c.id = e.id_categoria AND c.id_academia = e.id_academia
                INNER JOIN negocio.temporada t
                    ON t.id = aee.id_temporada AND t.id_academia = aee.id_academia
                WHERE aee.id_academia = :id_academia
                  AND aee.id_usuario = :id_usuario
                  AND aee.id_temporada = :id_temporada
                ORDER BY c.anio_base DESC NULLS LAST, c.nombre ASC, e.nombre ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_usuario' => $idUsuario,
            'id_temporada' => $idTemporada
        ]);

        $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);

        return array_map(function (array $fila): array {
            $fila['id_equipo'] = $fila['id'];
            $fila['temporada_es_activa'] = (bool)$fila['temporada_es_activa'];
            $fila['total_jugadores'] = (int)$fila['total_jugadores'];
            return $fila;
        }, $filas);
    }

    public function estaEntrenadorAsignadoAEquipo(
        string $idUsuario,
        string $idEquipo,
        string $idTemporada,
        string $idAcademia
    ): bool {
        $sql = "SELECT 1
                FROM negocio.asignacion_entrenador_equipo
                WHERE id_academia = :id_academia
                  AND id_usuario = :id_usuario
                  AND id_equipo = :id_equipo
                  AND id_temporada = :id_temporada
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_usuario' => $idUsuario,
            'id_equipo' => $idEquipo,
            'id_temporada' => $idTemporada
        ]);

        return $stmt->fetchColumn() !== false;
    }

    public function estaJugadorEnEquipoDeEntrenador(
        string $idUsuario,
        string $idJugador,
        string $idAcademia,
        ?string $idTemporada = null
    ): bool {
        $sql = "SELECT 1
                FROM negocio.asignacion_jugador_equipo aje
                INNER JOIN negocio.asignacion_entrenador_equipo aee
                    ON aee.id_academia = aje.id_academia
                   AND aee.id_equipo = aje.id_equipo
                   AND aee.id_temporada = aje.id_temporada
                WHERE aje.id_academia = :id_academia
                  AND aje.id_jugador = :id_jugador
                  AND aee.id_usuario = :id_usuario";

        $params = [
            'id_academia' => $idAcademia,
            'id_jugador' => $idJugador,
            'id_usuario' => $idUsuario
        ];

        if ($idTemporada !== null) {
            $sql .= " AND aje.id_temporada = :id_temporada";
            $params['id_temporada'] = $idTemporada;
        }

        $sql .= " LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return $stmt->fetchColumn() !== false;
    }

    public function buscarPorIdYEquipoYAcademia(string $idAsignacion, string $idEquipo, string $idAcademia): ?array
    {
        $sql = "SELECT id, id_academia, id_usuario, id_equipo, id_temporada,
                       rol_cuerpo_tecnico, creado_en
                FROM negocio.asignacion_entrenador_equipo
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

    public function buscarPorUsuarioEquipoTemporada(
        string $idUsuario,
        string $idEquipo,
        string $idTemporada,
        string $idAcademia
    ): ?array {
        $sql = "SELECT id, id_academia, id_usuario, id_equipo, id_temporada,
                       rol_cuerpo_tecnico, creado_en
                FROM negocio.asignacion_entrenador_equipo
                WHERE id_academia = :id_academia
                  AND id_usuario = :id_usuario
                  AND id_equipo = :id_equipo
                  AND id_temporada = :id_temporada
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_usuario' => $idUsuario,
            'id_equipo' => $idEquipo,
            'id_temporada' => $idTemporada
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.asignacion_entrenador_equipo (
                    id_academia, id_usuario, id_equipo, id_temporada, rol_cuerpo_tecnico
                ) VALUES (
                    :id_academia, :id_usuario, :id_equipo, :id_temporada, :rol_cuerpo_tecnico
                ) RETURNING id, id_academia, id_usuario, id_equipo, id_temporada,
                            rol_cuerpo_tecnico, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'id_usuario' => $datos['id_usuario'],
            'id_equipo' => $datos['id_equipo'],
            'id_temporada' => $datos['id_temporada'],
            'rol_cuerpo_tecnico' => $datos['rol_cuerpo_tecnico']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function actualizarRol(
        string $idAsignacion,
        string $idEquipo,
        string $idAcademia,
        string $rolCuerpoTecnico
    ): ?array {
        $sql = "UPDATE negocio.asignacion_entrenador_equipo
                SET rol_cuerpo_tecnico = :rol_cuerpo_tecnico
                WHERE id = :id
                  AND id_equipo = :id_equipo
                  AND id_academia = :id_academia
                RETURNING id, id_academia, id_usuario, id_equipo, id_temporada,
                          rol_cuerpo_tecnico, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $idAsignacion,
            'id_equipo' => $idEquipo,
            'id_academia' => $idAcademia,
            'rol_cuerpo_tecnico' => $rolCuerpoTecnico
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function eliminar(string $idAsignacion, string $idEquipo, string $idAcademia): bool
    {
        $sql = "DELETE FROM negocio.asignacion_entrenador_equipo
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

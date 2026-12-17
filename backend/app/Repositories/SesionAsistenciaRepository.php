<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class SesionAsistenciaRepository
{
    public function __construct(private PDO $db) {}

    public function buscarPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT sa.id, sa.id_academia, sa.id_equipo, sa.id_temporada,
                       sa.fecha, sa.hora_inicio, sa.lugar, sa.observaciones,
                       sa.id_usuario_creador, sa.creado_en, sa.sincronizado_en,
                       e.nombre AS equipo_nombre, e.genero AS equipo_genero,
                       c.nombre AS categoria_nombre, c.modalidad AS categoria_modalidad,
                       t.nombre AS temporada_nombre,
                       u.nombre AS creador_nombre, u.apellido AS creador_apellido
                FROM negocio.sesion_asistencia sa
                INNER JOIN negocio.equipo e
                    ON e.id = sa.id_equipo AND e.id_academia = sa.id_academia
                INNER JOIN negocio.categoria c
                    ON c.id = e.id_categoria AND c.id_academia = e.id_academia
                INNER JOIN negocio.temporada t
                    ON t.id = sa.id_temporada AND t.id_academia = sa.id_academia
                INNER JOIN seguridad.usuario u
                    ON u.id = sa.id_usuario_creador
                WHERE sa.id = :id
                  AND sa.id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function buscarPorEquipoFechaYAcademia(string $idEquipo, string $fecha, string $idAcademia): ?array
    {
        $sql = "SELECT id, id_academia, id_equipo, id_temporada,
                       fecha, hora_inicio, lugar, observaciones,
                       id_usuario_creador, creado_en, sincronizado_en
                FROM negocio.sesion_asistencia
                WHERE id_academia = :id_academia
                  AND id_equipo = :id_equipo
                  AND fecha = :fecha
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_equipo' => $idEquipo,
            'fecha' => $fecha
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function listarPorAcademia(
        string $idAcademia,
        ?string $idEquipo = null,
        ?string $idTemporada = null,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null,
        ?string $idEntrenadorFiltro = null
    ): array {
        $sql = "SELECT sa.id, sa.id_academia, sa.id_equipo, sa.id_temporada,
                       sa.fecha, sa.hora_inicio, sa.lugar, sa.observaciones,
                       sa.id_usuario_creador, sa.creado_en, sa.sincronizado_en,
                       e.nombre AS equipo_nombre, e.genero AS equipo_genero,
                       c.nombre AS categoria_nombre, c.modalidad AS categoria_modalidad,
                       t.nombre AS temporada_nombre,
                       u.nombre AS creador_nombre, u.apellido AS creador_apellido,
                       COUNT(ra.id)::INT AS total_registros,
                       COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'asistio')::INT AS total_asistio,
                       COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'no_asistio')::INT AS total_no_asistio,
                       COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'justificado')::INT AS total_justificado
                FROM negocio.sesion_asistencia sa
                INNER JOIN negocio.equipo e
                    ON e.id = sa.id_equipo AND e.id_academia = sa.id_academia
                INNER JOIN negocio.categoria c
                    ON c.id = e.id_categoria AND c.id_academia = e.id_academia
                INNER JOIN negocio.temporada t
                    ON t.id = sa.id_temporada AND t.id_academia = sa.id_academia
                INNER JOIN seguridad.usuario u
                    ON u.id = sa.id_usuario_creador
                LEFT JOIN negocio.registro_asistencia ra
                    ON ra.id_sesion_asistencia = sa.id AND ra.id_academia = sa.id_academia
                WHERE sa.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($idEntrenadorFiltro !== null) {
            $sql .= " AND EXISTS (
                          SELECT 1
                          FROM negocio.asignacion_entrenador_equipo aee
                          WHERE aee.id_academia = sa.id_academia
                            AND aee.id_equipo = sa.id_equipo
                            AND aee.id_temporada = sa.id_temporada
                            AND aee.id_usuario = :id_entrenador
                      )";
            $params['id_entrenador'] = $idEntrenadorFiltro;
        }

        if ($idEquipo !== null && $idEquipo !== '') {
            $sql .= " AND sa.id_equipo = :id_equipo";
            $params['id_equipo'] = $idEquipo;
        }

        if ($idTemporada !== null && $idTemporada !== '') {
            $sql .= " AND sa.id_temporada = :id_temporada";
            $params['id_temporada'] = $idTemporada;
        }

        if ($fechaDesde !== null && $fechaDesde !== '') {
            $sql .= " AND sa.fecha >= :fecha_desde";
            $params['fecha_desde'] = $fechaDesde;
        }

        if ($fechaHasta !== null && $fechaHasta !== '') {
            $sql .= " AND sa.fecha <= :fecha_hasta";
            $params['fecha_hasta'] = $fechaHasta;
        }

        $sql .= " GROUP BY sa.id, e.id, c.id, t.id, u.id
                  ORDER BY sa.fecha DESC, sa.creado_en DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);

        return array_map(static function (array $fila): array {
            $fila['total_registros'] = (int)$fila['total_registros'];
            $fila['total_asistio'] = (int)$fila['total_asistio'];
            $fila['total_no_asistio'] = (int)$fila['total_no_asistio'];
            $fila['total_justificado'] = (int)$fila['total_justificado'];
            return $fila;
        }, $filas);
    }

    public function crear(array $datos): array
    {
        if (!empty($datos['id'])) {
            $sql = "INSERT INTO negocio.sesion_asistencia (
                        id, id_academia, id_equipo, id_temporada,
                        fecha, hora_inicio, lugar, observaciones, id_usuario_creador, sincronizado_en
                    ) VALUES (
                        :id, :id_academia, :id_equipo, :id_temporada,
                        :fecha, :hora_inicio, :lugar, :observaciones, :id_usuario_creador, CURRENT_TIMESTAMP
                    ) RETURNING id, id_academia, id_equipo, id_temporada,
                                fecha, hora_inicio, lugar, observaciones,
                                id_usuario_creador, creado_en, sincronizado_en";

            $params = [
                'id' => $datos['id'],
                'id_academia' => $datos['id_academia'],
                'id_equipo' => $datos['id_equipo'],
                'id_temporada' => $datos['id_temporada'],
                'fecha' => $datos['fecha'],
                'hora_inicio' => $datos['hora_inicio'],
                'lugar' => $datos['lugar'],
                'observaciones' => $datos['observaciones'],
                'id_usuario_creador' => $datos['id_usuario_creador']
            ];
        } else {
            $sql = "INSERT INTO negocio.sesion_asistencia (
                        id_academia, id_equipo, id_temporada,
                        fecha, hora_inicio, lugar, observaciones, id_usuario_creador, sincronizado_en
                    ) VALUES (
                        :id_academia, :id_equipo, :id_temporada,
                        :fecha, :hora_inicio, :lugar, :observaciones, :id_usuario_creador, CURRENT_TIMESTAMP
                    ) RETURNING id, id_academia, id_equipo, id_temporada,
                                fecha, hora_inicio, lugar, observaciones,
                                id_usuario_creador, creado_en, sincronizado_en";

            $params = [
                'id_academia' => $datos['id_academia'],
                'id_equipo' => $datos['id_equipo'],
                'id_temporada' => $datos['id_temporada'],
                'fecha' => $datos['fecha'],
                'hora_inicio' => $datos['hora_inicio'],
                'lugar' => $datos['lugar'],
                'observaciones' => $datos['observaciones'],
                'id_usuario_creador' => $datos['id_usuario_creador']
            ];
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function upsertPorId(array $datos): array
    {
        $sql = "INSERT INTO negocio.sesion_asistencia (
                    id, id_academia, id_equipo, id_temporada,
                    fecha, hora_inicio, lugar, observaciones, id_usuario_creador, sincronizado_en
                ) VALUES (
                    :id, :id_academia, :id_equipo, :id_temporada,
                    :fecha, :hora_inicio, :lugar, :observaciones, :id_usuario_creador, CURRENT_TIMESTAMP
                )
                ON CONFLICT (id) DO UPDATE SET
                    hora_inicio = EXCLUDED.hora_inicio,
                    lugar = EXCLUDED.lugar,
                    observaciones = EXCLUDED.observaciones,
                    sincronizado_en = CURRENT_TIMESTAMP
                RETURNING id, id_academia, id_equipo, id_temporada,
                          fecha, hora_inicio, lugar, observaciones,
                          id_usuario_creador, creado_en, sincronizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $datos['id'],
            'id_academia' => $datos['id_academia'],
            'id_equipo' => $datos['id_equipo'],
            'id_temporada' => $datos['id_temporada'],
            'fecha' => $datos['fecha'],
            'hora_inicio' => $datos['hora_inicio'],
            'lugar' => $datos['lugar'],
            'observaciones' => $datos['observaciones'],
            'id_usuario_creador' => $datos['id_usuario_creador']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function actualizarMetadatos(string $id, string $idAcademia, array $datos): ?array
    {
        $sql = "UPDATE negocio.sesion_asistencia
                SET hora_inicio = :hora_inicio,
                    lugar = :lugar,
                    observaciones = :observaciones,
                    sincronizado_en = CURRENT_TIMESTAMP
                WHERE id = :id
                  AND id_academia = :id_academia
                RETURNING id, id_academia, id_equipo, id_temporada,
                          fecha, hora_inicio, lugar, observaciones,
                          id_usuario_creador, creado_en, sincronizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'hora_inicio' => $datos['hora_inicio'],
            'lugar' => $datos['lugar'],
            'observaciones' => $datos['observaciones']
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function marcarSincronizada(string $id, string $idAcademia): ?string
    {
        $sql = "UPDATE negocio.sesion_asistencia
                SET sincronizado_en = CURRENT_TIMESTAMP
                WHERE id = :id
                  AND id_academia = :id_academia
                RETURNING sincronizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $valor = $stmt->fetchColumn();
        return $valor !== false ? (string)$valor : null;
    }

    public function obtenerResumenPorAcademia(
        string $idAcademia,
        ?string $idEquipo = null,
        ?string $idTemporada = null,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null,
        ?string $idEntrenadorFiltro = null
    ): array {
        $sql = "SELECT COUNT(DISTINCT sa.id)::INT AS total_sesiones,
                       COUNT(ra.id)::INT AS total_registros,
                       COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'asistio')::INT AS total_asistio,
                       COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'no_asistio')::INT AS total_no_asistio,
                       COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'justificado')::INT AS total_justificado
                FROM negocio.sesion_asistencia sa
                LEFT JOIN negocio.registro_asistencia ra
                    ON ra.id_sesion_asistencia = sa.id AND ra.id_academia = sa.id_academia
                WHERE sa.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($idEntrenadorFiltro !== null) {
            $sql .= " AND EXISTS (
                          SELECT 1
                          FROM negocio.asignacion_entrenador_equipo aee
                          WHERE aee.id_academia = sa.id_academia
                            AND aee.id_equipo = sa.id_equipo
                            AND aee.id_temporada = sa.id_temporada
                            AND aee.id_usuario = :id_entrenador
                      )";
            $params['id_entrenador'] = $idEntrenadorFiltro;
        }

        if ($idEquipo !== null && $idEquipo !== '') {
            $sql .= " AND sa.id_equipo = :id_equipo";
            $params['id_equipo'] = $idEquipo;
        }

        if ($idTemporada !== null && $idTemporada !== '') {
            $sql .= " AND sa.id_temporada = :id_temporada";
            $params['id_temporada'] = $idTemporada;
        }

        if ($fechaDesde !== null && $fechaDesde !== '') {
            $sql .= " AND sa.fecha >= :fecha_desde";
            $params['fecha_desde'] = $fechaDesde;
        }

        if ($fechaHasta !== null && $fechaHasta !== '') {
            $sql .= " AND sa.fecha <= :fecha_hasta";
            $params['fecha_hasta'] = $fechaHasta;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $fila = $stmt->fetch(PDO::FETCH_ASSOC) ?: [];

        $totalRegistros = (int)($fila['total_registros'] ?? 0);
        $totalAsistio = (int)($fila['total_asistio'] ?? 0);
        $porcentaje = $totalRegistros > 0
            ? round(($totalAsistio / $totalRegistros) * 100, 1)
            : 0.0;

        return [
            'total_sesiones' => (int)($fila['total_sesiones'] ?? 0),
            'total_registros' => $totalRegistros,
            'total_asistio' => $totalAsistio,
            'total_no_asistio' => (int)($fila['total_no_asistio'] ?? 0),
            'total_justificado' => (int)($fila['total_justificado'] ?? 0),
            'porcentaje_asistencia' => $porcentaje
        ];
    }
}

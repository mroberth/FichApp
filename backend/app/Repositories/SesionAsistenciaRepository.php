<?php

declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;
use PDO;

/**
 * Repositorio para operaciones PDO sobre negocio.sesion_asistencia.
 */
class SesionAsistenciaRepository
{
    /**
     * Lista sesiones de asistencia con conteos rápidos por estado.
     * Si se indica $idEntrenadorRestringido, filtra solo equipos asignados al entrenador.
     */
    public function listar(string $idAcademia, array $filtros = [], ?string $idEntrenadorRestringido = null): array
    {
        $pdo = Database::conexion();

        $sql = "
            SELECT
                s.id,
                s.id_academia,
                s.id_equipo,
                e.nombre AS equipo_nombre,
                s.id_temporada,
                t.nombre AS temporada_nombre,
                s.fecha,
                s.hora_inicio,
                s.lugar,
                s.observaciones,
                s.id_usuario_creador,
                s.creado_en,
                s.sincronizado_en,
                COUNT(r.id) FILTER (WHERE r.estado_asistencia = 'asistio') AS total_asistio,
                COUNT(r.id) FILTER (WHERE r.estado_asistencia = 'no_asistio') AS total_no_asistio,
                COUNT(r.id) FILTER (WHERE r.estado_asistencia = 'justificado') AS total_justificado,
                COUNT(r.id) AS total_registros
            FROM negocio.sesion_asistencia s
            INNER JOIN negocio.equipo e
                ON e.id = s.id_equipo AND e.id_academia = s.id_academia
            INNER JOIN negocio.temporada t
                ON t.id = s.id_temporada AND t.id_academia = s.id_academia
            LEFT JOIN negocio.registro_asistencia r
                ON r.id_sesion_asistencia = s.id AND r.id_academia = s.id_academia
        ";

        $condiciones = ['s.id_academia = :id_academia'];
        $parametros = ['id_academia' => $idAcademia];

        if ($idEntrenadorRestringido !== null) {
            $sql .= "
                INNER JOIN negocio.asignacion_entrenador_equipo aee
                    ON aee.id_equipo = s.id_equipo
                    AND aee.id_temporada = s.id_temporada
                    AND aee.id_academia = s.id_academia
                    AND aee.id_usuario = :id_entrenador
            ";
            $parametros['id_entrenador'] = $idEntrenadorRestringido;
        }

        if (!empty($filtros['id_equipo'])) {
            $condiciones[] = 's.id_equipo = :id_equipo';
            $parametros['id_equipo'] = $filtros['id_equipo'];
        }

        if (!empty($filtros['id_temporada'])) {
            $condiciones[] = 's.id_temporada = :id_temporada';
            $parametros['id_temporada'] = $filtros['id_temporada'];
        }

        if (!empty($filtros['fecha_desde'])) {
            $condiciones[] = 's.fecha >= :fecha_desde';
            $parametros['fecha_desde'] = $filtros['fecha_desde'];
        }

        if (!empty($filtros['fecha_hasta'])) {
            $condiciones[] = 's.fecha <= :fecha_hasta';
            $parametros['fecha_hasta'] = $filtros['fecha_hasta'];
        }

        $sql .= ' WHERE ' . implode(' AND ', $condiciones);
        $sql .= '
            GROUP BY
                s.id, s.id_academia, s.id_equipo, e.nombre,
                s.id_temporada, t.nombre, s.fecha, s.hora_inicio,
                s.lugar, s.observaciones, s.id_usuario_creador,
                s.creado_en, s.sincronizado_en
            ORDER BY s.fecha DESC, s.creado_en DESC
        ';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($parametros);

        $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($filas as &$fila) {
            $fila['total_asistio'] = (int) $fila['total_asistio'];
            $fila['total_no_asistio'] = (int) $fila['total_no_asistio'];
            $fila['total_justificado'] = (int) $fila['total_justificado'];
            $fila['total_registros'] = (int) $fila['total_registros'];
        }

        return $filas;
    }

    public function obtenerPorId(string $idAcademia, string $idSesion): ?array
    {
        $pdo = Database::conexion();
        $stmt = $pdo->prepare("
            SELECT
                s.id,
                s.id_academia,
                s.id_equipo,
                e.nombre AS equipo_nombre,
                s.id_temporada,
                t.nombre AS temporada_nombre,
                s.fecha,
                s.hora_inicio,
                s.lugar,
                s.observaciones,
                s.id_usuario_creador,
                s.creado_en,
                s.sincronizado_en
            FROM negocio.sesion_asistencia s
            INNER JOIN negocio.equipo e
                ON e.id = s.id_equipo AND e.id_academia = s.id_academia
            INNER JOIN negocio.temporada t
                ON t.id = s.id_temporada AND t.id_academia = s.id_academia
            WHERE s.id_academia = :id_academia
              AND s.id = :id
            LIMIT 1
        ");
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id' => $idSesion,
        ]);

        $fila = $stmt->fetch(PDO::FETCH_ASSOC);
        return $fila !== false ? $fila : null;
    }

    public function obtenerPorEquipoYFecha(string $idAcademia, string $idEquipo, string $fecha): ?array
    {
        $pdo = Database::conexion();
        $stmt = $pdo->prepare("
            SELECT id, id_academia, id_equipo, id_temporada, fecha, hora_inicio, lugar, observaciones, id_usuario_creador, creado_en, sincronizado_en
            FROM negocio.sesion_asistencia
            WHERE id_academia = :id_academia
              AND id_equipo = :id_equipo
              AND fecha = :fecha
            LIMIT 1
        ");
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_equipo' => $idEquipo,
            'fecha' => $fecha,
        ]);

        $fila = $stmt->fetch(PDO::FETCH_ASSOC);
        return $fila !== false ? $fila : null;
    }

    public function crear(array $datos): array
    {
        $pdo = Database::conexion();

        $tieneId = !empty($datos['id']);
        $columnas = $tieneId
            ? 'id, id_academia, id_equipo, id_temporada, fecha, hora_inicio, lugar, observaciones, id_usuario_creador'
            : 'id_academia, id_equipo, id_temporada, fecha, hora_inicio, lugar, observaciones, id_usuario_creador';

        $valores = $tieneId
            ? ':id, :id_academia, :id_equipo, :id_temporada, :fecha, :hora_inicio, :lugar, :observaciones, :id_usuario_creador'
            : ':id_academia, :id_equipo, :id_temporada, :fecha, :hora_inicio, :lugar, :observaciones, :id_usuario_creador';

        $stmt = $pdo->prepare("
            INSERT INTO negocio.sesion_asistencia ({$columnas})
            VALUES ({$valores})
            RETURNING id, id_academia, id_equipo, id_temporada, fecha, hora_inicio, lugar, observaciones, id_usuario_creador, creado_en, sincronizado_en
        ");

        $params = [
            'id_academia' => $datos['id_academia'],
            'id_equipo' => $datos['id_equipo'],
            'id_temporada' => $datos['id_temporada'],
            'fecha' => $datos['fecha'],
            'hora_inicio' => $datos['hora_inicio'],
            'lugar' => $datos['lugar'],
            'observaciones' => $datos['observaciones'],
            'id_usuario_creador' => $datos['id_usuario_creador'],
        ];

        if ($tieneId) {
            $params['id'] = $datos['id'];
        }

        $stmt->execute($params);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    /**
     * UPSERT idempotente por UUID para sincronización Offline-First (RF-ASI-03).
     * Si ya existe una sesión para (id_academia, id_equipo, fecha) con otro UUID,
     * resuelve de forma segura actualizando la sesión existente y retornando su fila canónica.
     */
    public function upsertSincronizacion(array $datos): array
    {
        $pdo = Database::conexion();

        $existentePorFecha = $this->obtenerPorEquipoYFecha(
            $datos['id_academia'],
            $datos['id_equipo'],
            $datos['fecha']
        );

        if ($existentePorFecha !== null && $existentePorFecha['id'] !== $datos['id']) {
            $stmt = $pdo->prepare("
                UPDATE negocio.sesion_asistencia
                SET hora_inicio = COALESCE(:hora_inicio, hora_inicio),
                    lugar = COALESCE(:lugar, lugar),
                    observaciones = COALESCE(:observaciones, observaciones),
                    sincronizado_en = CURRENT_TIMESTAMP
                WHERE id = :id_existente
                  AND id_academia = :id_academia
                RETURNING id, id_academia, id_equipo, id_temporada, fecha, hora_inicio, lugar, observaciones, id_usuario_creador, creado_en, sincronizado_en
            ");
            $stmt->execute([
                'hora_inicio' => $datos['hora_inicio'],
                'lugar' => $datos['lugar'],
                'observaciones' => $datos['observaciones'],
                'id_existente' => $existentePorFecha['id'],
                'id_academia' => $datos['id_academia'],
            ]);
            return $stmt->fetch(PDO::FETCH_ASSOC);
        }

        $stmt = $pdo->prepare("
            INSERT INTO negocio.sesion_asistencia (
                id, id_academia, id_equipo, id_temporada, fecha,
                hora_inicio, lugar, observaciones, id_usuario_creador, sincronizado_en
            ) VALUES (
                :id, :id_academia, :id_equipo, :id_temporada, :fecha,
                :hora_inicio, :lugar, :observaciones, :id_usuario_creador, CURRENT_TIMESTAMP
            )
            ON CONFLICT (id) DO UPDATE SET
                hora_inicio = EXCLUDED.hora_inicio,
                lugar = EXCLUDED.lugar,
                observaciones = EXCLUDED.observaciones,
                sincronizado_en = CURRENT_TIMESTAMP
            RETURNING id, id_academia, id_equipo, id_temporada, fecha, hora_inicio, lugar, observaciones, id_usuario_creador, creado_en, sincronizado_en
        ");

        $stmt->execute([
            'id' => $datos['id'],
            'id_academia' => $datos['id_academia'],
            'id_equipo' => $datos['id_equipo'],
            'id_temporada' => $datos['id_temporada'],
            'fecha' => $datos['fecha'],
            'hora_inicio' => $datos['hora_inicio'],
            'lugar' => $datos['lugar'],
            'observaciones' => $datos['observaciones'],
            'id_usuario_creador' => $datos['id_usuario_creador'],
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
}

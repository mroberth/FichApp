<?php

declare(strict_types=1);

namespace App\Repositories;

use App\DTOs\ConsultarReporteAsistenciaDTO;
use PDO;

class ReporteAsistenciaRepository
{
    public function __construct(private PDO $db) {}

    public function obtenerResumenGeneral(string $idAcademia, ConsultarReporteAsistenciaDTO $filtros): array
    {
        [$condiciones, $params] = $this->construirFiltrosSesionYRegistro($idAcademia, $filtros);

        $sql = "SELECT
                    COUNT(DISTINCT sa.id)::INT AS total_sesiones,
                    COUNT(ra.id)::INT AS total_registros,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'asistio')::INT AS total_asistio,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'no_asistio')::INT AS total_no_asistio,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'justificado')::INT AS total_justificado,
                    COUNT(DISTINCT ra.id_jugador)::INT AS atletas_evaluados,
                    COUNT(DISTINCT sa.id_equipo)::INT AS equipos_con_sesiones,
                    COUNT(DISTINCT sa.id_usuario_creador)::INT AS entrenadores_activos
                FROM negocio.sesion_asistencia sa
                INNER JOIN negocio.equipo e
                    ON e.id = sa.id_equipo AND e.id_academia = sa.id_academia
                INNER JOIN negocio.categoria c
                    ON c.id = e.id_categoria AND c.id_academia = e.id_academia
                LEFT JOIN negocio.registro_asistencia ra
                    ON ra.id_sesion_asistencia = sa.id AND ra.id_academia = sa.id_academia
                WHERE {$condiciones}";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $fila = $stmt->fetch(PDO::FETCH_ASSOC) ?: [];

        return [
            'total_sesiones' => (int)($fila['total_sesiones'] ?? 0),
            'total_registros' => (int)($fila['total_registros'] ?? 0),
            'total_asistio' => (int)($fila['total_asistio'] ?? 0),
            'total_no_asistio' => (int)($fila['total_no_asistio'] ?? 0),
            'total_justificado' => (int)($fila['total_justificado'] ?? 0),
            'atletas_evaluados' => (int)($fila['atletas_evaluados'] ?? 0),
            'equipos_con_sesiones' => (int)($fila['equipos_con_sesiones'] ?? 0),
            'entrenadores_activos' => (int)($fila['entrenadores_activos'] ?? 0),
        ];
    }

    public function obtenerPorEquipo(string $idAcademia, ConsultarReporteAsistenciaDTO $filtros): array
    {
        [$condiciones, $params] = $this->construirFiltrosSesionYRegistro($idAcademia, $filtros);

        $sql = "SELECT
                    e.id AS id_equipo,
                    e.nombre AS equipo_nombre,
                    c.nombre AS categoria_nombre,
                    c.modalidad AS categoria_modalidad,
                    COUNT(DISTINCT sa.id)::INT AS total_sesiones,
                    COUNT(ra.id)::INT AS total_registros,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'asistio')::INT AS total_asistio,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'no_asistio')::INT AS total_no_asistio,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'justificado')::INT AS total_justificado
                FROM negocio.sesion_asistencia sa
                INNER JOIN negocio.equipo e
                    ON e.id = sa.id_equipo AND e.id_academia = sa.id_academia
                INNER JOIN negocio.categoria c
                    ON c.id = e.id_categoria AND c.id_academia = e.id_academia
                LEFT JOIN negocio.registro_asistencia ra
                    ON ra.id_sesion_asistencia = sa.id AND ra.id_academia = sa.id_academia
                WHERE {$condiciones}
                GROUP BY e.id, c.id
                ORDER BY e.nombre ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return array_map(static function (array $fila): array {
            return [
                'id_equipo' => (string)$fila['id_equipo'],
                'equipo_nombre' => (string)$fila['equipo_nombre'],
                'categoria_nombre' => (string)$fila['categoria_nombre'],
                'categoria_modalidad' => (string)$fila['categoria_modalidad'],
                'total_sesiones' => (int)$fila['total_sesiones'],
                'total_registros' => (int)$fila['total_registros'],
                'total_asistio' => (int)$fila['total_asistio'],
                'total_no_asistio' => (int)$fila['total_no_asistio'],
                'total_justificado' => (int)$fila['total_justificado'],
            ];
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    public function obtenerPorEntrenador(string $idAcademia, ConsultarReporteAsistenciaDTO $filtros): array
    {
        [$condiciones, $params] = $this->construirFiltrosSesionYRegistro($idAcademia, $filtros);

        $sql = "SELECT
                    u.id AS id_entrenador,
                    u.nombre AS entrenador_nombre,
                    u.apellido AS entrenador_apellido,
                    COUNT(DISTINCT sa.id)::INT AS sesiones_impartidas,
                    COUNT(DISTINCT sa.id_equipo)::INT AS equipos_atendidos,
                    COUNT(ra.id)::INT AS total_registros,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'asistio')::INT AS total_asistio,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'no_asistio')::INT AS total_no_asistio,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'justificado')::INT AS total_justificado
                FROM negocio.sesion_asistencia sa
                INNER JOIN negocio.equipo e
                    ON e.id = sa.id_equipo AND e.id_academia = sa.id_academia
                INNER JOIN negocio.categoria c
                    ON c.id = e.id_categoria AND c.id_academia = e.id_academia
                INNER JOIN seguridad.usuario u
                    ON u.id = sa.id_usuario_creador
                LEFT JOIN negocio.registro_asistencia ra
                    ON ra.id_sesion_asistencia = sa.id AND ra.id_academia = sa.id_academia
                WHERE {$condiciones}
                GROUP BY u.id
                ORDER BY sesiones_impartidas DESC, u.apellido ASC, u.nombre ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return array_map(static function (array $fila): array {
            return [
                'id_entrenador' => (string)$fila['id_entrenador'],
                'entrenador_nombre' => (string)$fila['entrenador_nombre'],
                'entrenador_apellido' => (string)$fila['entrenador_apellido'],
                'sesiones_impartidas' => (int)$fila['sesiones_impartidas'],
                'equipos_atendidos' => (int)$fila['equipos_atendidos'],
                'total_registros' => (int)$fila['total_registros'],
                'total_asistio' => (int)$fila['total_asistio'],
                'total_no_asistio' => (int)$fila['total_no_asistio'],
                'total_justificado' => (int)$fila['total_justificado'],
            ];
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    public function obtenerPorAtleta(
        string $idAcademia,
        ConsultarReporteAsistenciaDTO $filtros,
        int $limite = 40
    ): array {
        [$condiciones, $params] = $this->construirFiltrosSesionYRegistro($idAcademia, $filtros, true);
        $limiteSeguro = max(1, min(100, $limite));

        $sql = "SELECT
                    j.id AS id_jugador,
                    j.nombre AS jugador_nombre,
                    j.apellido AS jugador_apellido,
                    COUNT(ra.id)::INT AS total_registros,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'asistio')::INT AS total_asistio,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'no_asistio')::INT AS total_no_asistio,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'justificado')::INT AS total_justificado,
                    MAX(sa.fecha) FILTER (WHERE ra.estado_asistencia = 'no_asistio') AS ultima_falta,
                    eq_ref.equipo_nombre,
                    rep.representante_nombre,
                    rep.representante_telefono
                FROM negocio.sesion_asistencia sa
                INNER JOIN negocio.equipo e
                    ON e.id = sa.id_equipo AND e.id_academia = sa.id_academia
                INNER JOIN negocio.categoria c
                    ON c.id = e.id_categoria AND c.id_academia = e.id_academia
                INNER JOIN negocio.registro_asistencia ra
                    ON ra.id_sesion_asistencia = sa.id AND ra.id_academia = sa.id_academia
                INNER JOIN negocio.jugador j
                    ON j.id = ra.id_jugador AND j.id_academia = ra.id_academia
                LEFT JOIN LATERAL (
                    SELECT e2.nombre AS equipo_nombre
                    FROM negocio.sesion_asistencia sa2
                    INNER JOIN negocio.registro_asistencia ra2
                        ON ra2.id_sesion_asistencia = sa2.id AND ra2.id_academia = sa2.id_academia
                    INNER JOIN negocio.equipo e2
                        ON e2.id = sa2.id_equipo AND e2.id_academia = sa2.id_academia
                    WHERE sa2.id_academia = j.id_academia
                      AND ra2.id_jugador = j.id
                    ORDER BY sa2.fecha DESC
                    LIMIT 1
                ) eq_ref ON TRUE
                LEFT JOIN LATERAL (
                    SELECT CONCAT(r.nombre, ' ', r.apellido) AS representante_nombre,
                           r.telefono AS representante_telefono
                    FROM negocio.jugador_representante jr
                    INNER JOIN negocio.representante r
                        ON r.id = jr.id_representante AND r.id_academia = jr.id_academia
                    WHERE jr.id_academia = j.id_academia
                      AND jr.id_jugador = j.id
                    ORDER BY jr.es_contacto_principal DESC, jr.creado_en ASC
                    LIMIT 1
                ) rep ON TRUE
                WHERE {$condiciones}
                  AND j.eliminado_en IS NULL
                GROUP BY j.id, eq_ref.equipo_nombre, rep.representante_nombre, rep.representante_telefono
                ORDER BY
                    total_no_asistio DESC,
                    (COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'asistio')::FLOAT / GREATEST(1, COUNT(ra.id))) ASC,
                    j.apellido ASC,
                    j.nombre ASC
                LIMIT :limite";

        $stmt = $this->db->prepare($sql);
        foreach ($params as $clave => $valor) {
            $stmt->bindValue($clave, $valor);
        }
        $stmt->bindValue('limite', $limiteSeguro, PDO::PARAM_INT);
        $stmt->execute();

        return array_map(static function (array $fila): array {
            return [
                'id_jugador' => (string)$fila['id_jugador'],
                'jugador_nombre' => (string)$fila['jugador_nombre'],
                'jugador_apellido' => (string)$fila['jugador_apellido'],
                'equipo_nombre' => $fila['equipo_nombre'] !== null ? (string)$fila['equipo_nombre'] : null,
                'total_registros' => (int)$fila['total_registros'],
                'total_asistio' => (int)$fila['total_asistio'],
                'total_no_asistio' => (int)$fila['total_no_asistio'],
                'total_justificado' => (int)$fila['total_justificado'],
                'ultima_falta' => $fila['ultima_falta'] !== null ? (string)$fila['ultima_falta'] : null,
                'representante_nombre' => $fila['representante_nombre'] !== null ? (string)$fila['representante_nombre'] : null,
                'representante_telefono' => $fila['representante_telefono'] !== null ? (string)$fila['representante_telefono'] : null,
            ];
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    public function obtenerTendencia(string $idAcademia, ConsultarReporteAsistenciaDTO $filtros): array
    {
        [$condiciones, $params] = $this->construirFiltrosSesionYRegistro($idAcademia, $filtros);
        $unidad = $filtros->agrupacion === 'mensual' ? 'month' : 'week';
        $formato = $filtros->agrupacion === 'mensual' ? 'YYYY-MM' : 'IYYY-"S"IW';

        $sql = "SELECT
                    date_trunc('{$unidad}', sa.fecha)::date AS periodo_inicio,
                    TO_CHAR(date_trunc('{$unidad}', sa.fecha)::date, '{$formato}') AS periodo,
                    COUNT(DISTINCT sa.id)::INT AS total_sesiones,
                    COUNT(ra.id)::INT AS total_registros,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'asistio')::INT AS total_asistio,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'no_asistio')::INT AS total_no_asistio,
                    COUNT(ra.id) FILTER (WHERE ra.estado_asistencia = 'justificado')::INT AS total_justificado
                FROM negocio.sesion_asistencia sa
                INNER JOIN negocio.equipo e
                    ON e.id = sa.id_equipo AND e.id_academia = sa.id_academia
                INNER JOIN negocio.categoria c
                    ON c.id = e.id_categoria AND c.id_academia = e.id_academia
                LEFT JOIN negocio.registro_asistencia ra
                    ON ra.id_sesion_asistencia = sa.id AND ra.id_academia = sa.id_academia
                WHERE {$condiciones}
                GROUP BY 1, 2
                ORDER BY 1 ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return array_map(static function (array $fila): array {
            return [
                'periodo' => (string)$fila['periodo'],
                'periodo_inicio' => (string)$fila['periodo_inicio'],
                'total_sesiones' => (int)$fila['total_sesiones'],
                'total_registros' => (int)$fila['total_registros'],
                'total_asistio' => (int)$fila['total_asistio'],
                'total_no_asistio' => (int)$fila['total_no_asistio'],
                'total_justificado' => (int)$fila['total_justificado'],
            ];
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    /**
     * @return array{0: string, 1: array<string, string>}
     */
    private function construirFiltrosSesionYRegistro(
        string $idAcademia,
        ConsultarReporteAsistenciaDTO $filtros,
        bool $incluirEstadoEnWhere = true
    ): array {
        $clausulas = [
            'sa.id_academia = :id_academia',
            'sa.fecha BETWEEN :fecha_desde AND :fecha_hasta',
        ];
        $params = [
            'id_academia' => $idAcademia,
            'fecha_desde' => $filtros->fechaDesde,
            'fecha_hasta' => $filtros->fechaHasta,
        ];

        if ($filtros->idTemporada !== null) {
            $clausulas[] = 'sa.id_temporada = :id_temporada';
            $params['id_temporada'] = $filtros->idTemporada;
        }

        if ($filtros->idCategoria !== null) {
            $clausulas[] = 'e.id_categoria = :id_categoria';
            $params['id_categoria'] = $filtros->idCategoria;
        }

        if ($filtros->idEquipo !== null) {
            $clausulas[] = 'sa.id_equipo = :id_equipo';
            $params['id_equipo'] = $filtros->idEquipo;
        }

        if ($filtros->idEntrenador !== null) {
            $clausulas[] = 'sa.id_usuario_creador = :id_entrenador';
            $params['id_entrenador'] = $filtros->idEntrenador;
        }

        if ($incluirEstadoEnWhere && $filtros->estado !== null) {
            $clausulas[] = 'ra.estado_asistencia = :estado_asistencia';
            $params['estado_asistencia'] = $filtros->estado;
        }

        return [implode(' AND ', $clausulas), $params];
    }
}

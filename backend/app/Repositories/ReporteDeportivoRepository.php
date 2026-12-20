<?php

declare(strict_types=1);

namespace App\Repositories;

use App\DTOs\ConsultarReporteDeportivoDTO;
use PDO;

class ReporteDeportivoRepository
{
    public function __construct(private PDO $db) {}

    public function obtenerTemporadaReferencia(string $idAcademia, ?string $idTemporada): ?array
    {
        if ($idTemporada !== null) {
            $sql = "SELECT id, nombre, anio, periodo, es_activa
                    FROM negocio.temporada
                    WHERE id = :id AND id_academia = :id_academia
                    LIMIT 1";
            $stmt = $this->db->prepare($sql);
            $stmt->execute(['id' => $idTemporada, 'id_academia' => $idAcademia]);
        } else {
            $sql = "SELECT id, nombre, anio, periodo, es_activa
                    FROM negocio.temporada
                    WHERE id_academia = :id_academia AND es_activa = TRUE
                    LIMIT 1";
            $stmt = $this->db->prepare($sql);
            $stmt->execute(['id_academia' => $idAcademia]);
        }

        $fila = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$fila) {
            return null;
        }

        $fila['es_activa'] = (bool)$fila['es_activa'];
        return $fila;
    }

    public function obtenerResumenAtletas(
        string $idAcademia,
        ConsultarReporteDeportivoDTO $filtros,
        ?string $idTemporadaRef
    ): array {
        [$whereSql, $params] = $this->construirFiltrosAtletas($idAcademia, $filtros, $idTemporadaRef);

        $sql = "WITH base_atletas AS (
                    SELECT DISTINCT j.id, j.genero, j.estado, f.id_jugador AS tiene_ficha,
                           f.fecha_certificado_medico,
                           EXISTS (
                               SELECT 1
                               FROM negocio.asignacion_jugador_equipo aje_ex
                               WHERE aje_ex.id_academia = j.id_academia
                                 AND aje_ex.id_jugador = j.id"
                                 . ($idTemporadaRef !== null ? " AND aje_ex.id_temporada = :id_temp_ex" : "") . "
                           ) AS asignado_plantel
                    FROM negocio.jugador j
                    LEFT JOIN negocio.ficha_medica f
                        ON f.id_jugador = j.id AND f.id_academia = j.id_academia
                    WHERE {$whereSql}
                )
                SELECT
                    COUNT(*)::INT AS total_atletas,
                    COUNT(*) FILTER (WHERE estado = 'activo')::INT AS activos,
                    COUNT(*) FILTER (WHERE estado = 'inactivo')::INT AS inactivos,
                    COUNT(*) FILTER (WHERE estado = 'retirado')::INT AS retirados,
                    COUNT(*) FILTER (WHERE genero = 'M')::INT AS masculinos,
                    COUNT(*) FILTER (WHERE genero = 'F')::INT AS femeninos,
                    COUNT(*) FILTER (WHERE asignado_plantel)::INT AS asignados_plantel,
                    COUNT(*) FILTER (WHERE NOT asignado_plantel)::INT AS sin_plantel,
                    COUNT(*) FILTER (WHERE tiene_ficha IS NULL)::INT AS med_sin_ficha,
                    COUNT(*) FILTER (WHERE tiene_ficha IS NOT NULL AND fecha_certificado_medico IS NULL)::INT AS med_sin_certificado,
                    COUNT(*) FILTER (WHERE fecha_certificado_medico IS NOT NULL AND fecha_certificado_medico < (CURRENT_DATE - INTERVAL '365 days')::date)::INT AS med_vencido,
                    COUNT(*) FILTER (WHERE fecha_certificado_medico IS NOT NULL AND fecha_certificado_medico BETWEEN (CURRENT_DATE - INTERVAL '365 days')::date AND (CURRENT_DATE - INTERVAL '335 days')::date)::INT AS med_por_vencer,
                    COUNT(*) FILTER (WHERE fecha_certificado_medico IS NOT NULL AND fecha_certificado_medico > (CURRENT_DATE - INTERVAL '335 days')::date)::INT AS med_vigente
                FROM base_atletas";

        if ($idTemporadaRef !== null) {
            $params['id_temp_ex'] = $idTemporadaRef;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $fila = $stmt->fetch(PDO::FETCH_ASSOC) ?: [];

        return [
            'total_atletas' => (int)($fila['total_atletas'] ?? 0),
            'activos' => (int)($fila['activos'] ?? 0),
            'inactivos' => (int)($fila['inactivos'] ?? 0),
            'retirados' => (int)($fila['retirados'] ?? 0),
            'masculinos' => (int)($fila['masculinos'] ?? 0),
            'femeninos' => (int)($fila['femeninos'] ?? 0),
            'asignados_plantel' => (int)($fila['asignados_plantel'] ?? 0),
            'sin_plantel' => (int)($fila['sin_plantel'] ?? 0),
            'med_sin_ficha' => (int)($fila['med_sin_ficha'] ?? 0),
            'med_sin_certificado' => (int)($fila['med_sin_certificado'] ?? 0),
            'med_vencido' => (int)($fila['med_vencido'] ?? 0),
            'med_por_vencer' => (int)($fila['med_por_vencer'] ?? 0),
            'med_vigente' => (int)($fila['med_vigente'] ?? 0),
        ];
    }

    public function obtenerDistribucionPorCategoria(
        string $idAcademia,
        ConsultarReporteDeportivoDTO $filtros,
        ?string $idTemporadaRef
    ): array {
        [$whereSql, $params] = $this->construirFiltrosAsignaciones($idAcademia, $filtros, $idTemporadaRef);

        $sql = "SELECT
                    c.id AS id_categoria,
                    c.nombre AS categoria_nombre,
                    c.modalidad,
                    c.anio_base,
                    COUNT(DISTINCT aje.id_jugador)::INT AS total_atletas,
                    COUNT(*) FILTER (WHERE aje.tipo_asignacion = 'base')::INT AS total_base,
                    COUNT(*) FILTER (WHERE aje.tipo_asignacion = 'refuerzo')::INT AS total_refuerzos,
                    COUNT(DISTINCT e.id)::INT AS total_equipos
                FROM negocio.asignacion_jugador_equipo aje
                INNER JOIN negocio.equipo e
                    ON e.id = aje.id_equipo AND e.id_academia = aje.id_academia
                INNER JOIN negocio.categoria c
                    ON c.id = e.id_categoria AND c.id_academia = e.id_academia
                INNER JOIN negocio.jugador j
                    ON j.id = aje.id_jugador AND j.id_academia = aje.id_academia
                LEFT JOIN negocio.ficha_medica f
                    ON f.id_jugador = j.id AND f.id_academia = j.id_academia
                WHERE {$whereSql}
                GROUP BY c.id
                ORDER BY c.anio_base DESC NULLS LAST, c.nombre ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return array_map(static function (array $fila): array {
            return [
                'id_categoria' => (string)$fila['id_categoria'],
                'categoria_nombre' => (string)$fila['categoria_nombre'],
                'modalidad' => (string)$fila['modalidad'],
                'anio_base' => $fila['anio_base'] !== null ? (int)$fila['anio_base'] : null,
                'total_atletas' => (int)$fila['total_atletas'],
                'total_base' => (int)$fila['total_base'],
                'total_refuerzos' => (int)$fila['total_refuerzos'],
                'total_equipos' => (int)$fila['total_equipos'],
            ];
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    public function obtenerDistribucionPorModalidad(
        string $idAcademia,
        ConsultarReporteDeportivoDTO $filtros,
        ?string $idTemporadaRef
    ): array {
        [$whereSql, $params] = $this->construirFiltrosAsignaciones($idAcademia, $filtros, $idTemporadaRef);

        $sql = "SELECT
                    c.modalidad,
                    COUNT(DISTINCT aje.id_jugador)::INT AS total_atletas,
                    COUNT(*) FILTER (WHERE aje.tipo_asignacion = 'base')::INT AS total_base,
                    COUNT(*) FILTER (WHERE aje.tipo_asignacion = 'refuerzo')::INT AS total_refuerzos,
                    COUNT(DISTINCT e.id)::INT AS total_equipos
                FROM negocio.asignacion_jugador_equipo aje
                INNER JOIN negocio.equipo e
                    ON e.id = aje.id_equipo AND e.id_academia = aje.id_academia
                INNER JOIN negocio.categoria c
                    ON c.id = e.id_categoria AND c.id_academia = e.id_academia
                INNER JOIN negocio.jugador j
                    ON j.id = aje.id_jugador AND j.id_academia = aje.id_academia
                LEFT JOIN negocio.ficha_medica f
                    ON f.id_jugador = j.id AND f.id_academia = j.id_academia
                WHERE {$whereSql}
                GROUP BY c.modalidad
                ORDER BY total_atletas DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return array_map(static function (array $fila): array {
            return [
                'modalidad' => (string)$fila['modalidad'],
                'total_atletas' => (int)$fila['total_atletas'],
                'total_base' => (int)$fila['total_base'],
                'total_refuerzos' => (int)$fila['total_refuerzos'],
                'total_equipos' => (int)$fila['total_equipos'],
            ];
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    public function obtenerOcupacionPlanteles(
        string $idAcademia,
        ConsultarReporteDeportivoDTO $filtros,
        ?string $idTemporadaRef
    ): array {
        [$whereSql, $params] = $this->construirFiltrosAsignaciones($idAcademia, $filtros, $idTemporadaRef);

        $sql = "SELECT
                    e.id AS id_equipo,
                    e.nombre AS equipo_nombre,
                    e.genero AS equipo_genero,
                    e.estado AS equipo_estado,
                    c.nombre AS categoria_nombre,
                    c.modalidad,
                    COUNT(*) FILTER (WHERE aje.tipo_asignacion = 'base')::INT AS total_base,
                    COUNT(*) FILTER (WHERE aje.tipo_asignacion = 'refuerzo')::INT AS total_refuerzos,
                    COUNT(DISTINCT aje.id_jugador)::INT AS total_atletas,
                    (
                        SELECT COUNT(*)::INT
                        FROM negocio.asignacion_entrenador_equipo aee
                        WHERE aee.id_academia = e.id_academia
                          AND aee.id_equipo = e.id"
                          . ($idTemporadaRef !== null ? " AND aee.id_temporada = :id_temp_ent" : "") . "
                    ) AS total_entrenadores
                FROM negocio.asignacion_jugador_equipo aje
                INNER JOIN negocio.equipo e
                    ON e.id = aje.id_equipo AND e.id_academia = aje.id_academia
                INNER JOIN negocio.categoria c
                    ON c.id = e.id_categoria AND c.id_academia = e.id_academia
                INNER JOIN negocio.jugador j
                    ON j.id = aje.id_jugador AND j.id_academia = aje.id_academia
                LEFT JOIN negocio.ficha_medica f
                    ON f.id_jugador = j.id AND f.id_academia = j.id_academia
                WHERE {$whereSql}
                GROUP BY e.id, c.id
                ORDER BY total_atletas DESC, e.nombre ASC";

        if ($idTemporadaRef !== null) {
            $params['id_temp_ent'] = $idTemporadaRef;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return array_map(static function (array $fila): array {
            return [
                'id_equipo' => (string)$fila['id_equipo'],
                'equipo_nombre' => (string)$fila['equipo_nombre'],
                'equipo_genero' => (string)$fila['equipo_genero'],
                'equipo_estado' => (string)$fila['equipo_estado'],
                'categoria_nombre' => (string)$fila['categoria_nombre'],
                'modalidad' => (string)$fila['modalidad'],
                'total_base' => (int)$fila['total_base'],
                'total_refuerzos' => (int)$fila['total_refuerzos'],
                'total_atletas' => (int)$fila['total_atletas'],
                'total_entrenadores' => (int)$fila['total_entrenadores'],
            ];
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    public function obtenerAlertasMedicas(
        string $idAcademia,
        ConsultarReporteDeportivoDTO $filtros,
        ?string $idTemporadaRef,
        int $limite = 25
    ): array {
        [$whereSql, $params] = $this->construirFiltrosAtletas($idAcademia, $filtros, $idTemporadaRef);
        $limiteSeguro = max(1, min(50, $limite));

        $sql = "SELECT
                    j.id AS id_jugador,
                    j.nombre AS jugador_nombre,
                    j.apellido AS jugador_apellido,
                    j.estado AS jugador_estado,
                    f.fecha_certificado_medico,
                    CASE
                        WHEN f.id_jugador IS NULL THEN 'sin_ficha'
                        WHEN f.fecha_certificado_medico IS NULL THEN 'sin_certificado'
                        WHEN f.fecha_certificado_medico < (CURRENT_DATE - INTERVAL '365 days')::date THEN 'vencido'
                        WHEN f.fecha_certificado_medico <= (CURRENT_DATE - INTERVAL '335 days')::date THEN 'por_vencer'
                        ELSE 'vigente'
                    END AS estado_medico,
                    eq_ref.equipo_nombre,
                    rep.representante_nombre,
                    rep.representante_telefono
                FROM negocio.jugador j
                LEFT JOIN negocio.ficha_medica f
                    ON f.id_jugador = j.id AND f.id_academia = j.id_academia
                LEFT JOIN LATERAL (
                    SELECT e.nombre AS equipo_nombre
                    FROM negocio.asignacion_jugador_equipo aje
                    INNER JOIN negocio.equipo e
                        ON e.id = aje.id_equipo AND e.id_academia = aje.id_academia
                    WHERE aje.id_academia = j.id_academia
                      AND aje.id_jugador = j.id
                      AND aje.tipo_asignacion = 'base'
                    ORDER BY aje.creado_en DESC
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
                WHERE {$whereSql}
                  AND (
                      f.id_jugador IS NULL
                      OR f.fecha_certificado_medico IS NULL
                      OR f.fecha_certificado_medico <= (CURRENT_DATE - INTERVAL '335 days')::date
                  )
                ORDER BY
                    CASE
                        WHEN f.id_jugador IS NULL THEN 1
                        WHEN f.fecha_certificado_medico < (CURRENT_DATE - INTERVAL '365 days')::date THEN 2
                        WHEN f.fecha_certificado_medico IS NULL THEN 3
                        ELSE 4
                    END ASC,
                    f.fecha_certificado_medico ASC NULLS FIRST,
                    j.apellido ASC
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
                'jugador_estado' => (string)$fila['jugador_estado'],
                'estado_medico' => (string)$fila['estado_medico'],
                'fecha_certificado_medico' => $fila['fecha_certificado_medico'] !== null ? (string)$fila['fecha_certificado_medico'] : null,
                'equipo_nombre' => $fila['equipo_nombre'] !== null ? (string)$fila['equipo_nombre'] : null,
                'representante_nombre' => $fila['representante_nombre'] !== null ? (string)$fila['representante_nombre'] : null,
                'representante_telefono' => $fila['representante_telefono'] !== null ? (string)$fila['representante_telefono'] : null,
            ];
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    /**
     * @return array{0: string, 1: array<string, string>}
     */
    private function construirFiltrosAtletas(
        string $idAcademia,
        ConsultarReporteDeportivoDTO $filtros,
        ?string $idTemporadaRef
    ): array {
        $clausulas = [
            'j.id_academia = :id_academia',
            'j.eliminado_en IS NULL',
        ];
        $params = ['id_academia' => $idAcademia];

        if ($filtros->estadoAtleta !== null) {
            $clausulas[] = 'j.estado = :estado_atleta';
            $params['estado_atleta'] = $filtros->estadoAtleta;
        }

        if ($filtros->estadoMedico !== null) {
            $clausulas[] = $this->sqlEstadoMedico($filtros->estadoMedico);
        }

        $requiereAsignacion = $filtros->idCategoria !== null
            || $filtros->modalidad !== null
            || $filtros->idEquipo !== null
            || $filtros->idTemporada !== null;

        if ($requiereAsignacion) {
            $subClausulas = [
                'aje_f.id_academia = j.id_academia',
                'aje_f.id_jugador = j.id',
            ];
            if ($idTemporadaRef !== null) {
                $subClausulas[] = 'aje_f.id_temporada = :id_temporada_f';
                $params['id_temporada_f'] = $idTemporadaRef;
            }
            if ($filtros->idEquipo !== null) {
                $subClausulas[] = 'aje_f.id_equipo = :id_equipo_f';
                $params['id_equipo_f'] = $filtros->idEquipo;
            }
            if ($filtros->idCategoria !== null) {
                $subClausulas[] = 'e_f.id_categoria = :id_categoria_f';
                $params['id_categoria_f'] = $filtros->idCategoria;
            }
            if ($filtros->modalidad !== null) {
                $subClausulas[] = 'c_f.modalidad = :modalidad_f';
                $params['modalidad_f'] = $filtros->modalidad;
            }
            $clausulas[] = "EXISTS (
                SELECT 1
                FROM negocio.asignacion_jugador_equipo aje_f
                INNER JOIN negocio.equipo e_f ON e_f.id = aje_f.id_equipo AND e_f.id_academia = aje_f.id_academia
                INNER JOIN negocio.categoria c_f ON c_f.id = e_f.id_categoria AND c_f.id_academia = e_f.id_academia
                WHERE " . implode(' AND ', $subClausulas) . "
            )";
        }

        return [implode(' AND ', $clausulas), $params];
    }

    /**
     * @return array{0: string, 1: array<string, string>}
     */
    private function construirFiltrosAsignaciones(
        string $idAcademia,
        ConsultarReporteDeportivoDTO $filtros,
        ?string $idTemporadaRef
    ): array {
        $clausulas = [
            'aje.id_academia = :id_academia',
            'j.eliminado_en IS NULL',
        ];
        $params = ['id_academia' => $idAcademia];

        if ($idTemporadaRef !== null) {
            $clausulas[] = 'aje.id_temporada = :id_temporada';
            $params['id_temporada'] = $idTemporadaRef;
        }

        if ($filtros->idCategoria !== null) {
            $clausulas[] = 'e.id_categoria = :id_categoria';
            $params['id_categoria'] = $filtros->idCategoria;
        }

        if ($filtros->modalidad !== null) {
            $clausulas[] = 'c.modalidad = :modalidad';
            $params['modalidad'] = $filtros->modalidad;
        }

        if ($filtros->idEquipo !== null) {
            $clausulas[] = 'aje.id_equipo = :id_equipo';
            $params['id_equipo'] = $filtros->idEquipo;
        }

        if ($filtros->estadoAtleta !== null) {
            $clausulas[] = 'j.estado = :estado_atleta';
            $params['estado_atleta'] = $filtros->estadoAtleta;
        }

        if ($filtros->estadoMedico !== null) {
            $clausulas[] = $this->sqlEstadoMedico($filtros->estadoMedico);
        }

        return [implode(' AND ', $clausulas), $params];
    }

    private function sqlEstadoMedico(string $estadoMedico): string
    {
        return match ($estadoMedico) {
            'sin_ficha' => 'f.id_jugador IS NULL',
            'sin_certificado' => '(f.id_jugador IS NOT NULL AND f.fecha_certificado_medico IS NULL)',
            'vencido' => "(f.fecha_certificado_medico IS NOT NULL AND f.fecha_certificado_medico < (CURRENT_DATE - INTERVAL '365 days')::date)",
            'por_vencer' => "(f.fecha_certificado_medico IS NOT NULL AND f.fecha_certificado_medico BETWEEN (CURRENT_DATE - INTERVAL '365 days')::date AND (CURRENT_DATE - INTERVAL '335 days')::date)",
            'vigente' => "(f.fecha_certificado_medico IS NOT NULL AND f.fecha_certificado_medico > (CURRENT_DATE - INTERVAL '335 days')::date)",
            default => 'TRUE',
        };
    }
}

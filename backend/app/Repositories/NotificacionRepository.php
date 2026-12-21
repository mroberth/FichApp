<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class NotificacionRepository
{
    public function __construct(private PDO $db) {}

    /**
     * Equipos activos asignados al entrenador con la fecha de su última sesión registrada.
     * Estrictamente aislado por id_academia e id_usuario (sin datos financieros).
     */
    public function obtenerEquiposEntrenadorConUltimaSesion(
        string $idAcademia,
        string $idUsuario,
        ?string $idTemporada = null
    ): array {
        $sql = "SELECT e.id AS id_equipo,
                       e.nombre AS equipo_nombre,
                       c.nombre AS categoria_nombre,
                       c.modalidad AS categoria_modalidad,
                       (
                           SELECT MAX(sa.fecha)
                           FROM negocio.sesion_asistencia sa
                           WHERE sa.id_academia = aee.id_academia
                             AND sa.id_equipo = aee.id_equipo
                             AND sa.id_temporada = aee.id_temporada
                       ) AS ultima_sesion_fecha
                FROM negocio.asignacion_entrenador_equipo aee
                INNER JOIN negocio.equipo e
                    ON e.id = aee.id_equipo AND e.id_academia = aee.id_academia
                INNER JOIN negocio.categoria c
                    ON c.id = e.id_categoria AND c.id_academia = e.id_academia
                WHERE aee.id_academia = :id_academia
                  AND aee.id_usuario = :id_usuario
                  AND e.estado = 'activo'";

        $params = [
            'id_academia' => $idAcademia,
            'id_usuario' => $idUsuario,
        ];

        if ($idTemporada !== null && $idTemporada !== '') {
            $sql .= " AND aee.id_temporada = :id_temporada";
            $params['id_temporada'] = $idTemporada;
        }

        $sql .= " ORDER BY e.nombre ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return array_map(static function (array $fila): array {
            return [
                'id_equipo' => (string)$fila['id_equipo'],
                'equipo_nombre' => (string)$fila['equipo_nombre'],
                'categoria_nombre' => (string)$fila['categoria_nombre'],
                'categoria_modalidad' => (string)$fila['categoria_modalidad'],
                'ultima_sesion_fecha' => $fila['ultima_sesion_fecha'] !== null
                    ? (string)$fila['ultima_sesion_fecha']
                    : null,
            ];
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    /**
     * Resumen de vigencia de certificados médicos únicamente para atletas activos
     * pertenecientes a los equipos asignados al entrenador.
     * Regla de vigencia deportiva: 12 meses (365 días), por vencer entre 335 y 365 días.
     */
    public function obtenerResumenMedicoPlantelesEntrenador(
        string $idAcademia,
        string $idUsuario,
        ?string $idTemporada = null
    ): array {
        $condicionTemporada = ($idTemporada !== null && $idTemporada !== '')
            ? ' AND aje.id_temporada = :id_temporada'
            : '';

        $sql = "SELECT
                    COUNT(DISTINCT j.id) FILTER (WHERE f.id_jugador IS NULL)::INT AS med_sin_ficha,
                    COUNT(DISTINCT j.id) FILTER (WHERE f.id_jugador IS NOT NULL AND f.fecha_certificado_medico IS NULL)::INT AS med_sin_certificado,
                    COUNT(DISTINCT j.id) FILTER (WHERE f.fecha_certificado_medico IS NOT NULL AND f.fecha_certificado_medico < (CURRENT_DATE - INTERVAL '365 days')::date)::INT AS med_vencido,
                    COUNT(DISTINCT j.id) FILTER (WHERE f.fecha_certificado_medico IS NOT NULL AND f.fecha_certificado_medico BETWEEN (CURRENT_DATE - INTERVAL '365 days')::date AND (CURRENT_DATE - INTERVAL '335 days')::date)::INT AS med_por_vencer
                FROM negocio.jugador j
                LEFT JOIN negocio.ficha_medica f
                    ON f.id_jugador = j.id AND f.id_academia = j.id_academia
                WHERE j.id_academia = :id_academia
                  AND j.eliminado_en IS NULL
                  AND j.estado = 'activo'
                  AND EXISTS (
                      SELECT 1
                      FROM negocio.asignacion_jugador_equipo aje
                      INNER JOIN negocio.asignacion_entrenador_equipo aee
                          ON aee.id_academia = aje.id_academia
                         AND aee.id_equipo = aje.id_equipo
                         AND aee.id_temporada = aje.id_temporada
                      WHERE aje.id_academia = j.id_academia
                        AND aje.id_jugador = j.id
                        AND aee.id_usuario = :id_usuario{$condicionTemporada}
                  )";

        $params = [
            'id_academia' => $idAcademia,
            'id_usuario' => $idUsuario,
        ];

        if ($idTemporada !== null && $idTemporada !== '') {
            $params['id_temporada'] = $idTemporada;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $fila = $stmt->fetch(PDO::FETCH_ASSOC) ?: [];

        return [
            'med_sin_ficha' => (int)($fila['med_sin_ficha'] ?? 0),
            'med_sin_certificado' => (int)($fila['med_sin_certificado'] ?? 0),
            'med_vencido' => (int)($fila['med_vencido'] ?? 0),
            'med_por_vencer' => (int)($fila['med_por_vencer'] ?? 0),
        ];
    }
}

<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class ReporteFinancieroRepository
{
    public function __construct(private PDO $db) {}

    public function obtenerDatosAcademia(string $idAcademia): ?array
    {
        $sql = "SELECT id, nombre, documento_fiscal, telefono, correo, zona_horaria
                FROM seguridad.academia
                WHERE id = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id_academia' => $idAcademia]);
        $fila = $stmt->fetch(PDO::FETCH_ASSOC);

        return $fila ?: null;
    }

    /**
     * Serie mensual sin huecos para los últimos N meses calendario (incluye mes actual).
     *
     * @return array<int, array{periodo: string, anio: int, mes: int, ingresos_usd: string, egresos_usd: string, pagos_confirmados: int, gastos_activos: int}>
     */
    public function obtenerEvolucionMensual(string $idAcademia, int $meses = 6): array
    {
        $offsetMeses = max(0, min(11, $meses - 1));

        $sql = "WITH serie AS (
                    SELECT generate_series(
                        date_trunc('month', CURRENT_DATE) - make_interval(months => :offset_meses),
                        date_trunc('month', CURRENT_DATE),
                        interval '1 month'
                    )::date AS mes_inicio
                ),
                ing AS (
                    SELECT date_trunc('month', p.fecha_recepcion)::date AS mes_inicio,
                           COALESCE(SUM(p.equivalente_usd), 0.00) AS ingresos_usd,
                           COUNT(*)::INT AS pagos_confirmados
                    FROM negocio.pago p
                    WHERE p.id_academia = :id_academia_ing
                      AND p.estado = 'confirmado'
                      AND p.fecha_recepcion::date >= (date_trunc('month', CURRENT_DATE) - make_interval(months => :offset_meses_ing))::date
                    GROUP BY 1
                ),
                egr AS (
                    SELECT date_trunc('month', g.fecha_gasto)::date AS mes_inicio,
                           COALESCE(SUM(g.equivalente_usd), 0.00) AS egresos_usd,
                           COUNT(*)::INT AS gastos_activos
                    FROM negocio.gasto g
                    WHERE g.id_academia = :id_academia_egr
                      AND g.estado = 'activo'
                      AND g.fecha_gasto >= (date_trunc('month', CURRENT_DATE) - make_interval(months => :offset_meses_egr))::date
                    GROUP BY 1
                )
                SELECT TO_CHAR(s.mes_inicio, 'YYYY-MM') AS periodo,
                       EXTRACT(YEAR FROM s.mes_inicio)::INT AS anio,
                       EXTRACT(MONTH FROM s.mes_inicio)::INT AS mes,
                       COALESCE(ing.ingresos_usd, 0.00) AS ingresos_usd,
                       COALESCE(egr.egresos_usd, 0.00) AS egresos_usd,
                       COALESCE(ing.pagos_confirmados, 0)::INT AS pagos_confirmados,
                       COALESCE(egr.gastos_activos, 0)::INT AS gastos_activos
                FROM serie s
                LEFT JOIN ing ON ing.mes_inicio = s.mes_inicio
                LEFT JOIN egr ON egr.mes_inicio = s.mes_inicio
                ORDER BY s.mes_inicio ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue('offset_meses', $offsetMeses, PDO::PARAM_INT);
        $stmt->bindValue('id_academia_ing', $idAcademia);
        $stmt->bindValue('offset_meses_ing', $offsetMeses, PDO::PARAM_INT);
        $stmt->bindValue('id_academia_egr', $idAcademia);
        $stmt->bindValue('offset_meses_egr', $offsetMeses, PDO::PARAM_INT);
        $stmt->execute();

        return array_map(static function (array $fila): array {
            return [
                'periodo' => (string)$fila['periodo'],
                'anio' => (int)$fila['anio'],
                'mes' => (int)$fila['mes'],
                'ingresos_usd' => (string)$fila['ingresos_usd'],
                'egresos_usd' => (string)$fila['egresos_usd'],
                'pagos_confirmados' => (int)$fila['pagos_confirmados'],
                'gastos_activos' => (int)$fila['gastos_activos'],
            ];
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    /**
     * Composición actual de la cartera de obligaciones por estado y
     * conteo de pronto-pago conseguidos en el período indicado.
     */
    public function obtenerComposicionCartera(
        string $idAcademia,
        string $fechaDesde,
        string $fechaHasta
    ): array {
        $sql = "SELECT
                    COUNT(*) FILTER (WHERE v.estado_actual = 'pagada')::INT AS pagadas_cantidad,
                    COALESCE(SUM(CASE WHEN v.estado_actual = 'pagada' THEN v.monto_ordinario_usd ELSE 0.00 END), 0.00) AS pagadas_usd,
                    COUNT(*) FILTER (WHERE v.estado_actual = 'pendiente')::INT AS pendientes_cantidad,
                    COALESCE(SUM(CASE WHEN v.estado_actual = 'pendiente' THEN v.saldo_pendiente_usd ELSE 0.00 END), 0.00) AS pendientes_usd,
                    COUNT(*) FILTER (WHERE v.estado_actual = 'parcial')::INT AS parciales_cantidad,
                    COALESCE(SUM(CASE WHEN v.estado_actual = 'parcial' THEN v.saldo_pendiente_usd ELSE 0.00 END), 0.00) AS parciales_usd,
                    COUNT(*) FILTER (WHERE v.estado_actual = 'vencida')::INT AS vencidas_cantidad,
                    COALESCE(SUM(CASE WHEN v.estado_actual = 'vencida' THEN v.saldo_pendiente_usd ELSE 0.00 END), 0.00) AS vencidas_usd,
                    COUNT(*) FILTER (WHERE v.estado_actual = 'exonerada')::INT AS exoneradas_cantidad,
                    COUNT(*) FILTER (
                        WHERE o.estado_pronto_pago = 'conseguido'
                          AND o.actualizado_en::date BETWEEN :fecha_desde AND :fecha_hasta
                    )::INT AS pronto_pago_conseguidos
                FROM negocio.v_estado_obligacion v
                INNER JOIN negocio.obligacion o ON o.id = v.id_obligacion
                WHERE v.id_academia = :id_academia";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'fecha_desde' => $fechaDesde,
            'fecha_hasta' => $fechaHasta,
        ]);

        $fila = $stmt->fetch(PDO::FETCH_ASSOC) ?: [];

        return [
            'pagadas' => [
                'cantidad' => (int)($fila['pagadas_cantidad'] ?? 0),
                'monto_usd' => (string)($fila['pagadas_usd'] ?? '0.00'),
            ],
            'pendientes' => [
                'cantidad' => (int)($fila['pendientes_cantidad'] ?? 0),
                'monto_usd' => (string)($fila['pendientes_usd'] ?? '0.00'),
            ],
            'parciales' => [
                'cantidad' => (int)($fila['parciales_cantidad'] ?? 0),
                'monto_usd' => (string)($fila['parciales_usd'] ?? '0.00'),
            ],
            'vencidas' => [
                'cantidad' => (int)($fila['vencidas_cantidad'] ?? 0),
                'monto_usd' => (string)($fila['vencidas_usd'] ?? '0.00'),
            ],
            'exoneradas' => [
                'cantidad' => (int)($fila['exoneradas_cantidad'] ?? 0),
            ],
            'pronto_pago_conseguidos' => (int)($fila['pronto_pago_conseguidos'] ?? 0),
        ];
    }

    /**
     * Calcula facturación exigible con vencimiento dentro del período y monto recuperado
     * (pagos + saldo a favor + ajustes) para obtener la tasa real de cobranza.
     */
    public function obtenerCobranzaPeriodo(
        string $idAcademia,
        string $fechaDesde,
        string $fechaHasta
    ): array {
        $sql = "SELECT
                    COUNT(*)::INT AS obligaciones_emitidas,
                    COALESCE(SUM(v.monto_ordinario_usd), 0.00) AS total_facturado_usd,
                    COALESCE(SUM(
                        LEAST(
                            v.monto_ordinario_usd,
                            v.total_pagado_usd + v.total_saldo_favor_usd + v.total_ajustes_usd
                        )
                    ), 0.00) AS total_recuperado_usd,
                    COALESCE(SUM(v.saldo_pendiente_usd), 0.00) AS total_pendiente_periodo_usd
                FROM negocio.v_estado_obligacion v
                WHERE v.id_academia = :id_academia
                  AND v.estado_actual <> 'exonerada'
                  AND v.fecha_vencimiento BETWEEN :fecha_desde AND :fecha_hasta";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'fecha_desde' => $fechaDesde,
            'fecha_hasta' => $fechaHasta,
        ]);

        $fila = $stmt->fetch(PDO::FETCH_ASSOC) ?: [];

        return [
            'obligaciones_emitidas' => (int)($fila['obligaciones_emitidas'] ?? 0),
            'total_facturado_usd' => (string)($fila['total_facturado_usd'] ?? '0.00'),
            'total_recuperado_usd' => (string)($fila['total_recuperado_usd'] ?? '0.00'),
            'total_pendiente_periodo_usd' => (string)($fila['total_pendiente_periodo_usd'] ?? '0.00'),
        ];
    }

    /**
     * Atletas con mayor deuda abierta/vencida y su representante principal (sin duplicados).
     */
    public function obtenerTopMorosidad(string $idAcademia, int $limite = 10): array
    {
        $limiteSeguro = max(1, min(30, $limite));

        $sql = "SELECT
                    j.id AS id_jugador,
                    j.nombre AS jugador_nombre,
                    j.apellido AS jugador_apellido,
                    j.tipo_cedula AS jugador_tipo_cedula,
                    j.cedula AS jugador_cedula,
                    SUM(v.saldo_pendiente_usd) AS saldo_pendiente_usd,
                    SUM(CASE WHEN v.estado_actual = 'vencida' THEN v.saldo_pendiente_usd ELSE 0.00 END) AS saldo_vencido_usd,
                    COUNT(*)::INT AS obligaciones_abiertas,
                    COUNT(*) FILTER (WHERE v.estado_actual = 'vencida')::INT AS obligaciones_vencidas,
                    MIN(v.fecha_vencimiento) AS vencimiento_mas_antiguo,
                    rep.representante_nombre,
                    rep.representante_telefono
                FROM negocio.v_estado_obligacion v
                INNER JOIN negocio.jugador j
                    ON j.id = v.id_jugador AND j.id_academia = v.id_academia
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
                WHERE v.id_academia = :id_academia
                  AND v.estado_actual IN ('vencida', 'parcial', 'pendiente')
                  AND v.saldo_pendiente_usd > 0.00
                GROUP BY j.id, rep.representante_nombre, rep.representante_telefono
                ORDER BY saldo_vencido_usd DESC, saldo_pendiente_usd DESC, vencimiento_mas_antiguo ASC
                LIMIT :limite";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue('id_academia', $idAcademia);
        $stmt->bindValue('limite', $limiteSeguro, PDO::PARAM_INT);
        $stmt->execute();

        return array_map(static function (array $fila): array {
            return [
                'id_jugador' => (string)$fila['id_jugador'],
                'jugador_nombre' => (string)$fila['jugador_nombre'],
                'jugador_apellido' => (string)$fila['jugador_apellido'],
                'jugador_tipo_cedula' => $fila['jugador_tipo_cedula'] !== null ? (string)$fila['jugador_tipo_cedula'] : null,
                'jugador_cedula' => $fila['jugador_cedula'] !== null ? (string)$fila['jugador_cedula'] : null,
                'saldo_pendiente_usd' => (string)$fila['saldo_pendiente_usd'],
                'saldo_vencido_usd' => (string)$fila['saldo_vencido_usd'],
                'obligaciones_abiertas' => (int)$fila['obligaciones_abiertas'],
                'obligaciones_vencidas' => (int)$fila['obligaciones_vencidas'],
                'vencimiento_mas_antiguo' => $fila['vencimiento_mas_antiguo'] !== null ? (string)$fila['vencimiento_mas_antiguo'] : null,
                'representante_nombre' => $fila['representante_nombre'] !== null ? (string)$fila['representante_nombre'] : null,
                'representante_telefono' => $fila['representante_telefono'] !== null ? (string)$fila['representante_telefono'] : null,
            ];
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }
}

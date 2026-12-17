<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class ObligacionRepository
{
    public function __construct(private PDO $db) {}

    public function buscarConEstadoPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT o.id, o.id_academia, o.id_jugador, o.concepto, o.descripcion,
                       o.periodo_inicio, o.periodo_fin, o.fecha_vencimiento,
                       o.id_politica_cobranza, o.id_excepcion_cobro,
                       o.monto_ordinario_usd, o.monto_pronto_pago_usd,
                       o.fecha_limite_pronto_pago, o.estado_pronto_pago, o.estado,
                       o.creado_en, o.actualizado_en,
                       v.total_pagado_usd, v.total_ajustes_usd,
                       v.total_saldo_favor_usd, v.saldo_pendiente_usd,
                       j.nombre AS jugador_nombre, j.apellido AS jugador_apellido,
                       j.tipo_cedula AS jugador_tipo_cedula, j.cedula AS jugador_cedula
                FROM negocio.obligacion o
                INNER JOIN negocio.v_estado_obligacion v ON v.id_obligacion = o.id
                INNER JOIN negocio.jugador j ON j.id = o.id_jugador AND j.id_academia = o.id_academia
                WHERE o.id = :id
                  AND o.id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function bloquearFila(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT id, id_academia, id_jugador, concepto, estado, estado_pronto_pago,
                       monto_ordinario_usd, monto_pronto_pago_usd, fecha_limite_pronto_pago,
                       fecha_vencimiento
                FROM negocio.obligacion
                WHERE id = :id
                  AND id_academia = :id_academia
                FOR UPDATE";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function buscarMensualidadPorPeriodo(
        string $idJugador,
        string $periodoInicio,
        string $idAcademia
    ): ?array {
        $sql = "SELECT id, id_academia, id_jugador, concepto, periodo_inicio, estado
                FROM negocio.obligacion
                WHERE id_academia = :id_academia
                  AND id_jugador = :id_jugador
                  AND concepto = 'mensualidad'
                  AND periodo_inicio = :periodo_inicio
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_jugador' => $idJugador,
            'periodo_inicio' => $periodoInicio
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function listarConEstadoPorAcademia(
        string $idAcademia,
        ?string $idJugador = null,
        ?string $idRepresentante = null,
        ?string $estado = null,
        ?string $concepto = null,
        ?string $periodoInicio = null,
        ?string $termino = null,
        int $limite = 50,
        int $offset = 0
    ): array {
        $sql = "SELECT o.id, o.id_academia, o.id_jugador, o.concepto, o.descripcion,
                       o.periodo_inicio, o.periodo_fin, o.fecha_vencimiento,
                       o.id_politica_cobranza, o.id_excepcion_cobro,
                       o.monto_ordinario_usd, o.monto_pronto_pago_usd,
                       o.fecha_limite_pronto_pago, o.estado_pronto_pago, o.estado,
                       o.creado_en, o.actualizado_en,
                       v.total_pagado_usd, v.total_ajustes_usd,
                       v.total_saldo_favor_usd, v.saldo_pendiente_usd,
                       j.nombre AS jugador_nombre, j.apellido AS jugador_apellido,
                       j.tipo_cedula AS jugador_tipo_cedula, j.cedula AS jugador_cedula
                FROM negocio.obligacion o
                INNER JOIN negocio.v_estado_obligacion v ON v.id_obligacion = o.id
                INNER JOIN negocio.jugador j ON j.id = o.id_jugador AND j.id_academia = o.id_academia
                WHERE o.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($idJugador !== null && $idJugador !== '') {
            $sql .= " AND o.id_jugador = :id_jugador";
            $params['id_jugador'] = $idJugador;
        }

        if ($idRepresentante !== null && $idRepresentante !== '') {
            $sql .= " AND EXISTS (
                        SELECT 1
                        FROM negocio.jugador_representante jr
                        WHERE jr.id_academia = o.id_academia
                          AND jr.id_jugador = o.id_jugador
                          AND jr.id_representante = :id_representante
                      )";
            $params['id_representante'] = $idRepresentante;
        }

        if ($estado !== null && $estado !== '') {
            if ($estado === 'abiertas') {
                $sql .= " AND o.estado IN ('pendiente', 'parcial', 'vencida')";
            } else {
                $sql .= " AND o.estado = :estado";
                $params['estado'] = $estado;
            }
        }

        if ($concepto !== null && $concepto !== '') {
            $sql .= " AND o.concepto = :concepto";
            $params['concepto'] = $concepto;
        }

        if ($periodoInicio !== null && $periodoInicio !== '') {
            $sql .= " AND o.periodo_inicio = :periodo_inicio";
            $params['periodo_inicio'] = $periodoInicio;
        }

        if ($termino !== null && trim($termino) !== '') {
            $sql .= " AND (
                LOWER(CONCAT_WS(' ', j.nombre, j.apellido, o.descripcion)) LIKE :termino_like
                OR COALESCE(j.cedula, '') LIKE :termino_exacto
            )";
            $params['termino_like'] = '%' . mb_strtolower(trim($termino)) . '%';
            $params['termino_exacto'] = '%' . trim($termino) . '%';
        }

        $sql .= " ORDER BY
                    CASE o.estado
                        WHEN 'vencida' THEN 1
                        WHEN 'parcial' THEN 2
                        WHEN 'pendiente' THEN 3
                        WHEN 'pagada' THEN 4
                        ELSE 5
                    END ASC,
                    o.fecha_vencimiento ASC,
                    o.creado_en DESC
                  LIMIT :limite OFFSET :offset";

        $stmt = $this->db->prepare($sql);
        foreach ($params as $clave => $valor) {
            $stmt->bindValue($clave, $valor);
        }
        $stmt->bindValue('limite', $limite, PDO::PARAM_INT);
        $stmt->bindValue('offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function contarPorAcademia(
        string $idAcademia,
        ?string $idJugador = null,
        ?string $idRepresentante = null,
        ?string $estado = null,
        ?string $concepto = null,
        ?string $periodoInicio = null,
        ?string $termino = null
    ): int {
        $sql = "SELECT COUNT(*)::INT
                FROM negocio.obligacion o
                INNER JOIN negocio.jugador j ON j.id = o.id_jugador AND j.id_academia = o.id_academia
                WHERE o.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($idJugador !== null && $idJugador !== '') {
            $sql .= " AND o.id_jugador = :id_jugador";
            $params['id_jugador'] = $idJugador;
        }

        if ($idRepresentante !== null && $idRepresentante !== '') {
            $sql .= " AND EXISTS (
                        SELECT 1
                        FROM negocio.jugador_representante jr
                        WHERE jr.id_academia = o.id_academia
                          AND jr.id_jugador = o.id_jugador
                          AND jr.id_representante = :id_representante
                      )";
            $params['id_representante'] = $idRepresentante;
        }

        if ($estado !== null && $estado !== '') {
            if ($estado === 'abiertas') {
                $sql .= " AND o.estado IN ('pendiente', 'parcial', 'vencida')";
            } else {
                $sql .= " AND o.estado = :estado";
                $params['estado'] = $estado;
            }
        }

        if ($concepto !== null && $concepto !== '') {
            $sql .= " AND o.concepto = :concepto";
            $params['concepto'] = $concepto;
        }

        if ($periodoInicio !== null && $periodoInicio !== '') {
            $sql .= " AND o.periodo_inicio = :periodo_inicio";
            $params['periodo_inicio'] = $periodoInicio;
        }

        if ($termino !== null && trim($termino) !== '') {
            $sql .= " AND (
                LOWER(CONCAT_WS(' ', j.nombre, j.apellido, o.descripcion)) LIKE :termino_like
                OR COALESCE(j.cedula, '') LIKE :termino_exacto
            )";
            $params['termino_like'] = '%' . mb_strtolower(trim($termino)) . '%';
            $params['termino_exacto'] = '%' . trim($termino) . '%';
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (int)$stmt->fetchColumn();
    }

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.obligacion (
                    id_academia, id_jugador, concepto, descripcion,
                    periodo_inicio, periodo_fin, fecha_vencimiento,
                    id_politica_cobranza, id_excepcion_cobro,
                    monto_ordinario_usd, monto_pronto_pago_usd,
                    fecha_limite_pronto_pago, estado_pronto_pago, estado
                ) VALUES (
                    :id_academia, :id_jugador, :concepto, :descripcion,
                    :periodo_inicio, :periodo_fin, :fecha_vencimiento,
                    :id_politica_cobranza, :id_excepcion_cobro,
                    :monto_ordinario_usd, :monto_pronto_pago_usd,
                    :fecha_limite_pronto_pago, :estado_pronto_pago, :estado
                ) RETURNING id, id_academia, id_jugador, concepto, descripcion,
                            periodo_inicio, periodo_fin, fecha_vencimiento,
                            id_politica_cobranza, id_excepcion_cobro,
                            monto_ordinario_usd, monto_pronto_pago_usd,
                            fecha_limite_pronto_pago, estado_pronto_pago, estado,
                            creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'id_jugador' => $datos['id_jugador'],
            'concepto' => $datos['concepto'],
            'descripcion' => $datos['descripcion'],
            'periodo_inicio' => $datos['periodo_inicio'],
            'periodo_fin' => $datos['periodo_fin'],
            'fecha_vencimiento' => $datos['fecha_vencimiento'],
            'id_politica_cobranza' => $datos['id_politica_cobranza'],
            'id_excepcion_cobro' => $datos['id_excepcion_cobro'],
            'monto_ordinario_usd' => $datos['monto_ordinario_usd'],
            'monto_pronto_pago_usd' => $datos['monto_pronto_pago_usd'],
            'fecha_limite_pronto_pago' => $datos['fecha_limite_pronto_pago'],
            'estado_pronto_pago' => $datos['estado_pronto_pago'],
            'estado' => $datos['estado']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function actualizarEstados(
        string $id,
        string $idAcademia,
        string $estado,
        string $estadoProntoPago
    ): ?array {
        $sql = "UPDATE negocio.obligacion
                SET estado = :estado,
                    estado_pronto_pago = :estado_pronto_pago
                WHERE id = :id
                  AND id_academia = :id_academia
                RETURNING id, estado, estado_pronto_pago, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'estado' => $estado,
            'estado_pronto_pago' => $estadoProntoPago
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function sincronizarVencimientos(string $idAcademia): void
    {
        // 1. Marcar como vencidas las obligaciones pendientes cuya fecha de vencimiento ya pasó
        $sqlVencidas = "UPDATE negocio.obligacion
                        SET estado = 'vencida'
                        WHERE id_academia = :id_academia
                          AND estado = 'pendiente'
                          AND fecha_vencimiento < CURRENT_DATE";
        $stmt1 = $this->db->prepare($sqlVencidas);
        $stmt1->execute(['id_academia' => $idAcademia]);

        // 2. Marcar pronto-pago como vencido si la fecha límite ya expiró y seguía disponible
        $sqlPronto = "UPDATE negocio.obligacion
                      SET estado_pronto_pago = 'vencido'
                      WHERE id_academia = :id_academia
                        AND estado_pronto_pago = 'disponible'
                        AND fecha_limite_pronto_pago IS NOT NULL
                        AND fecha_limite_pronto_pago < CURRENT_TIMESTAMP";
        $stmt2 = $this->db->prepare($sqlPronto);
        $stmt2->execute(['id_academia' => $idAcademia]);
    }

    public function obtenerResumenCartera(string $idAcademia, string $fechaDesde, string $fechaHasta): array
    {
        $sql = "SELECT
                    COALESCE(SUM(CASE WHEN v.estado_actual IN ('pendiente', 'parcial', 'vencida') THEN v.saldo_pendiente_usd ELSE 0.00 END), 0.00) AS total_pendiente_usd,
                    COALESCE(SUM(CASE WHEN v.estado_actual = 'vencida' THEN v.saldo_pendiente_usd ELSE 0.00 END), 0.00) AS total_vencido_usd,
                    COUNT(*) FILTER (WHERE v.estado_actual = 'pendiente')::INT AS obligaciones_pendientes,
                    COUNT(*) FILTER (WHERE v.estado_actual = 'parcial')::INT AS obligaciones_parciales,
                    COUNT(*) FILTER (WHERE v.estado_actual = 'vencida')::INT AS obligaciones_vencidas,
                    COUNT(*) FILTER (WHERE v.estado_actual = 'pagada' AND o.actualizado_en::date BETWEEN :fecha_desde AND :fecha_hasta)::INT AS obligaciones_pagadas_periodo,
                    COUNT(DISTINCT v.id_jugador) FILTER (WHERE v.estado_actual IN ('vencida', 'pendiente', 'parcial') AND v.fecha_vencimiento < CURRENT_DATE)::INT AS atletas_morosos
                FROM negocio.v_estado_obligacion v
                INNER JOIN negocio.obligacion o ON o.id = v.id_obligacion
                WHERE v.id_academia = :id_academia";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'fecha_desde' => $fechaDesde,
            'fecha_hasta' => $fechaHasta
        ]);

        $fila = $stmt->fetch(PDO::FETCH_ASSOC);

        return [
            'total_pendiente_usd' => (string)($fila['total_pendiente_usd'] ?? '0.00'),
            'total_vencido_usd' => (string)($fila['total_vencido_usd'] ?? '0.00'),
            'obligaciones_pendientes' => (int)($fila['obligaciones_pendientes'] ?? 0),
            'obligaciones_parciales' => (int)($fila['obligaciones_parciales'] ?? 0),
            'obligaciones_vencidas' => (int)($fila['obligaciones_vencidas'] ?? 0),
            'obligaciones_pagadas_periodo' => (int)($fila['obligaciones_pagadas_periodo'] ?? 0),
            'atletas_morosos' => (int)($fila['atletas_morosos'] ?? 0)
        ];
    }
}

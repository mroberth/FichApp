<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class MovimientoSaldoFavorRepository
{
    public function __construct(private PDO $db) {}

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.movimiento_saldo_favor (
                    id_academia, id_representante, tipo_movimiento, monto_usd,
                    id_pago_origen, id_obligacion_destino, descripcion, id_usuario_registro
                ) VALUES (
                    :id_academia, :id_representante, :tipo_movimiento, :monto_usd,
                    :id_pago_origen, :id_obligacion_destino, :descripcion, :id_usuario_registro
                ) RETURNING id, id_academia, id_representante, tipo_movimiento, monto_usd,
                            id_pago_origen, id_obligacion_destino, descripcion,
                            id_usuario_registro, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'id_representante' => $datos['id_representante'],
            'tipo_movimiento' => $datos['tipo_movimiento'],
            'monto_usd' => $datos['monto_usd'],
            'id_pago_origen' => $datos['id_pago_origen'] ?? null,
            'id_obligacion_destino' => $datos['id_obligacion_destino'] ?? null,
            'descripcion' => $datos['descripcion'],
            'id_usuario_registro' => $datos['id_usuario_registro']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function buscarPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT id, id_academia, id_representante, tipo_movimiento, monto_usd,
                       id_pago_origen, id_obligacion_destino, descripcion,
                       id_usuario_registro, creado_en
                FROM negocio.movimiento_saldo_favor
                WHERE id = :id
                  AND id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function buscarIngresoExcedentePorPago(string $idPago, string $idAcademia): ?array
    {
        $sql = "SELECT id, id_academia, id_representante, tipo_movimiento, monto_usd,
                       id_pago_origen, descripcion, creado_en
                FROM negocio.movimiento_saldo_favor
                WHERE id_pago_origen = :id_pago
                  AND id_academia = :id_academia
                  AND tipo_movimiento = 'ingreso_excedente'
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_pago' => $idPago,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function calcularSaldoDisponible(string $idRepresentante, string $idAcademia): string
    {
        $sql = "SELECT COALESCE(SUM(
                    CASE
                        WHEN tipo_movimiento IN ('ingreso_excedente', 'reversion_consumo') THEN monto_usd
                        WHEN tipo_movimiento IN ('consumo_obligacion', 'reversion_ingreso') THEN -monto_usd
                        ELSE 0.00
                    END
                ), 0.00) AS saldo_disponible_usd
                FROM negocio.movimiento_saldo_favor
                WHERE id_academia = :id_academia
                  AND id_representante = :id_representante";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_representante' => $idRepresentante
        ]);

        return (string)($stmt->fetchColumn() ?: '0.00');
    }

    public function sumarConsumosNetosPorObligacion(
        string $idObligacion,
        string $idAcademia,
        ?string $idRepresentante = null,
        ?string $fechaLimite = null
    ): string {
        $sql = "SELECT COALESCE(SUM(
                    CASE
                        WHEN tipo_movimiento = 'consumo_obligacion' THEN monto_usd
                        WHEN tipo_movimiento = 'reversion_consumo' THEN -monto_usd
                        ELSE 0.00
                    END
                ), 0.00) AS total
                FROM negocio.movimiento_saldo_favor
                WHERE id_academia = :id_academia
                  AND id_obligacion_destino = :id_obligacion
                  AND tipo_movimiento IN ('consumo_obligacion', 'reversion_consumo')";

        $params = [
            'id_academia' => $idAcademia,
            'id_obligacion' => $idObligacion
        ];

        if ($idRepresentante !== null) {
            $sql .= " AND id_representante = :id_representante";
            $params['id_representante'] = $idRepresentante;
        }

        if ($fechaLimite !== null) {
            $sql .= " AND creado_en <= :fecha_limite";
            $params['fecha_limite'] = $fechaLimite;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (string)($stmt->fetchColumn() ?: '0.00');
    }

    public function listarPorRepresentante(
        string $idRepresentante,
        string $idAcademia,
        int $limite = 50,
        int $offset = 0
    ): array {
        $sql = "SELECT m.id, m.id_academia, m.id_representante, m.tipo_movimiento,
                       m.monto_usd, m.id_pago_origen, m.id_obligacion_destino,
                       m.descripcion, m.id_usuario_registro, m.creado_en,
                       CONCAT(u.nombre, ' ', u.apellido) AS usuario_registro_nombre,
                       o.concepto AS obligacion_concepto, o.periodo_inicio AS obligacion_periodo
                FROM negocio.movimiento_saldo_favor m
                LEFT JOIN seguridad.usuario u ON u.id = m.id_usuario_registro
                LEFT JOIN negocio.obligacion o ON o.id = m.id_obligacion_destino
                WHERE m.id_academia = :id_academia
                  AND m.id_representante = :id_representante
                ORDER BY m.creado_en DESC
                LIMIT :limite OFFSET :offset";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue('id_academia', $idAcademia);
        $stmt->bindValue('id_representante', $idRepresentante);
        $stmt->bindValue('limite', $limite, PDO::PARAM_INT);
        $stmt->bindValue('offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function listarPorObligacion(string $idObligacion, string $idAcademia): array
    {
        $sql = "SELECT m.id, m.id_academia, m.id_representante, m.tipo_movimiento,
                       m.monto_usd, m.id_obligacion_destino, m.descripcion, m.creado_en,
                       r.nombre AS representante_nombre, r.apellido AS representante_apellido
                FROM negocio.movimiento_saldo_favor m
                INNER JOIN negocio.representante r ON r.id = m.id_representante AND r.id_academia = m.id_academia
                WHERE m.id_academia = :id_academia
                  AND m.id_obligacion_destino = :id_obligacion
                ORDER BY m.creado_en ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_obligacion' => $idObligacion
        ]);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function listarSaldosPorAcademia(string $idAcademia, bool $soloPositivos = true): array
    {
        $sql = "SELECT
                    r.id AS id_representante,
                    r.nombre,
                    r.apellido,
                    r.tipo_cedula,
                    r.cedula,
                    r.telefono,
                    COALESCE(SUM(
                        CASE
                            WHEN m.tipo_movimiento IN ('ingreso_excedente', 'reversion_consumo') THEN m.monto_usd
                            WHEN m.tipo_movimiento IN ('consumo_obligacion', 'reversion_ingreso') THEN -m.monto_usd
                            ELSE 0.00
                        END
                    ), 0.00) AS saldo_disponible_usd,
                    MAX(m.creado_en) AS ultimo_movimiento_en
                FROM negocio.movimiento_saldo_favor m
                INNER JOIN negocio.representante r
                    ON r.id = m.id_representante AND r.id_academia = m.id_academia
                WHERE m.id_academia = :id_academia
                GROUP BY r.id";

        if ($soloPositivos) {
            $sql .= " HAVING COALESCE(SUM(
                        CASE
                            WHEN m.tipo_movimiento IN ('ingreso_excedente', 'reversion_consumo') THEN m.monto_usd
                            WHEN m.tipo_movimiento IN ('consumo_obligacion', 'reversion_ingreso') THEN -m.monto_usd
                            ELSE 0.00
                        END
                    ), 0.00) > 0.00";
        }

        $sql .= " ORDER BY saldo_disponible_usd DESC, r.apellido ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id_academia' => $idAcademia]);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function obtenerTotalSaldoFavorAcademia(string $idAcademia): string
    {
        $sql = "SELECT COALESCE(SUM(saldo_rep), 0.00) AS total_saldo_favor_usd
                FROM (
                    SELECT SUM(
                        CASE
                            WHEN tipo_movimiento IN ('ingreso_excedente', 'reversion_consumo') THEN monto_usd
                            WHEN tipo_movimiento IN ('consumo_obligacion', 'reversion_ingreso') THEN -monto_usd
                            ELSE 0.00
                        END
                    ) AS saldo_rep
                    FROM negocio.movimiento_saldo_favor
                    WHERE id_academia = :id_academia
                    GROUP BY id_representante
                ) sub
                WHERE saldo_rep > 0.00";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id_academia' => $idAcademia]);

        return (string)($stmt->fetchColumn() ?: '0.00');
    }
}

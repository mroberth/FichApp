<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class ImputacionPagoRepository
{
    public function __construct(private PDO $db) {}

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.imputacion_pago (
                    id_academia, id_pago, id_obligacion, monto_imputado_usd, estado
                ) VALUES (
                    :id_academia, :id_pago, :id_obligacion, :monto_imputado_usd, 'aplicada'
                ) RETURNING id, id_academia, id_pago, id_obligacion, monto_imputado_usd, estado, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'id_pago' => $datos['id_pago'],
            'id_obligacion' => $datos['id_obligacion'],
            'monto_imputado_usd' => $datos['monto_imputado_usd']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function listarPorPago(string $idPago, string $idAcademia): array
    {
        $sql = "SELECT i.id, i.id_academia, i.id_pago, i.id_obligacion,
                       i.monto_imputado_usd, i.estado, i.creado_en,
                       o.concepto, o.descripcion, o.periodo_inicio, o.estado AS obligacion_estado,
                       j.id AS id_jugador, j.nombre AS jugador_nombre, j.apellido AS jugador_apellido
                FROM negocio.imputacion_pago i
                INNER JOIN negocio.obligacion o ON o.id = i.id_obligacion AND o.id_academia = i.id_academia
                INNER JOIN negocio.jugador j ON j.id = o.id_jugador AND j.id_academia = o.id_academia
                WHERE i.id_pago = :id_pago
                  AND i.id_academia = :id_academia
                ORDER BY i.creado_en ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_pago' => $idPago,
            'id_academia' => $idAcademia
        ]);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function listarPorObligacion(string $idObligacion, string $idAcademia): array
    {
        $sql = "SELECT i.id, i.id_academia, i.id_pago, i.id_obligacion,
                       i.monto_imputado_usd, i.estado, i.creado_en,
                       p.monto_recibido, TRIM(p.moneda_recibida) AS moneda_recibida,
                       p.equivalente_usd, p.metodo_pago, p.referencia,
                       p.fecha_recepcion, p.estado AS pago_estado,
                       r.nombre AS representante_nombre, r.apellido AS representante_apellido
                FROM negocio.imputacion_pago i
                INNER JOIN negocio.pago p ON p.id = i.id_pago AND p.id_academia = i.id_academia
                INNER JOIN negocio.representante r ON r.id = p.id_representante AND r.id_academia = p.id_academia
                WHERE i.id_obligacion = :id_obligacion
                  AND i.id_academia = :id_academia
                ORDER BY p.fecha_recepcion ASC, i.creado_en ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_obligacion' => $idObligacion,
            'id_academia' => $idAcademia
        ]);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function revertirPorPago(string $idPago, string $idAcademia): array
    {
        $sql = "UPDATE negocio.imputacion_pago
                SET estado = 'revertida'
                WHERE id_pago = :id_pago
                  AND id_academia = :id_academia
                  AND estado = 'aplicada'
                RETURNING id, id_pago, id_obligacion, monto_imputado_usd, estado";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_pago' => $idPago,
            'id_academia' => $idAcademia
        ]);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function sumarAplicadasHastaFecha(
        string $idObligacion,
        string $idAcademia,
        string $fechaLimite
    ): string {
        $sql = "SELECT COALESCE(SUM(i.monto_imputado_usd), 0.00) AS total
                FROM negocio.imputacion_pago i
                INNER JOIN negocio.pago p ON p.id = i.id_pago AND p.id_academia = i.id_academia
                WHERE i.id_obligacion = :id_obligacion
                  AND i.id_academia = :id_academia
                  AND i.estado = 'aplicada'
                  AND p.estado = 'confirmado'
                  AND p.fecha_recepcion <= :fecha_limite";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_obligacion' => $idObligacion,
            'id_academia' => $idAcademia,
            'fecha_limite' => $fechaLimite
        ]);

        return (string)($stmt->fetchColumn() ?: '0.00');
    }
}

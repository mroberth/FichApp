<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class AjusteObligacionRepository
{
    public function __construct(private PDO $db) {}

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.ajuste_obligacion (
                    id_academia, id_obligacion, tipo_ajuste, monto_usd,
                    motivo, id_usuario_aprobador, id_ajuste_revertido
                ) VALUES (
                    :id_academia, :id_obligacion, :tipo_ajuste, :monto_usd,
                    :motivo, :id_usuario_aprobador, :id_ajuste_revertido
                ) RETURNING id, id_academia, id_obligacion, tipo_ajuste, monto_usd,
                            motivo, id_usuario_aprobador, id_ajuste_revertido, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'id_obligacion' => $datos['id_obligacion'],
            'tipo_ajuste' => $datos['tipo_ajuste'],
            'monto_usd' => $datos['monto_usd'],
            'motivo' => $datos['motivo'],
            'id_usuario_aprobador' => $datos['id_usuario_aprobador'],
            'id_ajuste_revertido' => $datos['id_ajuste_revertido'] ?? null
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function listarPorObligacion(string $idObligacion, string $idAcademia): array
    {
        $sql = "SELECT a.id, a.id_academia, a.id_obligacion, a.tipo_ajuste,
                       a.monto_usd, a.motivo, a.id_usuario_aprobador,
                       a.id_ajuste_revertido, a.creado_en,
                       CONCAT(u.nombre, ' ', u.apellido) AS aprobador_nombre
                FROM negocio.ajuste_obligacion a
                LEFT JOIN seguridad.usuario u ON u.id = a.id_usuario_aprobador
                WHERE a.id_obligacion = :id_obligacion
                  AND a.id_academia = :id_academia
                ORDER BY a.creado_en ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_obligacion' => $idObligacion,
            'id_academia' => $idAcademia
        ]);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function buscarDescuentoProntoPagoActivo(string $idObligacion, string $idAcademia): ?array
    {
        $sql = "SELECT a.id, a.id_academia, a.id_obligacion, a.tipo_ajuste,
                       a.monto_usd, a.motivo, a.creado_en
                FROM negocio.ajuste_obligacion a
                WHERE a.id_obligacion = :id_obligacion
                  AND a.id_academia = :id_academia
                  AND a.tipo_ajuste = 'descuento_pronto_pago'
                  AND NOT EXISTS (
                      SELECT 1
                      FROM negocio.ajuste_obligacion rev
                      WHERE rev.id_ajuste_revertido = a.id
                        AND rev.tipo_ajuste = 'reversion'
                  )
                ORDER BY a.creado_en DESC
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_obligacion' => $idObligacion,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }
}

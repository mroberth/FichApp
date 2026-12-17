<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class TasaCambioRepository
{
    public function __construct(private PDO $db) {}

    public function obtenerVigente(
        string $idAcademia,
        string $monedaBase = 'USD',
        string $monedaCotizada = 'VES'
    ): ?array {
        $sql = "SELECT t.id, t.id_academia, TRIM(t.moneda_base) AS moneda_base,
                       TRIM(t.moneda_cotizada) AS moneda_cotizada, t.valor_tasa,
                       t.vigente_desde, t.fuente, t.id_usuario_registro, t.creado_en,
                       CONCAT(u.nombre, ' ', u.apellido) AS usuario_registro_nombre
                FROM negocio.tasa_cambio t
                LEFT JOIN seguridad.usuario u ON u.id = t.id_usuario_registro
                WHERE (t.id_academia = :id_academia OR t.id_academia IS NULL)
                  AND TRIM(t.moneda_base) = :moneda_base
                  AND TRIM(t.moneda_cotizada) = :moneda_cotizada
                  AND t.vigente_desde <= CURRENT_TIMESTAMP
                ORDER BY t.vigente_desde DESC, t.creado_en DESC
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'moneda_base' => $monedaBase,
            'moneda_cotizada' => $monedaCotizada
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function buscarSincronizadaHoy(
        string $idAcademia,
        string $monedaBase = 'USD',
        string $monedaCotizada = 'VES'
    ): ?array {
        $sql = "SELECT t.id, t.id_academia, TRIM(t.moneda_base) AS moneda_base,
                       TRIM(t.moneda_cotizada) AS moneda_cotizada, t.valor_tasa,
                       t.vigente_desde, t.fuente, t.id_usuario_registro, t.creado_en
                FROM negocio.tasa_cambio t
                WHERE (t.id_academia = :id_academia OR t.id_academia IS NULL)
                  AND TRIM(t.moneda_base) = :moneda_base
                  AND TRIM(t.moneda_cotizada) = :moneda_cotizada
                  AND t.fuente = 'BCV_API'
                  AND (t.creado_en AT TIME ZONE 'America/Caracas')::date = (CURRENT_TIMESTAMP AT TIME ZONE 'America/Caracas')::date
                ORDER BY t.creado_en DESC
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'moneda_base' => $monedaBase,
            'moneda_cotizada' => $monedaCotizada
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function buscarPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT t.id, t.id_academia, TRIM(t.moneda_base) AS moneda_base,
                       TRIM(t.moneda_cotizada) AS moneda_cotizada, t.valor_tasa,
                       t.vigente_desde, t.fuente, t.id_usuario_registro, t.creado_en
                FROM negocio.tasa_cambio t
                WHERE t.id = :id
                  AND (t.id_academia = :id_academia OR t.id_academia IS NULL)
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function listarPorAcademia(string $idAcademia, int $limite = 30, int $offset = 0): array
    {
        $sql = "SELECT t.id, t.id_academia, TRIM(t.moneda_base) AS moneda_base,
                       TRIM(t.moneda_cotizada) AS moneda_cotizada, t.valor_tasa,
                       t.vigente_desde, t.fuente, t.id_usuario_registro, t.creado_en,
                       CONCAT(u.nombre, ' ', u.apellido) AS usuario_registro_nombre
                FROM negocio.tasa_cambio t
                LEFT JOIN seguridad.usuario u ON u.id = t.id_usuario_registro
                WHERE (t.id_academia = :id_academia OR t.id_academia IS NULL)
                ORDER BY t.vigente_desde DESC, t.creado_en DESC
                LIMIT :limite OFFSET :offset";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue('id_academia', $idAcademia);
        $stmt->bindValue('limite', $limite, PDO::PARAM_INT);
        $stmt->bindValue('offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function contarPorAcademia(string $idAcademia): int
    {
        $sql = "SELECT COUNT(*)::INT
                FROM negocio.tasa_cambio
                WHERE (id_academia = :id_academia OR id_academia IS NULL)";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id_academia' => $idAcademia]);

        return (int)$stmt->fetchColumn();
    }

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.tasa_cambio (
                    id_academia, moneda_base, moneda_cotizada, valor_tasa,
                    vigente_desde, fuente, id_usuario_registro
                ) VALUES (
                    :id_academia, :moneda_base, :moneda_cotizada, :valor_tasa,
                    :vigente_desde, :fuente, :id_usuario_registro
                ) RETURNING id, id_academia, TRIM(moneda_base) AS moneda_base,
                            TRIM(moneda_cotizada) AS moneda_cotizada, valor_tasa,
                            vigente_desde, fuente, id_usuario_registro, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'moneda_base' => $datos['moneda_base'],
            'moneda_cotizada' => $datos['moneda_cotizada'],
            'valor_tasa' => $datos['valor_tasa'],
            'vigente_desde' => $datos['vigente_desde'],
            'fuente' => $datos['fuente'],
            'id_usuario_registro' => $datos['id_usuario_registro']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
}

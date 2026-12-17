<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class PoliticaCobranzaRepository
{
    public function __construct(private PDO $db) {}

    public function obtenerVigente(string $idAcademia, ?string $fechaReferencia = null): ?array
    {
        $fecha = $fechaReferencia ?? date('Y-m-d');

        $sql = "SELECT p.id, p.id_academia, p.nombre, p.monto_ordinario_usd,
                       p.aplica_pronto_pago, p.monto_pronto_pago_usd,
                       p.dia_limite_pronto_pago, p.dia_vencimiento_ordinario,
                       p.vigente_desde, p.vigente_hasta, p.id_usuario_creador,
                       p.creado_en, p.actualizado_en
                FROM negocio.politica_cobranza p
                WHERE p.id_academia = :id_academia
                  AND p.vigente_desde <= :fecha_ref_desde
                  AND (p.vigente_hasta IS NULL OR p.vigente_hasta >= :fecha_ref_hasta)
                ORDER BY p.vigente_desde DESC, p.creado_en DESC
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'fecha_ref_desde' => $fecha,
            'fecha_ref_hasta' => $fecha
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ? $this->formatear($registro) : null;
    }

    public function buscarPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT p.id, p.id_academia, p.nombre, p.monto_ordinario_usd,
                       p.aplica_pronto_pago, p.monto_pronto_pago_usd,
                       p.dia_limite_pronto_pago, p.dia_vencimiento_ordinario,
                       p.vigente_desde, p.vigente_hasta, p.id_usuario_creador,
                       p.creado_en, p.actualizado_en
                FROM negocio.politica_cobranza p
                WHERE p.id = :id
                  AND p.id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ? $this->formatear($registro) : null;
    }

    public function listarPorAcademia(
        string $idAcademia,
        bool $soloVigentes = false,
        int $limite = 50,
        int $offset = 0
    ): array {
        $sql = "SELECT p.id, p.id_academia, p.nombre, p.monto_ordinario_usd,
                       p.aplica_pronto_pago, p.monto_pronto_pago_usd,
                       p.dia_limite_pronto_pago, p.dia_vencimiento_ordinario,
                       p.vigente_desde, p.vigente_hasta, p.id_usuario_creador,
                       p.creado_en, p.actualizado_en
                FROM negocio.politica_cobranza p
                WHERE p.id_academia = :id_academia";

        if ($soloVigentes) {
            $sql .= " AND p.vigente_desde <= CURRENT_DATE AND (p.vigente_hasta IS NULL OR p.vigente_hasta >= CURRENT_DATE)";
        }

        $sql .= " ORDER BY p.vigente_desde DESC, p.creado_en DESC LIMIT :limite OFFSET :offset";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue('id_academia', $idAcademia);
        $stmt->bindValue('limite', $limite, PDO::PARAM_INT);
        $stmt->bindValue('offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        return array_map(fn(array $fila): array => $this->formatear($fila), $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    public function contarPorAcademia(string $idAcademia, bool $soloVigentes = false): int
    {
        $sql = "SELECT COUNT(*)::INT
                FROM negocio.politica_cobranza
                WHERE id_academia = :id_academia";

        if ($soloVigentes) {
            $sql .= " AND vigente_desde <= CURRENT_DATE AND (vigente_hasta IS NULL OR vigente_hasta >= CURRENT_DATE)";
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id_academia' => $idAcademia]);

        return (int)$stmt->fetchColumn();
    }

    public function cerrarVigenciasAbiertasAnteriores(
        string $idAcademia,
        string $fechaInicioNueva,
        ?string $excluirId = null
    ): void {
        $fechaCierre = date('Y-m-d', strtotime($fechaInicioNueva . ' -1 day'));

        $sql = "UPDATE negocio.politica_cobranza
                SET vigente_hasta = CASE
                        WHEN vigente_desde <= :fecha_cierre_cmp THEN :fecha_cierre_val
                        ELSE vigente_desde
                    END
                WHERE id_academia = :id_academia
                  AND vigente_hasta IS NULL
                  AND vigente_desde <= :fecha_inicio_nueva";

        $params = [
            'id_academia' => $idAcademia,
            'fecha_cierre_cmp' => $fechaCierre,
            'fecha_cierre_val' => $fechaCierre,
            'fecha_inicio_nueva' => $fechaInicioNueva
        ];

        if ($excluirId !== null) {
            $sql .= " AND id != :excluir_id";
            $params['excluir_id'] = $excluirId;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
    }

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.politica_cobranza (
                    id_academia, nombre, monto_ordinario_usd, aplica_pronto_pago,
                    monto_pronto_pago_usd, dia_limite_pronto_pago, dia_vencimiento_ordinario,
                    vigente_desde, vigente_hasta, id_usuario_creador
                ) VALUES (
                    :id_academia, :nombre, :monto_ordinario_usd, :aplica_pronto_pago,
                    :monto_pronto_pago_usd, :dia_limite_pronto_pago, :dia_vencimiento_ordinario,
                    :vigente_desde, :vigente_hasta, :id_usuario_creador
                ) RETURNING id, id_academia, nombre, monto_ordinario_usd, aplica_pronto_pago,
                            monto_pronto_pago_usd, dia_limite_pronto_pago, dia_vencimiento_ordinario,
                            vigente_desde, vigente_hasta, id_usuario_creador, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue('id_academia', $datos['id_academia']);
        $stmt->bindValue('nombre', $datos['nombre']);
        $stmt->bindValue('monto_ordinario_usd', $datos['monto_ordinario_usd']);
        $stmt->bindValue('aplica_pronto_pago', (bool)$datos['aplica_pronto_pago'], PDO::PARAM_BOOL);
        $stmt->bindValue('monto_pronto_pago_usd', $datos['monto_pronto_pago_usd']);
        $stmt->bindValue('dia_limite_pronto_pago', $datos['dia_limite_pronto_pago'], $datos['dia_limite_pronto_pago'] === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
        $stmt->bindValue('dia_vencimiento_ordinario', (int)$datos['dia_vencimiento_ordinario'], PDO::PARAM_INT);
        $stmt->bindValue('vigente_desde', $datos['vigente_desde']);
        $stmt->bindValue('vigente_hasta', $datos['vigente_hasta']);
        $stmt->bindValue('id_usuario_creador', $datos['id_usuario_creador']);
        $stmt->execute();

        return $this->formatear($stmt->fetch(PDO::FETCH_ASSOC));
    }

    public function actualizar(string $id, string $idAcademia, array $datos): ?array
    {
        $sql = "UPDATE negocio.politica_cobranza
                SET nombre = :nombre,
                    monto_ordinario_usd = :monto_ordinario_usd,
                    aplica_pronto_pago = :aplica_pronto_pago,
                    monto_pronto_pago_usd = :monto_pronto_pago_usd,
                    dia_limite_pronto_pago = :dia_limite_pronto_pago,
                    dia_vencimiento_ordinario = :dia_vencimiento_ordinario,
                    vigente_desde = :vigente_desde,
                    vigente_hasta = :vigente_hasta
                WHERE id = :id
                  AND id_academia = :id_academia
                RETURNING id, id_academia, nombre, monto_ordinario_usd, aplica_pronto_pago,
                          monto_pronto_pago_usd, dia_limite_pronto_pago, dia_vencimiento_ordinario,
                          vigente_desde, vigente_hasta, id_usuario_creador, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue('id', $id);
        $stmt->bindValue('id_academia', $idAcademia);
        $stmt->bindValue('nombre', $datos['nombre']);
        $stmt->bindValue('monto_ordinario_usd', $datos['monto_ordinario_usd']);
        $stmt->bindValue('aplica_pronto_pago', (bool)$datos['aplica_pronto_pago'], PDO::PARAM_BOOL);
        $stmt->bindValue('monto_pronto_pago_usd', $datos['monto_pronto_pago_usd']);
        $stmt->bindValue('dia_limite_pronto_pago', $datos['dia_limite_pronto_pago'], $datos['dia_limite_pronto_pago'] === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
        $stmt->bindValue('dia_vencimiento_ordinario', (int)$datos['dia_vencimiento_ordinario'], PDO::PARAM_INT);
        $stmt->bindValue('vigente_desde', $datos['vigente_desde']);
        $stmt->bindValue('vigente_hasta', $datos['vigente_hasta']);
        $stmt->execute();

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ? $this->formatear($registro) : null;
    }

    private function formatear(array $fila): array
    {
        $fila['aplica_pronto_pago'] = (bool)$fila['aplica_pronto_pago'];
        $fila['dia_limite_pronto_pago'] = $fila['dia_limite_pronto_pago'] !== null ? (int)$fila['dia_limite_pronto_pago'] : null;
        $fila['dia_vencimiento_ordinario'] = (int)$fila['dia_vencimiento_ordinario'];
        return $fila;
    }
}

<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class GastoRepository
{
    public function __construct(private PDO $db) {}

    public function buscarPorClaveIdempotencia(string $claveIdempotencia, string $idAcademia): ?array
    {
        $sql = "SELECT g.id, g.id_academia, g.categoria, g.concepto, g.monto_original,
                       TRIM(g.moneda) AS moneda, g.equivalente_usd, g.id_tasa_cambio,
                       g.valor_tasa_aplicada, g.metodo_pago, g.referencia, g.beneficiario,
                       g.comprobante_url, g.fecha_gasto, g.id_usuario_registro, g.estado,
                       g.fecha_anulacion, g.id_usuario_anulacion, g.motivo_anulacion,
                       g.clave_idempotencia, g.creado_en, g.actualizado_en
                FROM negocio.gasto g
                WHERE g.clave_idempotencia = :clave_idempotencia
                  AND g.id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'clave_idempotencia' => $claveIdempotencia,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function buscarPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT g.id, g.id_academia, g.categoria, g.concepto, g.monto_original,
                       TRIM(g.moneda) AS moneda, g.equivalente_usd, g.id_tasa_cambio,
                       g.valor_tasa_aplicada, g.metodo_pago, g.referencia, g.beneficiario,
                       g.comprobante_url, g.fecha_gasto, g.id_usuario_registro, g.estado,
                       g.fecha_anulacion, g.id_usuario_anulacion, g.motivo_anulacion,
                       g.clave_idempotencia, g.creado_en, g.actualizado_en,
                       CONCAT(u.nombre, ' ', u.apellido) AS usuario_registro_nombre
                FROM negocio.gasto g
                LEFT JOIN seguridad.usuario u ON u.id = g.id_usuario_registro
                WHERE g.id = :id
                  AND g.id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function listarPorAcademia(
        string $idAcademia,
        ?string $categoria = null,
        ?string $estado = null,
        ?string $moneda = null,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null,
        int $limite = 50,
        int $offset = 0
    ): array {
        $sql = "SELECT g.id, g.id_academia, g.categoria, g.concepto, g.monto_original,
                       TRIM(g.moneda) AS moneda, g.equivalente_usd, g.id_tasa_cambio,
                       g.valor_tasa_aplicada, g.metodo_pago, g.referencia, g.beneficiario,
                       g.comprobante_url, g.fecha_gasto, g.id_usuario_registro, g.estado,
                       g.fecha_anulacion, g.motivo_anulacion, g.clave_idempotencia,
                       g.creado_en, g.actualizado_en,
                       CONCAT(u.nombre, ' ', u.apellido) AS usuario_registro_nombre
                FROM negocio.gasto g
                LEFT JOIN seguridad.usuario u ON u.id = g.id_usuario_registro
                WHERE g.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($categoria !== null && $categoria !== '') {
            $sql .= " AND g.categoria = :categoria";
            $params['categoria'] = $categoria;
        }

        if ($estado !== null && $estado !== '') {
            $sql .= " AND g.estado = :estado";
            $params['estado'] = $estado;
        }

        if ($moneda !== null && $moneda !== '') {
            $sql .= " AND TRIM(g.moneda) = :moneda";
            $params['moneda'] = strtoupper($moneda);
        }

        if ($fechaDesde !== null && $fechaDesde !== '') {
            $sql .= " AND g.fecha_gasto >= :fecha_desde";
            $params['fecha_desde'] = $fechaDesde;
        }

        if ($fechaHasta !== null && $fechaHasta !== '') {
            $sql .= " AND g.fecha_gasto <= :fecha_hasta";
            $params['fecha_hasta'] = $fechaHasta;
        }

        $sql .= " ORDER BY g.fecha_gasto DESC, g.creado_en DESC LIMIT :limite OFFSET :offset";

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
        ?string $categoria = null,
        ?string $estado = null,
        ?string $moneda = null,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null
    ): int {
        $sql = "SELECT COUNT(*)::INT
                FROM negocio.gasto g
                WHERE g.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($categoria !== null && $categoria !== '') {
            $sql .= " AND g.categoria = :categoria";
            $params['categoria'] = $categoria;
        }

        if ($estado !== null && $estado !== '') {
            $sql .= " AND g.estado = :estado";
            $params['estado'] = $estado;
        }

        if ($moneda !== null && $moneda !== '') {
            $sql .= " AND TRIM(g.moneda) = :moneda";
            $params['moneda'] = strtoupper($moneda);
        }

        if ($fechaDesde !== null && $fechaDesde !== '') {
            $sql .= " AND g.fecha_gasto >= :fecha_desde";
            $params['fecha_desde'] = $fechaDesde;
        }

        if ($fechaHasta !== null && $fechaHasta !== '') {
            $sql .= " AND g.fecha_gasto <= :fecha_hasta";
            $params['fecha_hasta'] = $fechaHasta;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (int)$stmt->fetchColumn();
    }

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.gasto (
                    id_academia, categoria, concepto, monto_original, moneda,
                    equivalente_usd, id_tasa_cambio, valor_tasa_aplicada,
                    metodo_pago, referencia, beneficiario, comprobante_url,
                    fecha_gasto, id_usuario_registro, estado, clave_idempotencia
                ) VALUES (
                    :id_academia, :categoria, :concepto, :monto_original, :moneda,
                    :equivalente_usd, :id_tasa_cambio, :valor_tasa_aplicada,
                    :metodo_pago, :referencia, :beneficiario, :comprobante_url,
                    :fecha_gasto, :id_usuario_registro, 'activo', :clave_idempotencia
                ) RETURNING id, id_academia, categoria, concepto, monto_original,
                            TRIM(moneda) AS moneda, equivalente_usd, id_tasa_cambio,
                            valor_tasa_aplicada, metodo_pago, referencia, beneficiario,
                            comprobante_url, fecha_gasto, id_usuario_registro, estado,
                            clave_idempotencia, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'categoria' => $datos['categoria'],
            'concepto' => $datos['concepto'],
            'monto_original' => $datos['monto_original'],
            'moneda' => $datos['moneda'],
            'equivalente_usd' => $datos['equivalente_usd'],
            'id_tasa_cambio' => $datos['id_tasa_cambio'],
            'valor_tasa_aplicada' => $datos['valor_tasa_aplicada'],
            'metodo_pago' => $datos['metodo_pago'],
            'referencia' => $datos['referencia'],
            'beneficiario' => $datos['beneficiario'],
            'comprobante_url' => $datos['comprobante_url'],
            'fecha_gasto' => $datos['fecha_gasto'],
            'id_usuario_registro' => $datos['id_usuario_registro'],
            'clave_idempotencia' => $datos['clave_idempotencia']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function anular(
        string $id,
        string $idAcademia,
        string $idUsuarioAnulacion,
        string $motivoAnulacion
    ): ?array {
        $sql = "UPDATE negocio.gasto
                SET estado = 'anulado',
                    fecha_anulacion = CURRENT_TIMESTAMP,
                    id_usuario_anulacion = :id_usuario_anulacion,
                    motivo_anulacion = :motivo_anulacion
                WHERE id = :id
                  AND id_academia = :id_academia
                  AND estado = 'activo'
                RETURNING id, id_academia, categoria, concepto, monto_original,
                          TRIM(moneda) AS moneda, equivalente_usd, estado,
                          fecha_anulacion, id_usuario_anulacion, motivo_anulacion, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'id_usuario_anulacion' => $idUsuarioAnulacion,
            'motivo_anulacion' => $motivoAnulacion
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function obtenerResumenEgresos(string $idAcademia, string $fechaDesde, string $fechaHasta): array
    {
        $sqlTotal = "SELECT COALESCE(SUM(equivalente_usd), 0.00) AS total_usd,
                            COUNT(*)::INT AS total_operaciones
                     FROM negocio.gasto
                     WHERE id_academia = :id_academia
                       AND estado = 'activo'
                       AND fecha_gasto BETWEEN :fecha_desde AND :fecha_hasta";

        $stmtTotal = $this->db->prepare($sqlTotal);
        $stmtTotal->execute([
            'id_academia' => $idAcademia,
            'fecha_desde' => $fechaDesde,
            'fecha_hasta' => $fechaHasta
        ]);
        $totales = $stmtTotal->fetch(PDO::FETCH_ASSOC);

        $sqlCategoria = "SELECT categoria,
                                COALESCE(SUM(equivalente_usd), 0.00) AS total_usd,
                                COUNT(*)::INT AS operaciones
                         FROM negocio.gasto
                         WHERE id_academia = :id_academia
                           AND estado = 'activo'
                           AND fecha_gasto BETWEEN :fecha_desde AND :fecha_hasta
                         GROUP BY categoria
                         ORDER BY total_usd DESC";

        $stmtCat = $this->db->prepare($sqlCategoria);
        $stmtCat->execute([
            'id_academia' => $idAcademia,
            'fecha_desde' => $fechaDesde,
            'fecha_hasta' => $fechaHasta
        ]);
        $porCategoria = array_map(function (array $fila): array {
            $fila['operaciones'] = (int)$fila['operaciones'];
            return $fila;
        }, $stmtCat->fetchAll(PDO::FETCH_ASSOC));

        return [
            'total_usd' => (string)($totales['total_usd'] ?? '0.00'),
            'total_operaciones' => (int)($totales['total_operaciones'] ?? 0),
            'por_categoria' => $porCategoria
        ];
    }
}

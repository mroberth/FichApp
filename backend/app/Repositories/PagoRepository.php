<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class PagoRepository
{
    public function __construct(private PDO $db) {}

    public function buscarPorClaveIdempotencia(string $claveIdempotencia, string $idAcademia): ?array
    {
        $sql = "SELECT p.id, p.id_academia, p.id_representante, p.monto_recibido,
                       TRIM(p.moneda_recibida) AS moneda_recibida, p.equivalente_usd,
                       p.id_tasa_cambio, p.valor_tasa_aplicada, p.metodo_pago,
                       p.referencia, p.comprobante_url, p.fecha_recepcion, p.fecha_registro,
                       p.id_usuario_registro, p.estado, p.clave_idempotencia,
                       p.fecha_reversion, p.id_usuario_reversion, p.motivo_reversion, p.creado_en,
                       r.nombre AS representante_nombre, r.apellido AS representante_apellido,
                       r.tipo_cedula AS representante_tipo_cedula, r.cedula AS representante_cedula
                FROM negocio.pago p
                INNER JOIN negocio.representante r ON r.id = p.id_representante AND r.id_academia = p.id_academia
                WHERE p.clave_idempotencia = :clave_idempotencia
                  AND p.id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'clave_idempotencia' => $claveIdempotencia,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function buscarPorIdYAcademia(string $id, string $idAcademia, bool $bloquear = false): ?array
    {
        $sql = "SELECT p.id, p.id_academia, p.id_representante, p.monto_recibido,
                       TRIM(p.moneda_recibida) AS moneda_recibida, p.equivalente_usd,
                       p.id_tasa_cambio, p.valor_tasa_aplicada, p.metodo_pago,
                       p.referencia, p.comprobante_url, p.fecha_recepcion, p.fecha_registro,
                       p.id_usuario_registro, p.estado, p.clave_idempotencia,
                       p.fecha_reversion, p.id_usuario_reversion, p.motivo_reversion, p.creado_en,
                       r.nombre AS representante_nombre, r.apellido AS representante_apellido,
                       r.tipo_cedula AS representante_tipo_cedula, r.cedula AS representante_cedula,
                       r.telefono AS representante_telefono,
                       a.nombre AS academia_nombre, a.documento_fiscal AS academia_documento_fiscal,
                       a.telefono AS academia_telefono, a.correo AS academia_correo,
                       CONCAT(u.nombre, ' ', u.apellido) AS usuario_registro_nombre
                FROM negocio.pago p
                INNER JOIN seguridad.academia a ON a.id = p.id_academia
                INNER JOIN negocio.representante r ON r.id = p.id_representante AND r.id_academia = p.id_academia
                LEFT JOIN seguridad.usuario u ON u.id = p.id_usuario_registro
                WHERE p.id = :id
                  AND p.id_academia = :id_academia
                LIMIT 1";

        if ($bloquear) {
            $sql .= " FOR UPDATE OF p";
        }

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
        ?string $idRepresentante = null,
        ?string $estado = null,
        ?string $metodoPago = null,
        ?string $moneda = null,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null,
        int $limite = 50,
        int $offset = 0
    ): array {
        $sql = "SELECT p.id, p.id_academia, p.id_representante, p.monto_recibido,
                       TRIM(p.moneda_recibida) AS moneda_recibida, p.equivalente_usd,
                       p.id_tasa_cambio, p.valor_tasa_aplicada, p.metodo_pago,
                       p.referencia, p.comprobante_url, p.fecha_recepcion, p.fecha_registro,
                       p.id_usuario_registro, p.estado, p.clave_idempotencia,
                       p.fecha_reversion, p.motivo_reversion, p.creado_en,
                       r.nombre AS representante_nombre, r.apellido AS representante_apellido,
                       r.tipo_cedula AS representante_tipo_cedula, r.cedula AS representante_cedula,
                       COUNT(i.id) FILTER (WHERE i.estado = 'aplicada')::INT AS total_imputaciones
                FROM negocio.pago p
                INNER JOIN negocio.representante r ON r.id = p.id_representante AND r.id_academia = p.id_academia
                LEFT JOIN negocio.imputacion_pago i ON i.id_pago = p.id AND i.id_academia = p.id_academia
                WHERE p.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($idRepresentante !== null && $idRepresentante !== '') {
            $sql .= " AND p.id_representante = :id_representante";
            $params['id_representante'] = $idRepresentante;
        }

        if ($estado !== null && $estado !== '') {
            $sql .= " AND p.estado = :estado";
            $params['estado'] = $estado;
        }

        if ($metodoPago !== null && $metodoPago !== '') {
            $sql .= " AND p.metodo_pago = :metodo_pago";
            $params['metodo_pago'] = $metodoPago;
        }

        if ($moneda !== null && $moneda !== '') {
            $sql .= " AND TRIM(p.moneda_recibida) = :moneda";
            $params['moneda'] = strtoupper($moneda);
        }

        if ($fechaDesde !== null && $fechaDesde !== '') {
            $sql .= " AND p.fecha_recepcion::date >= :fecha_desde";
            $params['fecha_desde'] = $fechaDesde;
        }

        if ($fechaHasta !== null && $fechaHasta !== '') {
            $sql .= " AND p.fecha_recepcion::date <= :fecha_hasta";
            $params['fecha_hasta'] = $fechaHasta;
        }

        $sql .= " GROUP BY p.id, r.id ORDER BY p.fecha_recepcion DESC, p.creado_en DESC LIMIT :limite OFFSET :offset";

        $stmt = $this->db->prepare($sql);
        foreach ($params as $clave => $valor) {
            $stmt->bindValue($clave, $valor);
        }
        $stmt->bindValue('limite', $limite, PDO::PARAM_INT);
        $stmt->bindValue('offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);
        return array_map(function (array $fila): array {
            $fila['total_imputaciones'] = (int)$fila['total_imputaciones'];
            return $fila;
        }, $filas);
    }

    public function contarPorAcademia(
        string $idAcademia,
        ?string $idRepresentante = null,
        ?string $estado = null,
        ?string $metodoPago = null,
        ?string $moneda = null,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null
    ): int {
        $sql = "SELECT COUNT(*)::INT
                FROM negocio.pago p
                WHERE p.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($idRepresentante !== null && $idRepresentante !== '') {
            $sql .= " AND p.id_representante = :id_representante";
            $params['id_representante'] = $idRepresentante;
        }

        if ($estado !== null && $estado !== '') {
            $sql .= " AND p.estado = :estado";
            $params['estado'] = $estado;
        }

        if ($metodoPago !== null && $metodoPago !== '') {
            $sql .= " AND p.metodo_pago = :metodo_pago";
            $params['metodo_pago'] = $metodoPago;
        }

        if ($moneda !== null && $moneda !== '') {
            $sql .= " AND TRIM(p.moneda_recibida) = :moneda";
            $params['moneda'] = strtoupper($moneda);
        }

        if ($fechaDesde !== null && $fechaDesde !== '') {
            $sql .= " AND p.fecha_recepcion::date >= :fecha_desde";
            $params['fecha_desde'] = $fechaDesde;
        }

        if ($fechaHasta !== null && $fechaHasta !== '') {
            $sql .= " AND p.fecha_recepcion::date <= :fecha_hasta";
            $params['fecha_hasta'] = $fechaHasta;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (int)$stmt->fetchColumn();
    }

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.pago (
                    id_academia, id_representante, monto_recibido, moneda_recibida,
                    equivalente_usd, id_tasa_cambio, valor_tasa_aplicada, metodo_pago,
                    referencia, comprobante_url, fecha_recepcion, id_usuario_registro,
                    estado, clave_idempotencia
                ) VALUES (
                    :id_academia, :id_representante, :monto_recibido, :moneda_recibida,
                    :equivalente_usd, :id_tasa_cambio, :valor_tasa_aplicada, :metodo_pago,
                    :referencia, :comprobante_url, :fecha_recepcion, :id_usuario_registro,
                    'confirmado', :clave_idempotencia
                ) RETURNING id, id_academia, id_representante, monto_recibido,
                            TRIM(moneda_recibida) AS moneda_recibida, equivalente_usd,
                            id_tasa_cambio, valor_tasa_aplicada, metodo_pago,
                            referencia, comprobante_url, fecha_recepcion, fecha_registro,
                            id_usuario_registro, estado, clave_idempotencia, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'id_representante' => $datos['id_representante'],
            'monto_recibido' => $datos['monto_recibido'],
            'moneda_recibida' => $datos['moneda_recibida'],
            'equivalente_usd' => $datos['equivalente_usd'],
            'id_tasa_cambio' => $datos['id_tasa_cambio'],
            'valor_tasa_aplicada' => $datos['valor_tasa_aplicada'],
            'metodo_pago' => $datos['metodo_pago'],
            'referencia' => $datos['referencia'],
            'comprobante_url' => $datos['comprobante_url'],
            'fecha_recepcion' => $datos['fecha_recepcion'],
            'id_usuario_registro' => $datos['id_usuario_registro'],
            'clave_idempotencia' => $datos['clave_idempotencia']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function marcarRevertido(
        string $id,
        string $idAcademia,
        string $idUsuarioReversion,
        string $motivoReversion
    ): ?array {
        $sql = "UPDATE negocio.pago
                SET estado = 'revertido',
                    fecha_reversion = CURRENT_TIMESTAMP,
                    id_usuario_reversion = :id_usuario_reversion,
                    motivo_reversion = :motivo_reversion
                WHERE id = :id
                  AND id_academia = :id_academia
                  AND estado = 'confirmado'
                RETURNING id, id_academia, id_representante, monto_recibido,
                          TRIM(moneda_recibida) AS moneda_recibida, equivalente_usd,
                          estado, fecha_reversion, id_usuario_reversion, motivo_reversion";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'id_usuario_reversion' => $idUsuarioReversion,
            'motivo_reversion' => $motivoReversion
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function obtenerResumenIngresos(string $idAcademia, string $fechaDesde, string $fechaHasta): array
    {
        $sqlTotal = "SELECT COALESCE(SUM(equivalente_usd), 0.00) AS total_usd,
                            COUNT(*)::INT AS total_operaciones
                     FROM negocio.pago
                     WHERE id_academia = :id_academia
                       AND estado = 'confirmado'
                       AND fecha_recepcion::date BETWEEN :fecha_desde AND :fecha_hasta";

        $stmtTotal = $this->db->prepare($sqlTotal);
        $stmtTotal->execute([
            'id_academia' => $idAcademia,
            'fecha_desde' => $fechaDesde,
            'fecha_hasta' => $fechaHasta
        ]);
        $totales = $stmtTotal->fetch(PDO::FETCH_ASSOC);

        $sqlPorMetodo = "SELECT metodo_pago,
                                TRIM(moneda_recibida) AS moneda,
                                COALESCE(SUM(monto_recibido), 0.00) AS total_original,
                                COALESCE(SUM(equivalente_usd), 0.00) AS total_usd,
                                COUNT(*)::INT AS operaciones
                         FROM negocio.pago
                         WHERE id_academia = :id_academia
                           AND estado = 'confirmado'
                           AND fecha_recepcion::date BETWEEN :fecha_desde AND :fecha_hasta
                         GROUP BY metodo_pago, TRIM(moneda_recibida)
                         ORDER BY total_usd DESC";

        $stmtMetodo = $this->db->prepare($sqlPorMetodo);
        $stmtMetodo->execute([
            'id_academia' => $idAcademia,
            'fecha_desde' => $fechaDesde,
            'fecha_hasta' => $fechaHasta
        ]);
        $porMetodo = array_map(function (array $fila): array {
            $fila['operaciones'] = (int)$fila['operaciones'];
            return $fila;
        }, $stmtMetodo->fetchAll(PDO::FETCH_ASSOC));

        return [
            'total_usd' => (string)($totales['total_usd'] ?? '0.00'),
            'total_operaciones' => (int)($totales['total_operaciones'] ?? 0),
            'por_metodo' => $porMetodo
        ];
    }
}

<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class AuditoriaRepository
{
    public function __construct(private PDO $db) {}

    public function registrar(
        ?string $idAcademia,
        ?string $idUsuario,
        string $accion,
        string $tipoEntidad,
        string $idEntidad,
        array $metadatos = []
    ): void {
        $sql = "INSERT INTO seguridad.registro_auditoria (
                    id_academia, id_usuario, accion, tipo_entidad, id_entidad, metadatos
                ) VALUES (
                    :id_academia, :id_usuario, :accion, :tipo_entidad, :id_entidad, :metadatos::jsonb
                )";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_usuario' => $idUsuario,
            'accion' => $accion,
            'tipo_entidad' => $tipoEntidad,
            'id_entidad' => $idEntidad,
            'metadatos' => json_encode($metadatos, JSON_UNESCAPED_UNICODE)
        ]);
    }

    public function buscarPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT ra.id, ra.id_academia, ra.id_usuario, ra.accion,
                       ra.tipo_entidad, ra.id_entidad, ra.metadatos, ra.creado_en,
                       u.nombre AS usuario_nombre, u.apellido AS usuario_apellido,
                       u.nombre_usuario
                FROM seguridad.registro_auditoria ra
                LEFT JOIN seguridad.usuario u ON u.id = ra.id_usuario
                WHERE ra.id = :id
                  AND ra.id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $fila = $stmt->fetch(PDO::FETCH_ASSOC);
        return $fila ? $this->formatear($fila) : null;
    }

    public function listarPorAcademia(
        string $idAcademia,
        ?string $accion = null,
        ?string $tipoEntidad = null,
        ?string $idUsuario = null,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null,
        ?string $termino = null,
        int $limite = 50,
        int $offset = 0
    ): array {
        $sql = "SELECT ra.id, ra.id_academia, ra.id_usuario, ra.accion,
                       ra.tipo_entidad, ra.id_entidad, ra.metadatos, ra.creado_en,
                       u.nombre AS usuario_nombre, u.apellido AS usuario_apellido,
                       u.nombre_usuario
                FROM seguridad.registro_auditoria ra
                LEFT JOIN seguridad.usuario u ON u.id = ra.id_usuario
                WHERE ra.id_academia = :id_academia";

        $params = $this->aplicarFiltrosSql(
            $sql,
            $idAcademia,
            $accion,
            $tipoEntidad,
            $idUsuario,
            $fechaDesde,
            $fechaHasta,
            $termino
        );

        $sql .= " ORDER BY ra.creado_en DESC LIMIT :limite OFFSET :offset";

        $stmt = $this->db->prepare($sql);
        foreach ($params as $clave => $valor) {
            $stmt->bindValue($clave, $valor);
        }
        $stmt->bindValue('limite', $limite, PDO::PARAM_INT);
        $stmt->bindValue('offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        return array_map(fn(array $fila): array => $this->formatear($fila), $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    public function contarPorAcademia(
        string $idAcademia,
        ?string $accion = null,
        ?string $tipoEntidad = null,
        ?string $idUsuario = null,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null,
        ?string $termino = null
    ): int {
        $sql = "SELECT COUNT(*)::INT
                FROM seguridad.registro_auditoria ra
                LEFT JOIN seguridad.usuario u ON u.id = ra.id_usuario
                WHERE ra.id_academia = :id_academia";

        $params = $this->aplicarFiltrosSql(
            $sql,
            $idAcademia,
            $accion,
            $tipoEntidad,
            $idUsuario,
            $fechaDesde,
            $fechaHasta,
            $termino
        );

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (int)$stmt->fetchColumn();
    }

    public function listarFiltrosDisponibles(string $idAcademia): array
    {
        $sqlAcciones = "SELECT DISTINCT accion
                        FROM seguridad.registro_auditoria
                        WHERE id_academia = :id_academia
                        ORDER BY accion ASC";
        $stmtAcc = $this->db->prepare($sqlAcciones);
        $stmtAcc->execute(['id_academia' => $idAcademia]);
        $acciones = $stmtAcc->fetchAll(PDO::FETCH_COLUMN);

        $sqlEntidades = "SELECT DISTINCT tipo_entidad
                         FROM seguridad.registro_auditoria
                         WHERE id_academia = :id_academia
                         ORDER BY tipo_entidad ASC";
        $stmtEnt = $this->db->prepare($sqlEntidades);
        $stmtEnt->execute(['id_academia' => $idAcademia]);
        $entidades = $stmtEnt->fetchAll(PDO::FETCH_COLUMN);

        return [
            'acciones' => $acciones ?: [],
            'tipos_entidad' => $entidades ?: []
        ];
    }

    public function buscarPorIdGlobal(string $id): ?array
    {
        $sql = "SELECT ra.id, ra.id_academia, ra.id_usuario, ra.accion,
                       ra.tipo_entidad, ra.id_entidad, ra.metadatos, ra.creado_en,
                       u.nombre AS usuario_nombre, u.apellido AS usuario_apellido,
                       u.nombre_usuario,
                       a.nombre AS academia_nombre
                FROM seguridad.registro_auditoria ra
                LEFT JOIN seguridad.usuario u ON u.id = ra.id_usuario
                LEFT JOIN seguridad.academia a ON a.id = ra.id_academia
                WHERE ra.id = :id
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id' => $id]);

        $fila = $stmt->fetch(PDO::FETCH_ASSOC);
        return $fila ? $this->formatear($fila) : null;
    }

    public function listarGlobal(
        ?string $idAcademia = null,
        ?string $accion = null,
        ?string $tipoEntidad = null,
        ?string $idUsuario = null,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null,
        ?string $termino = null,
        int $limite = 50,
        int $offset = 0
    ): array {
        $sql = "SELECT ra.id, ra.id_academia, ra.id_usuario, ra.accion,
                       ra.tipo_entidad, ra.id_entidad, ra.metadatos, ra.creado_en,
                       u.nombre AS usuario_nombre, u.apellido AS usuario_apellido,
                       u.nombre_usuario,
                       a.nombre AS academia_nombre
                FROM seguridad.registro_auditoria ra
                LEFT JOIN seguridad.usuario u ON u.id = ra.id_usuario
                LEFT JOIN seguridad.academia a ON a.id = ra.id_academia
                WHERE 1=1";

        $params = $this->aplicarFiltrosGlobalSql(
            $sql,
            $idAcademia,
            $accion,
            $tipoEntidad,
            $idUsuario,
            $fechaDesde,
            $fechaHasta,
            $termino
        );

        $sql .= " ORDER BY ra.creado_en DESC LIMIT :limite OFFSET :offset";

        $stmt = $this->db->prepare($sql);
        foreach ($params as $clave => $valor) {
            $stmt->bindValue($clave, $valor);
        }
        $stmt->bindValue('limite', $limite, PDO::PARAM_INT);
        $stmt->bindValue('offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        return array_map(fn(array $fila): array => $this->formatear($fila), $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    public function contarGlobal(
        ?string $idAcademia = null,
        ?string $accion = null,
        ?string $tipoEntidad = null,
        ?string $idUsuario = null,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null,
        ?string $termino = null
    ): int {
        $sql = "SELECT COUNT(*)::INT
                FROM seguridad.registro_auditoria ra
                LEFT JOIN seguridad.usuario u ON u.id = ra.id_usuario
                LEFT JOIN seguridad.academia a ON a.id = ra.id_academia
                WHERE 1=1";

        $params = $this->aplicarFiltrosGlobalSql(
            $sql,
            $idAcademia,
            $accion,
            $tipoEntidad,
            $idUsuario,
            $fechaDesde,
            $fechaHasta,
            $termino
        );

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (int)$stmt->fetchColumn();
    }

    public function listarFiltrosDisponiblesGlobal(?string $idAcademia = null): array
    {
        $filtro = '';
        $params = [];
        if ($idAcademia !== null && $idAcademia !== '') {
            $filtro = ' WHERE id_academia = :id_academia';
            $params['id_academia'] = $idAcademia;
        }

        $stmtAcc = $this->db->prepare("SELECT DISTINCT accion FROM seguridad.registro_auditoria{$filtro} ORDER BY accion ASC");
        $stmtAcc->execute($params);
        $acciones = $stmtAcc->fetchAll(PDO::FETCH_COLUMN);

        $stmtEnt = $this->db->prepare("SELECT DISTINCT tipo_entidad FROM seguridad.registro_auditoria{$filtro} ORDER BY tipo_entidad ASC");
        $stmtEnt->execute($params);
        $entidades = $stmtEnt->fetchAll(PDO::FETCH_COLUMN);

        return [
            'acciones' => $acciones ?: [],
            'tipos_entidad' => $entidades ?: []
        ];
    }

    private function aplicarFiltrosGlobalSql(
        string &$sql,
        ?string $idAcademia,
        ?string $accion,
        ?string $tipoEntidad,
        ?string $idUsuario,
        ?string $fechaDesde,
        ?string $fechaHasta,
        ?string $termino
    ): array {
        $params = [];

        if ($idAcademia !== null && $idAcademia !== '') {
            $sql .= " AND ra.id_academia = :id_academia";
            $params['id_academia'] = $idAcademia;
        }

        if ($accion !== null && $accion !== '') {
            $sql .= " AND ra.accion = :accion";
            $params['accion'] = $accion;
        }

        if ($tipoEntidad !== null && $tipoEntidad !== '') {
            $sql .= " AND ra.tipo_entidad = :tipo_entidad";
            $params['tipo_entidad'] = $tipoEntidad;
        }

        if ($idUsuario !== null && $idUsuario !== '') {
            $sql .= " AND ra.id_usuario = :id_usuario";
            $params['id_usuario'] = $idUsuario;
        }

        if ($fechaDesde !== null && $fechaDesde !== '') {
            $sql .= " AND (ra.creado_en AT TIME ZONE 'America/Caracas')::date >= :fecha_desde";
            $params['fecha_desde'] = $fechaDesde;
        }

        if ($fechaHasta !== null && $fechaHasta !== '') {
            $sql .= " AND (ra.creado_en AT TIME ZONE 'America/Caracas')::date <= :fecha_hasta";
            $params['fecha_hasta'] = $fechaHasta;
        }

        if ($termino !== null && trim($termino) !== '') {
            $sql .= " AND (
                LOWER(ra.accion) LIKE :termino_like
                OR LOWER(ra.tipo_entidad) LIKE :termino_like
                OR LOWER(COALESCE(u.nombre_usuario, '')) LIKE :termino_like
                OR LOWER(CONCAT_WS(' ', u.nombre, u.apellido)) LIKE :termino_like
                OR LOWER(COALESCE(a.nombre, '')) LIKE :termino_like
                OR CAST(ra.id_entidad AS TEXT) LIKE :termino_exacto
                OR LOWER(CAST(ra.metadatos AS TEXT)) LIKE :termino_like
            )";
            $params['termino_like'] = '%' . mb_strtolower(trim($termino)) . '%';
            $params['termino_exacto'] = '%' . trim($termino) . '%';
        }

        return $params;
    }

    private function aplicarFiltrosSql(
        string &$sql,
        string $idAcademia,
        ?string $accion,
        ?string $tipoEntidad,
        ?string $idUsuario,
        ?string $fechaDesde,
        ?string $fechaHasta,
        ?string $termino
    ): array {
        $params = ['id_academia' => $idAcademia];

        if ($accion !== null && $accion !== '') {
            $sql .= " AND ra.accion = :accion";
            $params['accion'] = $accion;
        }

        if ($tipoEntidad !== null && $tipoEntidad !== '') {
            $sql .= " AND ra.tipo_entidad = :tipo_entidad";
            $params['tipo_entidad'] = $tipoEntidad;
        }

        if ($idUsuario !== null && $idUsuario !== '') {
            $sql .= " AND ra.id_usuario = :id_usuario";
            $params['id_usuario'] = $idUsuario;
        }

        if ($fechaDesde !== null && $fechaDesde !== '') {
            $sql .= " AND (ra.creado_en AT TIME ZONE 'America/Caracas')::date >= :fecha_desde";
            $params['fecha_desde'] = $fechaDesde;
        }

        if ($fechaHasta !== null && $fechaHasta !== '') {
            $sql .= " AND (ra.creado_en AT TIME ZONE 'America/Caracas')::date <= :fecha_hasta";
            $params['fecha_hasta'] = $fechaHasta;
        }

        if ($termino !== null && trim($termino) !== '') {
            $sql .= " AND (
                LOWER(ra.accion) LIKE :termino_like
                OR LOWER(ra.tipo_entidad) LIKE :termino_like
                OR LOWER(COALESCE(u.nombre_usuario, '')) LIKE :termino_like
                OR LOWER(CONCAT_WS(' ', u.nombre, u.apellido)) LIKE :termino_like
                OR CAST(ra.id_entidad AS TEXT) LIKE :termino_exacto
                OR LOWER(CAST(ra.metadatos AS TEXT)) LIKE :termino_like
            )";
            $params['termino_like'] = '%' . mb_strtolower(trim($termino)) . '%';
            $params['termino_exacto'] = '%' . trim($termino) . '%';
        }

        return $params;
    }

    private function formatear(array $fila): array
    {
        if (isset($fila['metadatos']) && is_string($fila['metadatos'])) {
            $decodificado = json_decode($fila['metadatos'], true);
            $fila['metadatos'] = is_array($decodificado) ? $decodificado : [];
        }

        return $fila;
    }
}

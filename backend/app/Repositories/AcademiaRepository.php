<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class AcademiaRepository
{
    public function __construct(private PDO $db) {}

    public function listarConResumen(?string $estado = null, ?string $termino = null): array
    {
        $sql = "SELECT a.id, a.nombre, a.documento_fiscal, a.logo_url, a.telefono,
                       a.correo, a.estado, a.zona_horaria, a.creado_en, a.actualizado_en,
                       COALESCE((
                           SELECT COUNT(*)::INT
                           FROM seguridad.usuario u
                           INNER JOIN seguridad.rol r ON r.id = u.id_rol
                           WHERE u.id_academia = a.id AND r.codigo = 'administrador'
                       ), 0) AS total_administradores,
                       COALESCE((
                           SELECT COUNT(*)::INT
                           FROM seguridad.usuario u
                           INNER JOIN seguridad.rol r ON r.id = u.id_rol
                           WHERE u.id_academia = a.id AND r.codigo = 'administrador' AND u.estado = 'activo'
                       ), 0) AS administradores_activos,
                       COALESCE((
                           SELECT COUNT(*)::INT
                           FROM seguridad.usuario u
                           INNER JOIN seguridad.rol r ON r.id = u.id_rol
                           WHERE u.id_academia = a.id AND r.codigo = 'entrenador' AND u.estado = 'activo'
                       ), 0) AS entrenadores_activos,
                       COALESCE((
                           SELECT COUNT(*)::INT
                           FROM seguridad.usuario u
                           WHERE u.id_academia = a.id AND u.estado = 'activo'
                       ), 0) AS total_usuarios_activos,
                       COALESCE((
                           SELECT COUNT(*)::INT
                           FROM negocio.jugador j
                           WHERE j.id_academia = a.id AND j.eliminado_en IS NULL AND j.estado = 'activo'
                       ), 0) AS total_jugadores_activos,
                       COALESCE((
                           SELECT COUNT(*)::INT
                           FROM negocio.equipo e
                           WHERE e.id_academia = a.id AND e.estado = 'activo'
                       ), 0) AS total_equipos_activos
                FROM seguridad.academia a
                WHERE 1=1";

        $params = [];

        if ($estado !== null && $estado !== '') {
            $sql .= " AND a.estado = :estado";
            $params['estado'] = $estado;
        }

        if ($termino !== null && trim($termino) !== '') {
            $sql .= " AND (
                LOWER(a.nombre) LIKE :termino
                OR LOWER(COALESCE(a.documento_fiscal, '')) LIKE :termino
                OR LOWER(COALESCE(a.correo, '')) LIKE :termino
            )";
            $params['termino'] = '%' . mb_strtolower(trim($termino)) . '%';
        }

        $sql .= " ORDER BY CASE a.estado WHEN 'activo' THEN 1 WHEN 'suspendido' THEN 2 ELSE 3 END, a.creado_en DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return array_map(fn(array $fila): array => $this->formatearFila($fila), $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    public function buscarPorId(string $id): ?array
    {
        $sql = "SELECT a.id, a.nombre, a.documento_fiscal, a.logo_url, a.telefono,
                       a.correo, a.estado, a.zona_horaria, a.creado_en, a.actualizado_en,
                       COALESCE((
                           SELECT COUNT(*)::INT
                           FROM seguridad.usuario u
                           INNER JOIN seguridad.rol r ON r.id = u.id_rol
                           WHERE u.id_academia = a.id AND r.codigo = 'administrador'
                       ), 0) AS total_administradores,
                       COALESCE((
                           SELECT COUNT(*)::INT
                           FROM seguridad.usuario u
                           INNER JOIN seguridad.rol r ON r.id = u.id_rol
                           WHERE u.id_academia = a.id AND r.codigo = 'administrador' AND u.estado = 'activo'
                       ), 0) AS administradores_activos,
                       COALESCE((
                           SELECT COUNT(*)::INT
                           FROM seguridad.usuario u
                           INNER JOIN seguridad.rol r ON r.id = u.id_rol
                           WHERE u.id_academia = a.id AND r.codigo = 'entrenador' AND u.estado = 'activo'
                       ), 0) AS entrenadores_activos,
                       COALESCE((
                           SELECT COUNT(*)::INT
                           FROM seguridad.usuario u
                           WHERE u.id_academia = a.id AND u.estado = 'activo'
                       ), 0) AS total_usuarios_activos,
                       COALESCE((
                           SELECT COUNT(*)::INT
                           FROM negocio.jugador j
                           WHERE j.id_academia = a.id AND j.eliminado_en IS NULL AND j.estado = 'activo'
                       ), 0) AS total_jugadores_activos,
                       COALESCE((
                           SELECT COUNT(*)::INT
                           FROM negocio.equipo e
                           WHERE e.id_academia = a.id AND e.estado = 'activo'
                       ), 0) AS total_equipos_activos
                FROM seguridad.academia a
                WHERE a.id = :id
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id' => $id]);
        $fila = $stmt->fetch(PDO::FETCH_ASSOC);

        return $fila ? $this->formatearFila($fila) : null;
    }

    public function obtenerDatosBasicos(string $id): ?array
    {
        $sql = "SELECT id, nombre, documento_fiscal, telefono, correo, zona_horaria
                FROM seguridad.academia
                WHERE id = :id
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id' => $id]);
        $fila = $stmt->fetch(PDO::FETCH_ASSOC);

        return $fila ?: null;
    }

    public function existeNombre(string $nombre, ?string $excluirId = null): bool
    {
        $sql = "SELECT 1 FROM seguridad.academia WHERE LOWER(nombre) = LOWER(:nombre)";
        $params = ['nombre' => $nombre];

        if ($excluirId !== null) {
            $sql .= " AND id != :excluir_id";
            $params['excluir_id'] = $excluirId;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (bool)$stmt->fetchColumn();
    }

    public function existeDocumentoFiscal(string $documentoFiscal, ?string $excluirId = null): bool
    {
        $sql = "SELECT 1 FROM seguridad.academia
                WHERE UPPER(REPLACE(documento_fiscal, '-', '')) = UPPER(REPLACE(:documento_fiscal, '-', ''))";
        $params = ['documento_fiscal' => $documentoFiscal];

        if ($excluirId !== null) {
            $sql .= " AND id != :excluir_id";
            $params['excluir_id'] = $excluirId;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (bool)$stmt->fetchColumn();
    }

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO seguridad.academia (
                    nombre, documento_fiscal, logo_url, telefono, correo, estado, zona_horaria
                ) VALUES (
                    :nombre, :documento_fiscal, :logo_url, :telefono, :correo, :estado, :zona_horaria
                ) RETURNING id, nombre, documento_fiscal, logo_url, telefono, correo,
                            estado, zona_horaria, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'nombre' => $datos['nombre'],
            'documento_fiscal' => $datos['documento_fiscal'] ?? null,
            'logo_url' => $datos['logo_url'] ?? null,
            'telefono' => $datos['telefono'] ?? null,
            'correo' => $datos['correo'] ?? null,
            'estado' => $datos['estado'] ?? 'activo',
            'zona_horaria' => $datos['zona_horaria'] ?? 'America/Caracas'
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function actualizar(string $id, array $datos): ?array
    {
        $sql = "UPDATE seguridad.academia
                SET nombre = :nombre,
                    documento_fiscal = :documento_fiscal,
                    logo_url = :logo_url,
                    telefono = :telefono,
                    correo = :correo,
                    zona_horaria = :zona_horaria
                WHERE id = :id
                RETURNING id, nombre, documento_fiscal, logo_url, telefono, correo,
                          estado, zona_horaria, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'nombre' => $datos['nombre'],
            'documento_fiscal' => $datos['documento_fiscal'] ?? null,
            'logo_url' => $datos['logo_url'] ?? null,
            'telefono' => $datos['telefono'] ?? null,
            'correo' => $datos['correo'] ?? null,
            'zona_horaria' => $datos['zona_horaria'] ?? 'America/Caracas'
        ]);

        $fila = $stmt->fetch(PDO::FETCH_ASSOC);
        return $fila ?: null;
    }

    public function actualizarEstado(string $id, string $estado): ?array
    {
        $sql = "UPDATE seguridad.academia
                SET estado = :estado
                WHERE id = :id
                RETURNING id, nombre, documento_fiscal, logo_url, telefono, correo,
                          estado, zona_horaria, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'estado' => $estado
        ]);

        $fila = $stmt->fetch(PDO::FETCH_ASSOC);
        return $fila ?: null;
    }

    public function obtenerMetricasGlobales(): array
    {
        $sql = "SELECT
                    (SELECT COUNT(*)::INT FROM seguridad.academia) AS academias_total,
                    (SELECT COUNT(*)::INT FROM seguridad.academia WHERE estado = 'activo') AS academias_activas,
                    (SELECT COUNT(*)::INT FROM seguridad.academia WHERE estado = 'suspendido') AS academias_suspendidas,
                    (SELECT COUNT(*)::INT FROM seguridad.academia WHERE estado = 'inactivo') AS academias_inactivas,
                    (SELECT COUNT(*)::INT FROM seguridad.usuario WHERE id_academia IS NOT NULL AND estado = 'activo') AS usuarios_activos,
                    (SELECT COUNT(*)::INT
                     FROM seguridad.usuario u
                     INNER JOIN seguridad.rol r ON r.id = u.id_rol
                     WHERE u.id_academia IS NOT NULL AND r.codigo = 'administrador' AND u.estado = 'activo') AS administradores_activos,
                    (SELECT COUNT(*)::INT
                     FROM seguridad.usuario u
                     INNER JOIN seguridad.rol r ON r.id = u.id_rol
                     WHERE u.id_academia IS NOT NULL AND r.codigo = 'entrenador' AND u.estado = 'activo') AS entrenadores_activos,
                    (SELECT COUNT(*)::INT FROM negocio.jugador WHERE eliminado_en IS NULL AND estado = 'activo') AS jugadores_activos,
                    (SELECT COUNT(*)::INT FROM negocio.equipo WHERE estado = 'activo') AS equipos_activos,
                    (SELECT COUNT(*)::INT
                     FROM seguridad.academia a
                     WHERE a.estado = 'activo'
                       AND NOT EXISTS (
                           SELECT 1
                           FROM seguridad.usuario u
                           INNER JOIN seguridad.rol r ON r.id = u.id_rol
                           WHERE u.id_academia = a.id
                             AND r.codigo = 'administrador'
                             AND u.estado = 'activo'
                       )) AS academias_sin_admin_activo";

        $stmt = $this->db->query($sql);
        $totales = $stmt->fetch(PDO::FETCH_ASSOC) ?: [];

        foreach ($totales as $clave => $valor) {
            $totales[$clave] = (int)$valor;
        }

        $academiasRecientes = array_slice($this->listarConResumen(), 0, 5);

        return [
            'totales' => $totales,
            'academias_recientes' => $academiasRecientes
        ];
    }

    private function formatearFila(array $fila): array
    {
        foreach ([
            'total_administradores',
            'administradores_activos',
            'entrenadores_activos',
            'total_usuarios_activos',
            'total_jugadores_activos',
            'total_equipos_activos'
        ] as $campo) {
            if (isset($fila[$campo])) {
                $fila[$campo] = (int)$fila[$campo];
            }
        }

        return $fila;
    }
}

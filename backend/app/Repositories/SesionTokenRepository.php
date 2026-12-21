<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class SesionTokenRepository
{
    public function __construct(private PDO $db) {}

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO seguridad.sesion_token (
                    id_usuario, token_hash, ip_origen, user_agent, expira_en
                ) VALUES (
                    :id_usuario, :token_hash, :ip_origen, :user_agent, :expira_en
                ) RETURNING id, id_usuario, expira_en, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_usuario' => $datos['id_usuario'],
            'token_hash' => $datos['token_hash'],
            'ip_origen' => $datos['ip_origen'] ?? null,
            'user_agent' => $datos['user_agent'] ?? null,
            'expira_en' => $datos['expira_en']
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function buscarActivoPorHash(string $tokenHash): ?array
    {
        $sql = "SELECT s.id, s.id_usuario, s.expira_en, s.ultimo_uso_en,
                       u.id AS usuario_id, u.id_academia, u.id_rol, u.nombre, u.apellido,
                       u.tipo_cedula, u.cedula, u.nombre_usuario, u.correo, u.telefono,
                       u.estado AS usuario_estado, r.codigo AS rol_codigo,
                       a.nombre AS academia_nombre, a.estado AS academia_estado
                FROM seguridad.sesion_token s
                INNER JOIN seguridad.usuario u ON u.id = s.id_usuario
                INNER JOIN seguridad.rol r ON r.id = u.id_rol
                LEFT JOIN seguridad.academia a ON a.id = u.id_academia
                WHERE s.token_hash = :token_hash
                  AND s.revocado_en IS NULL
                  AND s.expira_en > CURRENT_TIMESTAMP
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['token_hash' => $tokenHash]);
        $registro = $stmt->fetch(PDO::FETCH_ASSOC);

        return $registro ?: null;
    }

    public function actualizarUltimoUso(string $id): void
    {
        $sql = "UPDATE seguridad.sesion_token 
                SET ultimo_uso_en = CURRENT_TIMESTAMP 
                WHERE id = :id";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id' => $id]);
    }

    public function revocarPorHash(string $tokenHash): bool
    {
        $sql = "UPDATE seguridad.sesion_token 
                SET revocado_en = CURRENT_TIMESTAMP 
                WHERE token_hash = :token_hash 
                  AND revocado_en IS NULL";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['token_hash' => $tokenHash]);

        return $stmt->rowCount() > 0;
    }

    public function revocarTodosDelUsuario(string $idUsuario): int
    {
        $sql = "UPDATE seguridad.sesion_token 
                SET revocado_en = CURRENT_TIMESTAMP 
                WHERE id_usuario = :id_usuario 
                  AND revocado_en IS NULL";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id_usuario' => $idUsuario]);

        return $stmt->rowCount();
    }

    public function revocarOtrasDelUsuario(string $idUsuario, string $tokenHashActual): int
    {
        $sql = "UPDATE seguridad.sesion_token
                SET revocado_en = CURRENT_TIMESTAMP
                WHERE id_usuario = :id_usuario
                  AND token_hash != :token_hash_actual
                  AND revocado_en IS NULL";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_usuario' => $idUsuario,
            'token_hash_actual' => $tokenHashActual
        ]);

        return $stmt->rowCount();
    }

    public function listarActivasPorUsuario(string $idUsuario, string $tokenHashActual): array
    {
        $sql = "SELECT id, id_usuario, ip_origen, user_agent, ultimo_uso_en, expira_en, creado_en,
                       (token_hash = :token_hash_actual) AS es_actual
                FROM seguridad.sesion_token
                WHERE id_usuario = :id_usuario
                  AND revocado_en IS NULL
                  AND expira_en > CURRENT_TIMESTAMP
                ORDER BY es_actual DESC, ultimo_uso_en DESC NULLS LAST, creado_en DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_usuario' => $idUsuario,
            'token_hash_actual' => $tokenHashActual
        ]);

        $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);

        return array_map(static function (array $fila): array {
            $fila['es_actual'] = (bool)($fila['es_actual'] ?? false);
            return $fila;
        }, $filas);
    }

    public function buscarActivaPorIdYUsuario(
        string $idSesion,
        string $idUsuario,
        string $tokenHashActual
    ): ?array {
        $sql = "SELECT id, id_usuario, ip_origen, user_agent, ultimo_uso_en, expira_en, creado_en,
                       (token_hash = :token_hash_actual) AS es_actual
                FROM seguridad.sesion_token
                WHERE id = :id
                  AND id_usuario = :id_usuario
                  AND revocado_en IS NULL
                  AND expira_en > CURRENT_TIMESTAMP
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $idSesion,
            'id_usuario' => $idUsuario,
            'token_hash_actual' => $tokenHashActual
        ]);

        $fila = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$fila) {
            return null;
        }

        $fila['es_actual'] = (bool)($fila['es_actual'] ?? false);
        return $fila;
    }

    public function revocarPorIdYUsuario(string $idSesion, string $idUsuario): bool
    {
        $sql = "UPDATE seguridad.sesion_token
                SET revocado_en = CURRENT_TIMESTAMP
                WHERE id = :id
                  AND id_usuario = :id_usuario
                  AND revocado_en IS NULL
                  AND expira_en > CURRENT_TIMESTAMP";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $idSesion,
            'id_usuario' => $idUsuario
        ]);

        return $stmt->rowCount() > 0;
    }

    public function revocarTodosDeAcademia(string $idAcademia): int
    {
        $sql = "UPDATE seguridad.sesion_token st
                SET revocado_en = CURRENT_TIMESTAMP
                FROM seguridad.usuario u
                WHERE st.id_usuario = u.id
                  AND u.id_academia = :id_academia
                  AND st.revocado_en IS NULL";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id_academia' => $idAcademia]);

        return $stmt->rowCount();
    }
}

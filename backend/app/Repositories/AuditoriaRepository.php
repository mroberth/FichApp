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
}

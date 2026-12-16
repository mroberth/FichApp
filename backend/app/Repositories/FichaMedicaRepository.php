<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class FichaMedicaRepository
{
    public function __construct(private PDO $db) {}

    public function buscarPorJugadorYAcademia(string $idJugador, string $idAcademia): ?array
    {
        $sql = "SELECT id_jugador, id_academia, grupo_sanguineo, alergias, condicion_medica,
                       contacto_emergencia, numero_emergencia, fecha_certificado_medico,
                       creado_en, actualizado_en
                FROM negocio.ficha_medica
                WHERE id_jugador = :id_jugador 
                  AND id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_jugador' => $idJugador,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function upsert(array $datos): array
    {
        $sql = "INSERT INTO negocio.ficha_medica (
                    id_jugador, id_academia, grupo_sanguineo, alergias, condicion_medica,
                    contacto_emergencia, numero_emergencia, fecha_certificado_medico
                ) VALUES (
                    :id_jugador, :id_academia, :grupo_sanguineo, :alergias, :condicion_medica,
                    :contacto_emergencia, :numero_emergencia, :fecha_certificado_medico
                )
                ON CONFLICT (id_jugador) DO UPDATE SET
                    grupo_sanguineo = EXCLUDED.grupo_sanguineo,
                    alergias = EXCLUDED.alergias,
                    condicion_medica = EXCLUDED.condicion_medica,
                    contacto_emergencia = EXCLUDED.contacto_emergencia,
                    numero_emergencia = EXCLUDED.numero_emergencia,
                    fecha_certificado_medico = EXCLUDED.fecha_certificado_medico,
                    actualizado_en = CURRENT_TIMESTAMP
                RETURNING id_jugador, id_academia, grupo_sanguineo, alergias, condicion_medica,
                          contacto_emergencia, numero_emergencia, fecha_certificado_medico,
                          creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_jugador' => $datos['id_jugador'],
            'id_academia' => $datos['id_academia'],
            'grupo_sanguineo' => $datos['grupo_sanguineo'] ?? null,
            'alergias' => $datos['alergias'] ?? null,
            'condicion_medica' => $datos['condicion_medica'] ?? null,
            'contacto_emergencia' => $datos['contacto_emergencia'] ?? null,
            'numero_emergencia' => $datos['numero_emergencia'] ?? null,
            'fecha_certificado_medico' => $datos['fecha_certificado_medico'] ?? null
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function eliminar(string $idJugador, string $idAcademia): bool
    {
        $sql = "DELETE FROM negocio.ficha_medica
                WHERE id_jugador = :id_jugador AND id_academia = :id_academia";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_jugador' => $idJugador,
            'id_academia' => $idAcademia
        ]);

        return $stmt->rowCount() > 0;
    }
}

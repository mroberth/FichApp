<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class RateLimitRepository
{
    public function __construct(private PDO $db) {}

    public function obtener(string $clave): ?array
    {
        $sql = "SELECT clave, intentos, bloqueado_hasta, ventana_inicia_en, actualizado_en
                FROM seguridad.rate_limit
                WHERE clave = :clave
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['clave' => $clave]);
        $registro = $stmt->fetch(PDO::FETCH_ASSOC);

        return $registro ?: null;
    }

    public function registrarIntento(string $clave, int $minutosVentana): array
    {
        $sql = "INSERT INTO seguridad.rate_limit (clave, intentos, ventana_inicia_en, actualizado_en)
                VALUES (:clave, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                ON CONFLICT (clave) DO UPDATE 
                SET intentos = CASE 
                        WHEN seguridad.rate_limit.ventana_inicia_en + (:minutos || ' minutes')::INTERVAL < CURRENT_TIMESTAMP 
                        THEN 1 
                        ELSE seguridad.rate_limit.intentos + 1 
                    END,
                    ventana_inicia_en = CASE 
                        WHEN seguridad.rate_limit.ventana_inicia_en + (:minutos || ' minutes')::INTERVAL < CURRENT_TIMESTAMP 
                        THEN CURRENT_TIMESTAMP 
                        ELSE seguridad.rate_limit.ventana_inicia_en 
                    END,
                    actualizado_en = CURRENT_TIMESTAMP
                RETURNING clave, intentos, bloqueado_hasta, ventana_inicia_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'clave' => $clave,
            'minutos' => $minutosVentana
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function bloquear(string $clave, int $minutosBloqueo): void
    {
        $sql = "UPDATE seguridad.rate_limit
                SET bloqueado_hasta = CURRENT_TIMESTAMP + (:minutos || ' minutes')::INTERVAL,
                    actualizado_en = CURRENT_TIMESTAMP
                WHERE clave = :clave";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'clave' => $clave,
            'minutos' => $minutosBloqueo
        ]);
    }

    public function limpiar(string $clave): void
    {
        $sql = "DELETE FROM seguridad.rate_limit WHERE clave = :clave";
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['clave' => $clave]);
    }
}

<?php

declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;
use PDO;

/**
 * Repositorio para operaciones PDO sobre negocio.registro_asistencia.
 */
class RegistroAsistenciaRepository
{
    public function listarPorSesion(string $idAcademia, string $idSesion): array
    {
        $pdo = Database::conexion();
        $stmt = $pdo->prepare("
            SELECT
                r.id,
                r.id_academia,
                r.id_sesion_asistencia,
                r.id_jugador,
                j.nombre,
                j.apellido,
                r.estado_asistencia,
                r.observaciones,
                r.creado_en
            FROM negocio.registro_asistencia r
            INNER JOIN negocio.jugador j
                ON j.id = r.id_jugador AND j.id_academia = r.id_academia
            WHERE r.id_academia = :id_academia
              AND r.id_sesion_asistencia = :id_sesion_asistencia
            ORDER BY j.apellido ASC, j.nombre ASC
        ");
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_sesion_asistencia' => $idSesion,
        ]);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Inserta o actualiza de forma idempotente un registro de asistencia
     * respetando la restricción única uq_asistencia_sesion_jugador (id_sesion_asistencia, id_jugador).
     */
    public function upsertRegistro(array $datos): array
    {
        $pdo = Database::conexion();

        $tieneId = !empty($datos['id']);
        $columnas = $tieneId
            ? 'id, id_academia, id_sesion_asistencia, id_jugador, estado_asistencia, observaciones'
            : 'id_academia, id_sesion_asistencia, id_jugador, estado_asistencia, observaciones';

        $valores = $tieneId
            ? ':id, :id_academia, :id_sesion_asistencia, :id_jugador, :estado_asistencia, :observaciones'
            : ':id_academia, :id_sesion_asistencia, :id_jugador, :estado_asistencia, :observaciones';

        $stmt = $pdo->prepare("
            INSERT INTO negocio.registro_asistencia ({$columnas})
            VALUES ({$valores})
            ON CONFLICT (id_sesion_asistencia, id_jugador) DO UPDATE SET
                estado_asistencia = EXCLUDED.estado_asistencia,
                observaciones = EXCLUDED.observaciones
            RETURNING id, id_academia, id_sesion_asistencia, id_jugador, estado_asistencia, observaciones, creado_en
        ");

        $params = [
            'id_academia' => $datos['id_academia'],
            'id_sesion_asistencia' => $datos['id_sesion_asistencia'],
            'id_jugador' => $datos['id_jugador'],
            'estado_asistencia' => $datos['estado_asistencia'],
            'observaciones' => $datos['observaciones'],
        ];

        if ($tieneId) {
            $params['id'] = $datos['id'];
        }

        $stmt->execute($params);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
}

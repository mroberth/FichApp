<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class RegistroAsistenciaRepository
{
    public function __construct(private PDO $db) {}

    public function listarPorSesionYAcademia(string $idSesion, string $idAcademia): array
    {
        $sql = "SELECT ra.id, ra.id_academia, ra.id_sesion_asistencia, ra.id_jugador,
                       ra.estado_asistencia, ra.observaciones, ra.creado_en,
                       j.nombre, j.apellido, j.genero, j.estado AS jugador_estado,
                       aje.dorsal, aje.posicion, aje.tipo_asignacion
                FROM negocio.registro_asistencia ra
                INNER JOIN negocio.sesion_asistencia sa
                    ON sa.id = ra.id_sesion_asistencia AND sa.id_academia = ra.id_academia
                INNER JOIN negocio.jugador j
                    ON j.id = ra.id_jugador AND j.id_academia = ra.id_academia
                LEFT JOIN negocio.asignacion_jugador_equipo aje
                    ON aje.id_academia = sa.id_academia
                   AND aje.id_equipo = sa.id_equipo
                   AND aje.id_temporada = sa.id_temporada
                   AND aje.id_jugador = ra.id_jugador
                WHERE ra.id_sesion_asistencia = :id_sesion
                  AND ra.id_academia = :id_academia
                ORDER BY j.apellido ASC, j.nombre ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_sesion' => $idSesion,
            'id_academia' => $idAcademia
        ]);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function buscarPorSesionYJugador(string $idSesion, string $idJugador, string $idAcademia): ?array
    {
        $sql = "SELECT id, id_academia, id_sesion_asistencia, id_jugador,
                       estado_asistencia, observaciones, creado_en
                FROM negocio.registro_asistencia
                WHERE id_sesion_asistencia = :id_sesion
                  AND id_jugador = :id_jugador
                  AND id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_sesion' => $idSesion,
            'id_jugador' => $idJugador,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function upsertRegistro(array $datos): array
    {
        $existente = $this->buscarPorSesionYJugador(
            $datos['id_sesion_asistencia'],
            $datos['id_jugador'],
            $datos['id_academia']
        );

        if ($existente !== null) {
            $sql = "UPDATE negocio.registro_asistencia
                    SET estado_asistencia = :estado_asistencia,
                        observaciones = :observaciones
                    WHERE id = :id
                      AND id_academia = :id_academia
                    RETURNING id, id_academia, id_sesion_asistencia, id_jugador,
                              estado_asistencia, observaciones, creado_en";

            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                'id' => $existente['id'],
                'id_academia' => $datos['id_academia'],
                'estado_asistencia' => $datos['estado_asistencia'],
                'observaciones' => $datos['observaciones']
            ]);

            return $stmt->fetch(PDO::FETCH_ASSOC);
        }

        if (!empty($datos['id'])) {
            $sql = "INSERT INTO negocio.registro_asistencia (
                        id, id_academia, id_sesion_asistencia, id_jugador,
                        estado_asistencia, observaciones
                    ) VALUES (
                        :id, :id_academia, :id_sesion_asistencia, :id_jugador,
                        :estado_asistencia, :observaciones
                    )
                    ON CONFLICT (id) DO UPDATE SET
                        estado_asistencia = EXCLUDED.estado_asistencia,
                        observaciones = EXCLUDED.observaciones
                    RETURNING id, id_academia, id_sesion_asistencia, id_jugador,
                              estado_asistencia, observaciones, creado_en";

            $params = [
                'id' => $datos['id'],
                'id_academia' => $datos['id_academia'],
                'id_sesion_asistencia' => $datos['id_sesion_asistencia'],
                'id_jugador' => $datos['id_jugador'],
                'estado_asistencia' => $datos['estado_asistencia'],
                'observaciones' => $datos['observaciones']
            ];
        } else {
            $sql = "INSERT INTO negocio.registro_asistencia (
                        id_academia, id_sesion_asistencia, id_jugador,
                        estado_asistencia, observaciones
                    ) VALUES (
                        :id_academia, :id_sesion_asistencia, :id_jugador,
                        :estado_asistencia, :observaciones
                    )
                    ON CONFLICT (id_sesion_asistencia, id_jugador) DO UPDATE SET
                        estado_asistencia = EXCLUDED.estado_asistencia,
                        observaciones = EXCLUDED.observaciones
                    RETURNING id, id_academia, id_sesion_asistencia, id_jugador,
                              estado_asistencia, observaciones, creado_en";

            $params = [
                'id_academia' => $datos['id_academia'],
                'id_sesion_asistencia' => $datos['id_sesion_asistencia'],
                'id_jugador' => $datos['id_jugador'],
                'estado_asistencia' => $datos['estado_asistencia'],
                'observaciones' => $datos['observaciones']
            ];
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
}

<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class JugadorRepository
{
    public function __construct(private PDO $db) {}

    public function buscarPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT j.id, j.id_academia, j.nombre, j.apellido, j.fecha_nacimiento, 
                       j.tipo_cedula, j.cedula, j.genero, j.estado, j.creado_en, j.actualizado_en,
                       CASE WHEN f.id_jugador IS NOT NULL THEN TRUE ELSE FALSE END AS tiene_ficha_medica,
                       f.grupo_sanguineo, f.alergias, f.condicion_medica, 
                       f.contacto_emergencia, f.numero_emergencia, f.fecha_certificado_medico,
                       f.actualizado_en AS ficha_actualizada_en
                FROM negocio.jugador j
                LEFT JOIN negocio.ficha_medica f ON f.id_jugador = j.id AND f.id_academia = j.id_academia
                WHERE j.id = :id 
                  AND j.id_academia = :id_academia 
                  AND j.eliminado_en IS NULL
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$registro) {
            return null;
        }

        return $this->formatearJugador($registro);
    }

    public function buscarPorCedulaYAcademia(
        string $tipoCedula,
        string $cedula,
        string $idAcademia,
        ?string $excluirId = null
    ): ?array {
        $sql = "SELECT id, id_academia, nombre, apellido, tipo_cedula, cedula, estado
                FROM negocio.jugador
                WHERE id_academia = :id_academia
                  AND tipo_cedula = :tipo_cedula
                  AND cedula = :cedula
                  AND eliminado_en IS NULL";

        $params = [
            'id_academia' => $idAcademia,
            'tipo_cedula' => $tipoCedula,
            'cedula' => $cedula
        ];

        if ($excluirId !== null) {
            $sql .= " AND id != :excluir_id";
            $params['excluir_id'] = $excluirId;
        }

        $sql .= " LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function existeCedulaEnAcademia(
        string $tipoCedula,
        string $cedula,
        string $idAcademia,
        ?string $excluirId = null
    ): bool {
        return $this->buscarPorCedulaYAcademia($tipoCedula, $cedula, $idAcademia, $excluirId) !== null;
    }

    public function existeCedulaEnPersonal(
        string $tipoCedula,
        string $cedula,
        string $idAcademia
    ): bool {
        $sql = "SELECT 1
                FROM seguridad.usuario
                WHERE (id_academia = :id_academia OR id_academia IS NULL)
                  AND tipo_cedula = :tipo_cedula
                  AND cedula = :cedula
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'tipo_cedula' => $tipoCedula,
            'cedula' => $cedula
        ]);

        return $stmt->fetchColumn() !== false;
    }

    public function listarPorAcademia(
        string $idAcademia,
        ?string $genero = null,
        ?string $estado = null,
        ?string $termino = null,
        int $limite = 50,
        int $offset = 0
    ): array {
        $sql = "SELECT j.id, j.id_academia, j.nombre, j.apellido, j.fecha_nacimiento, 
                       j.tipo_cedula, j.cedula, j.genero, j.estado, j.creado_en, j.actualizado_en,
                       CASE WHEN f.id_jugador IS NOT NULL THEN TRUE ELSE FALSE END AS tiene_ficha_medica,
                       f.grupo_sanguineo
                FROM negocio.jugador j
                LEFT JOIN negocio.ficha_medica f ON f.id_jugador = j.id AND f.id_academia = j.id_academia
                WHERE j.id_academia = :id_academia
                  AND j.eliminado_en IS NULL";

        $params = ['id_academia' => $idAcademia];

        if ($genero !== null && $genero !== '') {
            $sql .= " AND j.genero = :genero";
            $params['genero'] = $genero;
        }

        if ($estado !== null && $estado !== '') {
            $sql .= " AND j.estado = :estado";
            $params['estado'] = $estado;
        }

        if ($termino !== null && trim($termino) !== '') {
            $sql .= " AND (
                LOWER(j.nombre) LIKE :termino_like 
                OR LOWER(j.apellido) LIKE :termino_like 
                OR LOWER(CONCAT(j.nombre, ' ', j.apellido)) LIKE :termino_like
                OR j.cedula LIKE :termino_cedula
            )";
            $params['termino_like'] = '%' . mb_strtolower(trim($termino)) . '%';
            $params['termino_cedula'] = '%' . trim($termino) . '%';
        }

        $sql .= " ORDER BY j.apellido ASC, j.nombre ASC LIMIT :limite OFFSET :offset";

        $stmt = $this->db->prepare($sql);
        foreach ($params as $clave => $valor) {
            $stmt->bindValue($clave, $valor);
        }
        $stmt->bindValue('limite', $limite, PDO::PARAM_INT);
        $stmt->bindValue('offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);

        return array_map(function (array $fila): array {
            $fila['tiene_ficha_medica'] = (bool)$fila['tiene_ficha_medica'];
            return $fila;
        }, $filas);
    }

    public function contarPorAcademia(
        string $idAcademia,
        ?string $genero = null,
        ?string $estado = null,
        ?string $termino = null
    ): int {
        $sql = "SELECT COUNT(*)::INT
                FROM negocio.jugador j
                WHERE j.id_academia = :id_academia
                  AND j.eliminado_en IS NULL";

        $params = ['id_academia' => $idAcademia];

        if ($genero !== null && $genero !== '') {
            $sql .= " AND j.genero = :genero";
            $params['genero'] = $genero;
        }

        if ($estado !== null && $estado !== '') {
            $sql .= " AND j.estado = :estado";
            $params['estado'] = $estado;
        }

        if ($termino !== null && trim($termino) !== '') {
            $sql .= " AND (
                LOWER(j.nombre) LIKE :termino_like 
                OR LOWER(j.apellido) LIKE :termino_like 
                OR LOWER(CONCAT(j.nombre, ' ', j.apellido)) LIKE :termino_like
                OR j.cedula LIKE :termino_cedula
            )";
            $params['termino_like'] = '%' . mb_strtolower(trim($termino)) . '%';
            $params['termino_cedula'] = '%' . trim($termino) . '%';
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (int)$stmt->fetchColumn();
    }

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.jugador (
                    id_academia, nombre, apellido, fecha_nacimiento, tipo_cedula, cedula, genero, estado
                ) VALUES (
                    :id_academia, :nombre, :apellido, :fecha_nacimiento, :tipo_cedula, :cedula, :genero, :estado
                ) RETURNING id, id_academia, nombre, apellido, fecha_nacimiento, tipo_cedula, cedula, genero, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $datos['id_academia'],
            'nombre' => $datos['nombre'],
            'apellido' => $datos['apellido'],
            'fecha_nacimiento' => $datos['fecha_nacimiento'],
            'tipo_cedula' => $datos['tipo_cedula'],
            'cedula' => $datos['cedula'],
            'genero' => $datos['genero'],
            'estado' => $datos['estado'] ?? 'activo'
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function actualizar(string $id, string $idAcademia, array $datos): ?array
    {
        $sql = "UPDATE negocio.jugador
                SET nombre = :nombre,
                    apellido = :apellido,
                    fecha_nacimiento = :fecha_nacimiento,
                    tipo_cedula = :tipo_cedula,
                    cedula = :cedula,
                    genero = :genero,
                    actualizado_en = CURRENT_TIMESTAMP
                WHERE id = :id 
                  AND id_academia = :id_academia 
                  AND eliminado_en IS NULL
                RETURNING id, id_academia, nombre, apellido, fecha_nacimiento, tipo_cedula, cedula, genero, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'nombre' => $datos['nombre'],
            'apellido' => $datos['apellido'],
            'fecha_nacimiento' => $datos['fecha_nacimiento'],
            'tipo_cedula' => $datos['tipo_cedula'],
            'cedula' => $datos['cedula'],
            'genero' => $datos['genero']
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function cambiarEstado(string $id, string $idAcademia, string $nuevoEstado): ?array
    {
        $sql = "UPDATE negocio.jugador
                SET estado = :estado,
                    actualizado_en = CURRENT_TIMESTAMP
                WHERE id = :id 
                  AND id_academia = :id_academia 
                  AND eliminado_en IS NULL
                RETURNING id, id_academia, nombre, apellido, fecha_nacimiento, tipo_cedula, cedula, genero, estado, creado_en, actualizado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'estado' => $nuevoEstado
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function eliminarLogico(string $id, string $idAcademia): bool
    {
        $sql = "UPDATE negocio.jugador
                SET eliminado_en = CURRENT_TIMESTAMP,
                    estado = 'retirado'
                WHERE id = :id 
                  AND id_academia = :id_academia 
                  AND eliminado_en IS NULL";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        return $stmt->rowCount() > 0;
    }

    private function formatearJugador(array $fila): array
    {
        $fichaMedica = null;
        if (!empty($fila['tiene_ficha_medica'])) {
            $fichaMedica = [
                'grupo_sanguineo' => $fila['grupo_sanguineo'],
                'alergias' => $fila['alergias'],
                'condicion_medica' => $fila['condicion_medica'],
                'contacto_emergencia' => $fila['contacto_emergencia'],
                'numero_emergencia' => $fila['numero_emergencia'],
                'fecha_certificado_medico' => $fila['fecha_certificado_medico'],
                'actualizado_en' => $fila['ficha_actualizada_en']
            ];
        }

        return [
            'id' => $fila['id'],
            'id_academia' => $fila['id_academia'],
            'nombre' => $fila['nombre'],
            'apellido' => $fila['apellido'],
            'fecha_nacimiento' => $fila['fecha_nacimiento'],
            'tipo_cedula' => $fila['tipo_cedula'],
            'cedula' => $fila['cedula'],
            'genero' => $fila['genero'],
            'estado' => $fila['estado'],
            'creado_en' => $fila['creado_en'],
            'actualizado_en' => $fila['actualizado_en'],
            'tiene_ficha_medica' => (bool)$fila['tiene_ficha_medica'],
            'ficha_medica' => $fichaMedica
        ];
    }
}

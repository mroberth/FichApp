<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class JugadorRepresentanteRepository
{
    public function __construct(private PDO $db) {}

    public function listarJugadoresPorRepresentante(string $idRepresentante, string $idAcademia): array
    {
        $sql = "SELECT jr.id AS id_vinculo, jr.id_jugador, jr.parentesco, jr.es_contacto_principal, jr.creado_en,
                       j.nombre, j.apellido, j.fecha_nacimiento, j.tipo_cedula, j.cedula, j.genero, j.estado
                FROM negocio.jugador_representante jr
                INNER JOIN negocio.jugador j
                    ON j.id = jr.id_jugador AND j.id_academia = jr.id_academia
                WHERE jr.id_representante = :id_representante
                  AND jr.id_academia = :id_academia
                  AND j.eliminado_en IS NULL
                ORDER BY jr.es_contacto_principal DESC, j.apellido ASC, j.nombre ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_representante' => $idRepresentante,
            'id_academia' => $idAcademia
        ]);

        $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);

        return array_map(function (array $fila): array {
            $fila['es_contacto_principal'] = (bool)$fila['es_contacto_principal'];
            return $fila;
        }, $filas);
    }

    public function listarRepresentantesPorJugador(string $idJugador, string $idAcademia): array
    {
        $sql = "SELECT jr.id AS id_vinculo, jr.id_representante, jr.parentesco, jr.es_contacto_principal, jr.creado_en,
                       r.nombre, r.apellido, r.tipo_cedula, r.cedula, r.telefono, r.correo, r.direccion, r.estado
                FROM negocio.jugador_representante jr
                INNER JOIN negocio.representante r
                    ON r.id = jr.id_representante AND r.id_academia = jr.id_academia
                WHERE jr.id_jugador = :id_jugador
                  AND jr.id_academia = :id_academia
                ORDER BY jr.es_contacto_principal DESC, r.apellido ASC, r.nombre ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_jugador' => $idJugador,
            'id_academia' => $idAcademia
        ]);

        $filas = $stmt->fetchAll(PDO::FETCH_ASSOC);

        return array_map(function (array $fila): array {
            $fila['es_contacto_principal'] = (bool)$fila['es_contacto_principal'];
            return $fila;
        }, $filas);
    }

    public function buscarVinculo(string $idJugador, string $idRepresentante, string $idAcademia): ?array
    {
        $sql = "SELECT id, id_academia, id_jugador, id_representante, parentesco, es_contacto_principal, creado_en
                FROM negocio.jugador_representante
                WHERE id_academia = :id_academia
                  AND id_jugador = :id_jugador
                  AND id_representante = :id_representante
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_jugador' => $idJugador,
            'id_representante' => $idRepresentante
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$registro) {
            return null;
        }

        $registro['es_contacto_principal'] = (bool)$registro['es_contacto_principal'];
        return $registro;
    }

    public function buscarPorParentescoYJugador(
        string $idJugador,
        string $parentesco,
        string $idAcademia,
        ?string $excluirIdRepresentante = null
    ): ?array {
        $sql = "SELECT jr.id, jr.id_jugador, jr.id_representante, jr.parentesco,
                       r.nombre, r.apellido
                FROM negocio.jugador_representante jr
                INNER JOIN negocio.representante r
                    ON r.id = jr.id_representante AND r.id_academia = jr.id_academia
                WHERE jr.id_academia = :id_academia
                  AND jr.id_jugador = :id_jugador
                  AND jr.parentesco = :parentesco";

        $params = [
            'id_academia' => $idAcademia,
            'id_jugador' => $idJugador,
            'parentesco' => $parentesco
        ];

        if ($excluirIdRepresentante !== null) {
            $sql .= " AND jr.id_representante != :excluir_id_representante";
            $params['excluir_id_representante'] = $excluirIdRepresentante;
        }

        $sql .= " LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ?: null;
    }

    public function desmarcarContactoPrincipal(
        string $idJugador,
        string $idAcademia,
        ?string $excluirIdRepresentante = null
    ): void {
        $sql = "UPDATE negocio.jugador_representante
                SET es_contacto_principal = FALSE
                WHERE id_academia = :id_academia
                  AND id_jugador = :id_jugador
                  AND es_contacto_principal = TRUE";

        $params = [
            'id_academia' => $idAcademia,
            'id_jugador' => $idJugador
        ];

        if ($excluirIdRepresentante !== null) {
            $sql .= " AND id_representante != :excluir_id_representante";
            $params['excluir_id_representante'] = $excluirIdRepresentante;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
    }

    public function crearVinculo(array $datos): array
    {
        $sql = "INSERT INTO negocio.jugador_representante (
                    id_academia, id_jugador, id_representante, parentesco, es_contacto_principal
                ) VALUES (
                    :id_academia, :id_jugador, :id_representante, :parentesco, :es_contacto_principal
                ) RETURNING id, id_academia, id_jugador, id_representante, parentesco, es_contacto_principal, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue('id_academia', $datos['id_academia']);
        $stmt->bindValue('id_jugador', $datos['id_jugador']);
        $stmt->bindValue('id_representante', $datos['id_representante']);
        $stmt->bindValue('parentesco', $datos['parentesco']);
        $stmt->bindValue('es_contacto_principal', (bool)$datos['es_contacto_principal'], PDO::PARAM_BOOL);
        $stmt->execute();

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        $registro['es_contacto_principal'] = (bool)$registro['es_contacto_principal'];

        return $registro;
    }

    public function actualizarVinculo(
        string $idJugador,
        string $idRepresentante,
        string $idAcademia,
        string $parentesco,
        bool $esContactoPrincipal
    ): ?array {
        $sql = "UPDATE negocio.jugador_representante
                SET parentesco = :parentesco,
                    es_contacto_principal = :es_contacto_principal
                WHERE id_academia = :id_academia
                  AND id_jugador = :id_jugador
                  AND id_representante = :id_representante
                RETURNING id, id_academia, id_jugador, id_representante, parentesco, es_contacto_principal, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue('id_academia', $idAcademia);
        $stmt->bindValue('id_jugador', $idJugador);
        $stmt->bindValue('id_representante', $idRepresentante);
        $stmt->bindValue('parentesco', $parentesco);
        $stmt->bindValue('es_contacto_principal', $esContactoPrincipal, PDO::PARAM_BOOL);
        $stmt->execute();

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$registro) {
            return null;
        }

        $registro['es_contacto_principal'] = (bool)$registro['es_contacto_principal'];
        return $registro;
    }

    public function eliminarVinculo(string $idJugador, string $idRepresentante, string $idAcademia): bool
    {
        $sql = "DELETE FROM negocio.jugador_representante
                WHERE id_academia = :id_academia
                  AND id_jugador = :id_jugador
                  AND id_representante = :id_representante";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_jugador' => $idJugador,
            'id_representante' => $idRepresentante
        ]);

        return $stmt->rowCount() > 0;
    }
}

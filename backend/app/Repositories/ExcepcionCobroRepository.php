<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

class ExcepcionCobroRepository
{
    public function __construct(private PDO $db) {}

    public function obtenerVigentePorJugador(
        string $idJugador,
        string $idAcademia,
        ?string $fechaReferencia = null
    ): ?array {
        $fecha = $fechaReferencia ?? date('Y-m-d');

        $sql = "SELECT e.id, e.id_academia, e.id_jugador, e.tipo_excepcion,
                       e.monto_mensual_usd, e.permite_pronto_pago, e.monto_pronto_pago_usd,
                       e.vigente_desde, e.vigente_hasta, e.motivo,
                       e.id_usuario_aprobador, e.creado_en
                FROM negocio.excepcion_cobro_jugador e
                WHERE e.id_academia = :id_academia
                  AND e.id_jugador = :id_jugador
                  AND e.vigente_desde <= :fecha_ref_desde
                  AND (e.vigente_hasta IS NULL OR e.vigente_hasta >= :fecha_ref_hasta)
                ORDER BY e.vigente_desde DESC, e.creado_en DESC
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_jugador' => $idJugador,
            'fecha_ref_desde' => $fecha,
            'fecha_ref_hasta' => $fecha
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ? $this->formatear($registro) : null;
    }

    public function buscarPorIdYAcademia(string $id, string $idAcademia): ?array
    {
        $sql = "SELECT e.id, e.id_academia, e.id_jugador, e.tipo_excepcion,
                       e.monto_mensual_usd, e.permite_pronto_pago, e.monto_pronto_pago_usd,
                       e.vigente_desde, e.vigente_hasta, e.motivo,
                       e.id_usuario_aprobador, e.creado_en,
                       j.nombre AS jugador_nombre, j.apellido AS jugador_apellido
                FROM negocio.excepcion_cobro_jugador e
                INNER JOIN negocio.jugador j ON j.id = e.id_jugador AND j.id_academia = e.id_academia
                WHERE e.id = :id
                  AND e.id_academia = :id_academia
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ? $this->formatear($registro) : null;
    }

    public function listarPorAcademia(
        string $idAcademia,
        ?string $idJugador = null,
        ?string $tipoExcepcion = null,
        bool $soloVigentes = false,
        int $limite = 50,
        int $offset = 0
    ): array {
        $sql = "SELECT e.id, e.id_academia, e.id_jugador, e.tipo_excepcion,
                       e.monto_mensual_usd, e.permite_pronto_pago, e.monto_pronto_pago_usd,
                       e.vigente_desde, e.vigente_hasta, e.motivo,
                       e.id_usuario_aprobador, e.creado_en,
                       j.nombre AS jugador_nombre, j.apellido AS jugador_apellido,
                       CONCAT(u.nombre, ' ', u.apellido) AS aprobador_nombre
                FROM negocio.excepcion_cobro_jugador e
                INNER JOIN negocio.jugador j ON j.id = e.id_jugador AND j.id_academia = e.id_academia
                LEFT JOIN seguridad.usuario u ON u.id = e.id_usuario_aprobador
                WHERE e.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($idJugador !== null && $idJugador !== '') {
            $sql .= " AND e.id_jugador = :id_jugador";
            $params['id_jugador'] = $idJugador;
        }

        if ($tipoExcepcion !== null && $tipoExcepcion !== '') {
            $sql .= " AND e.tipo_excepcion = :tipo_excepcion";
            $params['tipo_excepcion'] = $tipoExcepcion;
        }

        if ($soloVigentes) {
            $sql .= " AND e.vigente_desde <= CURRENT_DATE AND (e.vigente_hasta IS NULL OR e.vigente_hasta >= CURRENT_DATE)";
        }

        $sql .= " ORDER BY e.creado_en DESC LIMIT :limite OFFSET :offset";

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
        ?string $idJugador = null,
        ?string $tipoExcepcion = null,
        bool $soloVigentes = false
    ): int {
        $sql = "SELECT COUNT(*)::INT
                FROM negocio.excepcion_cobro_jugador e
                WHERE e.id_academia = :id_academia";

        $params = ['id_academia' => $idAcademia];

        if ($idJugador !== null && $idJugador !== '') {
            $sql .= " AND e.id_jugador = :id_jugador";
            $params['id_jugador'] = $idJugador;
        }

        if ($tipoExcepcion !== null && $tipoExcepcion !== '') {
            $sql .= " AND e.tipo_excepcion = :tipo_excepcion";
            $params['tipo_excepcion'] = $tipoExcepcion;
        }

        if ($soloVigentes) {
            $sql .= " AND e.vigente_desde <= CURRENT_DATE AND (e.vigente_hasta IS NULL OR e.vigente_hasta >= CURRENT_DATE)";
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return (int)$stmt->fetchColumn();
    }

    public function cerrarVigenciasAbiertasJugador(
        string $idJugador,
        string $idAcademia,
        string $fechaInicioNueva
    ): void {
        $fechaCierre = date('Y-m-d', strtotime($fechaInicioNueva . ' -1 day'));

        $sql = "UPDATE negocio.excepcion_cobro_jugador
                SET vigente_hasta = CASE
                        WHEN vigente_desde <= :fecha_cierre_cmp THEN :fecha_cierre_val
                        ELSE vigente_desde
                    END
                WHERE id_academia = :id_academia
                  AND id_jugador = :id_jugador
                  AND vigente_hasta IS NULL
                  AND vigente_desde <= :fecha_inicio_nueva";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_jugador' => $idJugador,
            'fecha_cierre_cmp' => $fechaCierre,
            'fecha_cierre_val' => $fechaCierre,
            'fecha_inicio_nueva' => $fechaInicioNueva
        ]);
    }

    public function crear(array $datos): array
    {
        $sql = "INSERT INTO negocio.excepcion_cobro_jugador (
                    id_academia, id_jugador, tipo_excepcion, monto_mensual_usd,
                    permite_pronto_pago, monto_pronto_pago_usd, vigente_desde,
                    vigente_hasta, motivo, id_usuario_aprobador
                ) VALUES (
                    :id_academia, :id_jugador, :tipo_excepcion, :monto_mensual_usd,
                    :permite_pronto_pago, :monto_pronto_pago_usd, :vigente_desde,
                    :vigente_hasta, :motivo, :id_usuario_aprobador
                ) RETURNING id, id_academia, id_jugador, tipo_excepcion, monto_mensual_usd,
                            permite_pronto_pago, monto_pronto_pago_usd, vigente_desde,
                            vigente_hasta, motivo, id_usuario_aprobador, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue('id_academia', $datos['id_academia']);
        $stmt->bindValue('id_jugador', $datos['id_jugador']);
        $stmt->bindValue('tipo_excepcion', $datos['tipo_excepcion']);
        $stmt->bindValue('monto_mensual_usd', $datos['monto_mensual_usd']);
        $stmt->bindValue('permite_pronto_pago', (bool)$datos['permite_pronto_pago'], PDO::PARAM_BOOL);
        $stmt->bindValue('monto_pronto_pago_usd', $datos['monto_pronto_pago_usd']);
        $stmt->bindValue('vigente_desde', $datos['vigente_desde']);
        $stmt->bindValue('vigente_hasta', $datos['vigente_hasta']);
        $stmt->bindValue('motivo', $datos['motivo']);
        $stmt->bindValue('id_usuario_aprobador', $datos['id_usuario_aprobador']);
        $stmt->execute();

        return $this->formatear($stmt->fetch(PDO::FETCH_ASSOC));
    }

    public function finalizarVigencia(string $id, string $idAcademia, string $vigenteHasta): ?array
    {
        $sql = "UPDATE negocio.excepcion_cobro_jugador
                SET vigente_hasta = :vigente_hasta
                WHERE id = :id
                  AND id_academia = :id_academia
                RETURNING id, id_academia, id_jugador, tipo_excepcion, monto_mensual_usd,
                          permite_pronto_pago, monto_pronto_pago_usd, vigente_desde,
                          vigente_hasta, motivo, id_usuario_aprobador, creado_en";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'id_academia' => $idAcademia,
            'vigente_hasta' => $vigenteHasta
        ]);

        $registro = $stmt->fetch(PDO::FETCH_ASSOC);
        return $registro ? $this->formatear($registro) : null;
    }

    private function formatear(array $fila): array
    {
        $fila['permite_pronto_pago'] = (bool)$fila['permite_pronto_pago'];
        $hoy = date('Y-m-d');
        $fila['esta_vigente'] = $fila['vigente_desde'] <= $hoy
            && ($fila['vigente_hasta'] === null || $fila['vigente_hasta'] >= $hoy);
        return $fila;
    }
}

<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class ConsultarAuditoriaDTO
{
    private const REGEX_UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';

    public function __construct(
        public ?string $accion,
        public ?string $tipoEntidad,
        public ?string $idUsuario,
        public ?string $fechaDesde,
        public ?string $fechaHasta,
        public ?string $termino,
        public int $limite,
        public int $offset
    ) {}

    public static function desdeQuery(array $query): self
    {
        $accion = isset($query['accion']) && trim((string)$query['accion']) !== ''
            ? strtoupper(trim((string)$query['accion']))
            : null;

        $tipoEntidad = isset($query['tipo_entidad']) && trim((string)$query['tipo_entidad']) !== ''
            ? strtolower(trim((string)$query['tipo_entidad']))
            : null;

        $idUsuario = isset($query['id_usuario']) && trim((string)$query['id_usuario']) !== ''
            ? trim((string)$query['id_usuario'])
            : null;

        $fechaDesde = isset($query['fecha_desde']) && trim((string)$query['fecha_desde']) !== ''
            ? trim((string)$query['fecha_desde'])
            : null;

        $fechaHasta = isset($query['fecha_hasta']) && trim((string)$query['fecha_hasta']) !== ''
            ? trim((string)$query['fecha_hasta'])
            : null;

        $termino = isset($query['q']) && trim((string)$query['q']) !== ''
            ? trim((string)$query['q'])
            : null;

        if ($idUsuario !== null && !preg_match(self::REGEX_UUID, $idUsuario)) {
            throw new ExcepcionApi(
                'El parámetro id_usuario debe tener formato UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($fechaDesde !== null && !self::esFechaIsoValida($fechaDesde)) {
            throw new ExcepcionApi(
                'El parámetro fecha_desde debe tener formato YYYY-MM-DD válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($fechaHasta !== null && !self::esFechaIsoValida($fechaHasta)) {
            throw new ExcepcionApi(
                'El parámetro fecha_hasta debe tener formato YYYY-MM-DD válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($fechaDesde !== null && $fechaHasta !== null && $fechaHasta < $fechaDesde) {
            throw new ExcepcionApi(
                'La fecha fecha_hasta no puede ser anterior a fecha_desde.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $limite = isset($query['limite']) ? (int)$query['limite'] : 50;
        $offset = isset($query['offset']) ? (int)$query['offset'] : 0;

        return new self(
            accion: $accion,
            tipoEntidad: $tipoEntidad,
            idUsuario: $idUsuario,
            fechaDesde: $fechaDesde,
            fechaHasta: $fechaHasta,
            termino: $termino,
            limite: max(1, min(100, $limite)),
            offset: max(0, $offset)
        );
    }

    private static function esFechaIsoValida(string $fecha): bool
    {
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha)) {
            return false;
        }
        [$anio, $mes, $dia] = array_map('intval', explode('-', $fecha));
        return checkdate($mes, $dia, $anio);
    }
}

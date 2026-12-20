<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use DateTimeImmutable;

final readonly class ConsultarReporteAsistenciaDTO
{
    private const ESTADOS_VALIDOS = ['asistio', 'no_asistio', 'justificado'];
    private const AGRUPACIONES_VALIDAS = ['semanal', 'mensual'];

    public function __construct(
        public string $fechaDesde,
        public string $fechaHasta,
        public ?string $idTemporada,
        public ?string $idCategoria,
        public ?string $idEquipo,
        public ?string $idEntrenador,
        public ?string $estado,
        public string $agrupacion
    ) {}

    public static function desdeQuery(array $query): self
    {
        $fechaDesde = self::limpiar($query['fecha_desde'] ?? null) ?? date('Y-m-01');
        $fechaHasta = self::limpiar($query['fecha_hasta'] ?? null) ?? date('Y-m-t');

        $dtDesde = self::validarFechaIso($fechaDesde, 'fecha_desde');
        $dtHasta = self::validarFechaIso($fechaHasta, 'fecha_hasta');

        if ($dtDesde > $dtHasta) {
            throw new ExcepcionApi(
                'La fecha inicial no puede ser posterior a la fecha final.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ((int)$dtDesde->diff($dtHasta)->days > 366) {
            throw new ExcepcionApi(
                'El rango del reporte no puede superar los 12 meses (366 días).',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $idTemporada = self::validarUuidOpcional($query['id_temporada'] ?? null, 'temporada');
        $idCategoria = self::validarUuidOpcional($query['id_categoria'] ?? null, 'categoría');
        $idEquipo = self::validarUuidOpcional($query['id_equipo'] ?? null, 'equipo');
        $idEntrenador = self::validarUuidOpcional($query['id_entrenador'] ?? null, 'entrenador');

        $estadoRaw = self::limpiar($query['estado'] ?? null);
        $estado = $estadoRaw !== null ? strtolower($estadoRaw) : null;
        if ($estado !== null && !in_array($estado, self::ESTADOS_VALIDOS, true)) {
            throw new ExcepcionApi(
                "El estado de asistencia debe ser 'asistio', 'no_asistio' o 'justificado'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $agrupacionRaw = self::limpiar($query['agrupacion'] ?? null);
        $agrupacion = $agrupacionRaw !== null ? strtolower($agrupacionRaw) : 'semanal';
        if (!in_array($agrupacion, self::AGRUPACIONES_VALIDAS, true)) {
            throw new ExcepcionApi(
                "La agrupación debe ser 'semanal' o 'mensual'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            fechaDesde: $fechaDesde,
            fechaHasta: $fechaHasta,
            idTemporada: $idTemporada,
            idCategoria: $idCategoria,
            idEquipo: $idEquipo,
            idEntrenador: $idEntrenador,
            estado: $estado,
            agrupacion: $agrupacion
        );
    }

    private static function limpiar(mixed $valor): ?string
    {
        if ($valor === null) {
            return null;
        }
        $texto = trim((string)$valor);
        return $texto === '' ? null : $texto;
    }

    private static function validarFechaIso(string $fecha, string $campo): DateTimeImmutable
    {
        $dt = DateTimeImmutable::createFromFormat('!Y-m-d', $fecha);
        if (!$dt || $dt->format('Y-m-d') !== $fecha) {
            throw new ExcepcionApi(
                "El parámetro '{$campo}' debe ser una fecha válida con formato YYYY-MM-DD.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }
        return $dt;
    }

    private static function validarUuidOpcional(mixed $valor, string $etiqueta): ?string
    {
        $limpio = self::limpiar($valor);
        if ($limpio === null) {
            return null;
        }
        if (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $limpio)) {
            throw new ExcepcionApi(
                "El identificador de {$etiqueta} es inválido o no tiene formato UUID.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }
        return $limpio;
    }
}

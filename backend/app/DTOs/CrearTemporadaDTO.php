<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use DateTimeImmutable;

final readonly class CrearTemporadaDTO
{
    public function __construct(
        public string $nombre,
        public int $anio,
        public string $periodo,
        public bool $esActiva,
        public string $fechaInicio,
        public ?string $fechaFin
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $nombre = trim((string)($payload['nombre'] ?? ''));
        $anio = (int)($payload['anio'] ?? 0);
        $periodo = strtolower(trim((string)($payload['periodo'] ?? '')));
        $esActiva = (bool)($payload['es_activa'] ?? false);
        $fechaInicioRaw = trim((string)($payload['fecha_inicio'] ?? ''));
        $fechaFinRaw = isset($payload['fecha_fin']) && trim((string)$payload['fecha_fin']) !== ''
            ? trim((string)$payload['fecha_fin'])
            : null;

        if ($nombre === '' || mb_strlen($nombre) > 50) {
            throw new ExcepcionApi(
                'El nombre de la temporada es obligatorio y no puede exceder 50 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($anio < 2020) {
            throw new ExcepcionApi(
                'El año de la temporada debe ser mayor o igual a 2020.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!in_array($periodo, ['apertura', 'clausura', 'anual'], true)) {
            throw new ExcepcionApi(
                "El período debe ser 'apertura', 'clausura' o 'anual'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $fechaInicio = self::validarFecha($fechaInicioRaw, 'fecha_inicio');
        $fechaFin = $fechaFinRaw !== null ? self::validarFecha($fechaFinRaw, 'fecha_fin') : null;

        if ($fechaFin !== null && $fechaFin < $fechaInicio) {
            throw new ExcepcionApi(
                'La fecha de fin no puede ser anterior a la fecha de inicio.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            nombre: $nombre,
            anio: $anio,
            periodo: $periodo,
            esActiva: $esActiva,
            fechaInicio: $fechaInicio,
            fechaFin: $fechaFin
        );
    }

    private static function validarFecha(string $fecha, string $campo): string
    {
        $d = DateTimeImmutable::createFromFormat('Y-m-d', $fecha);
        if (!$d || $d->format('Y-m-d') !== $fecha) {
            throw new ExcepcionApi(
                "El campo {$campo} debe ser una fecha válida en formato YYYY-MM-DD.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }
        return $fecha;
    }
}

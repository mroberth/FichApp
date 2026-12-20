<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class CrearCategoriaDTO
{
    public function __construct(
        public string $nombre,
        public string $modalidad,
        public ?int $anioBase,
        public string $estado
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $nombre = trim((string)($payload['nombre'] ?? ''));
        $modalidad = strtolower(trim((string)($payload['modalidad'] ?? 'futbol_campo')));
        $anioBase = isset($payload['anio_base']) && $payload['anio_base'] !== '' && $payload['anio_base'] !== null
            ? (int)$payload['anio_base']
            : null;
        $estado = strtolower(trim((string)($payload['estado'] ?? 'activo')));

        if ($nombre === '' || mb_strlen($nombre) > 50) {
            throw new ExcepcionApi(
                'El nombre de la categoría es obligatorio y no puede exceder 50 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!preg_match('/^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s\-]+$/u', $nombre) || !preg_match('/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/u', $nombre)) {
            throw new ExcepcionApi(
                'El nombre de la categoría debe contener al menos una letra y no puede contener caracteres especiales no permitidos.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!in_array($modalidad, ['futbol_campo', 'futbol_sala'], true)) {
            throw new ExcepcionApi(
                "La modalidad debe ser 'futbol_campo' o 'futbol_sala'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($anioBase !== null && ($anioBase < 1990 || $anioBase > 2050)) {
            throw new ExcepcionApi(
                'El año base debe ser un año válido entre 1990 y 2050.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        self::validarCoherenciaSubYAnioBase($nombre, $anioBase);

        if (!in_array($estado, ['activo', 'inactivo'], true)) {
            throw new ExcepcionApi(
                "El estado debe ser 'activo' o 'inactivo'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            nombre: $nombre,
            modalidad: $modalidad,
            anioBase: $anioBase,
            estado: $estado
        );
    }

    public static function validarCoherenciaSubYAnioBase(string $nombre, ?int $anioBase): void
    {
        if ($anioBase === null) {
            return;
        }

        if (!preg_match('/^sub[\s-]*(\d{1,2})(?:\b|$)/i', trim($nombre), $coincidencia)) {
            return;
        }

        $anioActual = (int)date('Y');
        $numeroSub = (int)$coincidencia[1];
        $subEsperada = $anioActual - $anioBase + 1;

        if ($numeroSub !== $subEsperada) {
            $anioEsperado = $anioActual - $numeroSub + 1;
            $edad = $anioActual - $anioBase;
            throw new ExcepcionApi(
                "El año base {$anioBase} corresponde a Sub-{$subEsperada} (atletas que cumplen {$edad} años en {$anioActual}). Para Sub-{$numeroSub} el año base es {$anioEsperado}.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }
    }
}

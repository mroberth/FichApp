<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class ActualizarAsignacionJugadorDTO
{
    private const TIPOS_ASIGNACION = ['base', 'refuerzo'];

    public function __construct(
        public bool $tieneTipoAsignacion,
        public ?string $tipoAsignacion,
        public bool $tieneDorsal,
        public ?string $dorsal,
        public bool $tienePosicion,
        public ?string $posicion
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $tieneTipo = array_key_exists('tipo_asignacion', $payload);
        $tieneDorsal = array_key_exists('dorsal', $payload);
        $tienePosicion = array_key_exists('posicion', $payload);

        if (!$tieneTipo && !$tieneDorsal && !$tienePosicion) {
            throw new ExcepcionApi(
                'Debe enviar al menos un campo para actualizar (tipo_asignacion, dorsal o posicion).',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $tipoAsignacion = null;
        if ($tieneTipo) {
            $tipoAsignacion = strtolower(trim((string)($payload['tipo_asignacion'] ?? '')));
            if (!in_array($tipoAsignacion, self::TIPOS_ASIGNACION, true)) {
                throw new ExcepcionApi(
                    "El tipo_asignacion debe ser 'base' o 'refuerzo'.",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        }

        $dorsal = $tieneDorsal
            ? AsignarJugadorEquipoDTO::normalizarDorsal($payload['dorsal'])
            : null;

        $posicion = $tienePosicion
            ? AsignarJugadorEquipoDTO::normalizarPosicion($payload['posicion'])
            : null;

        return new self(
            tieneTipoAsignacion: $tieneTipo,
            tipoAsignacion: $tipoAsignacion,
            tieneDorsal: $tieneDorsal,
            dorsal: $dorsal,
            tienePosicion: $tienePosicion,
            posicion: $posicion
        );
    }
}

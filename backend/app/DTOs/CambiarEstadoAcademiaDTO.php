<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class CambiarEstadoAcademiaDTO
{
    public function __construct(
        public string $estado,
        public ?string $motivo = null
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $estado = strtolower(trim((string)($payload['estado'] ?? '')));
        $motivoRaw = trim((string)($payload['motivo'] ?? ''));
        $motivo = $motivoRaw !== '' ? $motivoRaw : null;

        if (!in_array($estado, ['activo', 'suspendido', 'inactivo'], true)) {
            throw new ExcepcionApi(
                'El estado de la academia debe ser "activo", "suspendido" o "inactivo".',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($motivo !== null && mb_strlen($motivo) > 250) {
            throw new ExcepcionApi(
                'El motivo del cambio de estado no puede exceder 250 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            estado: $estado,
            motivo: $motivo
        );
    }
}

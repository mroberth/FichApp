<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class AnularGastoDTO
{
    public function __construct(
        public string $motivoAnulacion
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $motivo = trim((string)($payload['motivo_anulacion'] ?? $payload['motivo'] ?? ''));

        if ($motivo === '' || mb_strlen($motivo) < 5) {
            throw new ExcepcionApi(
                'Debes indicar el motivo de anulación del gasto (mínimo 5 caracteres).',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(motivoAnulacion: $motivo);
    }
}

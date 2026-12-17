<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class RevertirConsumoSaldoFavorDTO
{
    public function __construct(
        public string $motivo
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $motivo = trim((string)($payload['motivo'] ?? ''));

        if ($motivo === '' || mb_strlen($motivo) < 5) {
            throw new ExcepcionApi(
                'Debes indicar el motivo de la reversión del consumo de saldo a favor (mínimo 5 caracteres).',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(motivo: $motivo);
    }
}

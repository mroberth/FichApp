<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class CambiarEstadoRepresentanteDTO
{
    public function __construct(
        public string $estado
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $estado = strtolower(trim((string)($payload['estado'] ?? '')));

        if (!in_array($estado, ['activo', 'inactivo'], true)) {
            throw new ExcepcionApi(
                "El estado del representante debe ser 'activo' o 'inactivo'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(estado: $estado);
    }
}

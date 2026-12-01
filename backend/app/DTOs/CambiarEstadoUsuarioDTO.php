<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class CambiarEstadoUsuarioDTO
{
    public function __construct(
        public string $estado
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $estado = strtolower(trim((string)($payload['estado'] ?? '')));

        if (!in_array($estado, ['activo', 'inactivo', 'bloqueado'], true)) {
            throw new ExcepcionApi(
                'El estado debe ser "activo", "inactivo" o "bloqueado".',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(estado: $estado);
    }
}

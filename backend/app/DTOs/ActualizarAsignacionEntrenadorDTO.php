<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class ActualizarAsignacionEntrenadorDTO
{
    public function __construct(
        public string $rolCuerpoTecnico
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $rolCuerpoTecnico = strtolower(trim((string)($payload['rol_cuerpo_tecnico'] ?? '')));

        if (!in_array($rolCuerpoTecnico, AsignarEntrenadorEquipoDTO::ROLES_CUERPO_TECNICO, true)) {
            throw new ExcepcionApi(
                'El rol_cuerpo_tecnico debe ser uno de: ' . implode(', ', AsignarEntrenadorEquipoDTO::ROLES_CUERPO_TECNICO) . '.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(rolCuerpoTecnico: $rolCuerpoTecnico);
    }
}

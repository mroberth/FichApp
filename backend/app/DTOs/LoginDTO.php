<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class LoginDTO
{
    public function __construct(
        public string $nombreUsuario,
        public string $clave
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $nombreUsuario = trim((string)($payload['nombre_usuario'] ?? ''));
        $clave = (string)($payload['clave'] ?? '');

        if ($nombreUsuario === '' || $clave === '') {
            throw new ExcepcionApi(
                'El nombre de usuario y la contraseña son requeridos.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (mb_strlen($nombreUsuario) > 20) {
            throw new ExcepcionApi(
                'El nombre de usuario no puede exceder 20 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            nombreUsuario: strtolower($nombreUsuario),
            clave: $clave
        );
    }
}

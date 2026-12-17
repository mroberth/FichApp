<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class CambiarClaveDTO
{
    public function __construct(
        public string $claveActual,
        public string $claveNueva,
        public bool $cerrarOtrasSesiones
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $claveActual = (string)($payload['clave_actual'] ?? '');
        $claveNueva = (string)($payload['clave_nueva'] ?? '');
        $cerrarOtras = filter_var($payload['cerrar_otras_sesiones'] ?? false, FILTER_VALIDATE_BOOLEAN);

        if ($claveActual === '') {
            throw new ExcepcionApi(
                'Debes ingresar tu contraseña actual.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (
            strlen($claveNueva) < 8
            || strlen($claveNueva) > 32
            || preg_match('/\s/', $claveNueva)
            || !preg_match('/[A-Z]/', $claveNueva)
            || !preg_match('/[a-z]/', $claveNueva)
            || !preg_match('/\d/', $claveNueva)
            || !preg_match('/[^A-Za-z0-9]/', $claveNueva)
        ) {
            throw new ExcepcionApi(
                'La nueva contraseña debe tener entre 8 y 32 caracteres sin espacios, e incluir mayúscula, minúscula, número y carácter especial.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($claveActual === $claveNueva) {
            throw new ExcepcionApi(
                'La nueva contraseña debe ser diferente a tu contraseña actual.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            claveActual: $claveActual,
            claveNueva: $claveNueva,
            cerrarOtrasSesiones: $cerrarOtras
        );
    }
}

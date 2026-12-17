<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class RestablecerClaveAdminDTO
{
    public function __construct(
        public string $claveNueva,
        public bool $cerrarSesiones = true,
        public ?string $motivo = null
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $claveNueva = (string)($payload['clave_nueva'] ?? '');
        $cerrarSesiones = array_key_exists('cerrar_sesiones', $payload)
            ? (bool)$payload['cerrar_sesiones']
            : true;
        $motivoRaw = trim((string)($payload['motivo'] ?? ''));
        $motivo = $motivoRaw !== '' ? $motivoRaw : null;

        if (
            mb_strlen($claveNueva) < 8
            || mb_strlen($claveNueva) > 32
            || preg_match('/\s/', $claveNueva)
            || !preg_match('/[A-Z]/', $claveNueva)
            || !preg_match('/[a-z]/', $claveNueva)
            || !preg_match('/[0-9]/', $claveNueva)
            || !preg_match('/[^A-Za-z0-9]/', $claveNueva)
        ) {
            throw new ExcepcionApi(
                'La nueva contraseña debe tener entre 8 y 32 caracteres sin espacios, con mayúscula, minúscula, número y carácter especial.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($motivo !== null && mb_strlen($motivo) > 250) {
            throw new ExcepcionApi(
                'El motivo del restablecimiento no puede exceder 250 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            claveNueva: $claveNueva,
            cerrarSesiones: $cerrarSesiones,
            motivo: $motivo
        );
    }
}

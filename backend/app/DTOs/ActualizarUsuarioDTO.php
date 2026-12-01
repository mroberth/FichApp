<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class ActualizarUsuarioDTO
{
    public function __construct(
        public string $nombre,
        public string $apellido,
        public string $rol,
        public ?string $correo,
        public ?string $telefono
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $nombre = trim((string)($payload['nombre'] ?? ''));
        $apellido = trim((string)($payload['apellido'] ?? ''));
        $rol = strtolower(trim((string)($payload['rol'] ?? '')));
        $correoRaw = trim((string)($payload['correo'] ?? ''));
        $correo = $correoRaw !== '' ? strtolower($correoRaw) : null;
        $telefonoRaw = trim((string)($payload['telefono'] ?? ''));
        $telefono = $telefonoRaw !== '' ? $telefonoRaw : null;

        if ($nombre === '' || mb_strlen($nombre) > 50) {
            throw new ExcepcionApi(
                'El nombre es obligatorio y no puede exceder 50 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($apellido === '' || mb_strlen($apellido) > 50) {
            throw new ExcepcionApi(
                'El apellido es obligatorio y no puede exceder 50 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!in_array($rol, ['administrador', 'entrenador'], true)) {
            throw new ExcepcionApi(
                'El rol asignado debe ser "administrador" o "entrenador".',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($correo !== null) {
            if (mb_strlen($correo) > 150 || !filter_var($correo, FILTER_VALIDATE_EMAIL)) {
                throw new ExcepcionApi(
                    'El formato del correo electrónico es inválido o excede 150 caracteres.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        }

        if ($telefono !== null && mb_strlen($telefono) > 30) {
            throw new ExcepcionApi(
                'El número de teléfono no puede exceder 30 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            nombre: $nombre,
            apellido: $apellido,
            rol: $rol,
            correo: $correo,
            telefono: $telefono
        );
    }
}

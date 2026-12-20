<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class ActualizarPerfilDTO
{
    private const PATRON_NOMBRE = '/^[\p{L}\s\'-]+$/u';
    private const PATRON_TELEFONO_VE = '/^(0412|0422|0414|0424|0416|0426)\d{7}$/';

    public function __construct(
        public string $nombre,
        public string $apellido,
        public ?string $correo,
        public ?string $telefono
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $nombre = trim(preg_replace('/\s+/', ' ', (string)($payload['nombre'] ?? '')) ?? '');
        $apellido = trim(preg_replace('/\s+/', ' ', (string)($payload['apellido'] ?? '')) ?? '');
        $correoRaw = isset($payload['correo']) ? strtolower(trim((string)$payload['correo'])) : '';
        $correo = $correoRaw !== '' ? $correoRaw : null;
        $telefonoRaw = isset($payload['telefono']) ? preg_replace('/\D/', '', (string)$payload['telefono']) : '';
        $telefono = $telefonoRaw !== '' ? $telefonoRaw : null;

        if ($nombre === '' || mb_strlen($nombre) > 50 || !preg_match(self::PATRON_NOMBRE, $nombre)) {
            throw new ExcepcionApi(
                'El nombre es obligatorio, debe contener solo letras y máximo 50 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($apellido === '' || mb_strlen($apellido) > 50 || !preg_match(self::PATRON_NOMBRE, $apellido)) {
            throw new ExcepcionApi(
                'El apellido es obligatorio, debe contener solo letras y máximo 50 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($correo !== null && (mb_strlen($correo) > 150 || filter_var($correo, FILTER_VALIDATE_EMAIL) === false)) {
            throw new ExcepcionApi(
                'El correo electrónico ingresado no tiene un formato válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($telefono !== null && !preg_match(self::PATRON_TELEFONO_VE, $telefono)) {
            throw new ExcepcionApi(
                'El teléfono debe tener 11 dígitos con prefijo venezolano válido (0412, 0422, 0414, 0424, 0416 o 0426).',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            nombre: $nombre,
            apellido: $apellido,
            correo: $correo,
            telefono: $telefono
        );
    }
}

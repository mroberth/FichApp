<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class CrearRepresentanteDTO
{
    public function __construct(
        public string $nombre,
        public string $apellido,
        public string $tipoCedula,
        public string $cedula,
        public string $telefono,
        public ?string $correo,
        public ?string $direccion,
        public string $estado
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $nombre = trim((string)($payload['nombre'] ?? ''));
        $apellido = trim((string)($payload['apellido'] ?? ''));
        $tipoCedula = strtoupper(trim((string)($payload['tipo_cedula'] ?? '')));
        $cedula = trim((string)($payload['cedula'] ?? ''));
        $telefono = trim((string)($payload['telefono'] ?? ''));

        $correoRaw = trim((string)($payload['correo'] ?? ''));
        $correo = $correoRaw !== '' ? strtolower($correoRaw) : null;

        $direccionRaw = trim((string)($payload['direccion'] ?? ''));
        $direccion = $direccionRaw !== '' ? $direccionRaw : null;

        $estado = strtolower(trim((string)($payload['estado'] ?? 'activo')));

        if ($nombre === '' || mb_strlen($nombre) > 50) {
            throw new ExcepcionApi(
                'El nombre del representante es obligatorio y no puede exceder 50 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!preg_match('/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s\-\.\']+$/u', $nombre) || !preg_match('/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/u', $nombre)) {
            throw new ExcepcionApi(
                'El nombre del representante debe contener solo letras y al menos una letra válida.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($apellido === '' || mb_strlen($apellido) > 50) {
            throw new ExcepcionApi(
                'El apellido del representante es obligatorio y no puede exceder 50 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!preg_match('/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s\-\.\']+$/u', $apellido) || !preg_match('/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/u', $apellido)) {
            throw new ExcepcionApi(
                'El apellido del representante debe contener solo letras y al menos una letra válida.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!in_array($tipoCedula, ['V', 'E', 'P', 'J'], true)) {
            throw new ExcepcionApi(
                "El tipo de cédula debe ser 'V', 'E', 'P' o 'J'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $maxDocumento = in_array($tipoCedula, ['J', 'P'], true) ? 9 : 8;
        $patronDocumento = $tipoCedula === 'P'
            ? '/^[a-zA-Z0-9]{5,' . $maxDocumento . '}$/'
            : '/^[0-9]{5,' . $maxDocumento . '}$/';

        if ($cedula === '' || !preg_match($patronDocumento, $cedula)) {
            $unidad = $tipoCedula === 'P' ? 'caracteres alfanuméricos' : 'dígitos numéricos';
            throw new ExcepcionApi(
                "El documento debe contener entre 5 y {$maxDocumento} {$unidad} sin espacios ni guiones.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($telefono === '' || !preg_match('/^(0412|0422|0414|0424|0416|0426)[0-9]{7}$/', $telefono)) {
            throw new ExcepcionApi(
                'El teléfono debe tener un prefijo móvil válido de Venezuela (0412, 0422, 0414, 0424, 0416, 0426) seguido de 7 dígitos numéricos.',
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

        if (!in_array($estado, ['activo', 'inactivo'], true)) {
            throw new ExcepcionApi(
                "El estado del representante debe ser 'activo' o 'inactivo'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            nombre: $nombre,
            apellido: $apellido,
            tipoCedula: $tipoCedula,
            cedula: $cedula,
            telefono: $telefono,
            correo: $correo,
            direccion: $direccion,
            estado: $estado
        );
    }
}

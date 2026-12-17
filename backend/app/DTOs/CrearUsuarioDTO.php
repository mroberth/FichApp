<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class CrearUsuarioDTO
{
    public function __construct(
        public string $nombre,
        public string $apellido,
        public string $tipoCedula,
        public string $cedula,
        public string $nombreUsuario,
        public string $clave,
        public string $rol,
        public ?string $correo,
        public ?string $telefono
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $nombre = trim((string)($payload['nombre'] ?? ''));
        $apellido = trim((string)($payload['apellido'] ?? ''));
        $tipoCedula = strtoupper(trim((string)($payload['tipo_cedula'] ?? 'V')));
        $cedula = trim((string)($payload['cedula'] ?? ''));
        $nombreUsuario = strtolower(trim((string)($payload['nombre_usuario'] ?? '')));
        $clave = (string)($payload['clave'] ?? '');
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

        if (!in_array($tipoCedula, ['V', 'E', 'P', 'J'], true)) {
            throw new ExcepcionApi(
                'El tipo de cédula debe ser V, E, P o J.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $maxDocumento = in_array($tipoCedula, ['J', 'P'], true) ? 9 : 8;
        $patronDocumento = $tipoCedula === 'P'
            ? '/^[0-9A-Za-z]{5,' . $maxDocumento . '}$/'
            : '/^[0-9]{5,' . $maxDocumento . '}$/';

        if ($cedula === '' || !preg_match($patronDocumento, $cedula)) {
            $unidad = $tipoCedula === 'P' ? 'caracteres alfanuméricos' : 'dígitos numéricos';
            throw new ExcepcionApi(
                "El documento de identidad es inválido (debe contener entre 5 y {$maxDocumento} {$unidad}).",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($nombreUsuario === '' || !preg_match('/^[a-z0-9_.-]{3,50}$/', $nombreUsuario)) {
            throw new ExcepcionApi(
                'El nombre de usuario debe tener entre 3 y 50 caracteres (letras, números, puntos, guiones o guiones bajos).',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (mb_strlen($clave) < 8) {
            throw new ExcepcionApi(
                'La contraseña debe tener al menos 8 caracteres.',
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
            tipoCedula: $tipoCedula,
            cedula: $cedula,
            nombreUsuario: $nombreUsuario,
            clave: $clave,
            rol: $rol,
            correo: $correo,
            telefono: $telefono
        );
    }
}

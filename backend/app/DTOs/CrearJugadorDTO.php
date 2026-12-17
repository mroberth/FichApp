<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class CrearJugadorDTO
{
    public function __construct(
        public string $nombre,
        public string $apellido,
        public string $fechaNacimiento,
        public ?string $tipoCedula,
        public ?string $cedula,
        public string $genero,
        public string $estado
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $nombre = trim((string)($payload['nombre'] ?? ''));
        $apellido = trim((string)($payload['apellido'] ?? ''));
        $fechaNacimiento = trim((string)($payload['fecha_nacimiento'] ?? ''));
        
        $tipoCedulaRaw = isset($payload['tipo_cedula']) && $payload['tipo_cedula'] !== '' && $payload['tipo_cedula'] !== null
            ? strtoupper(trim((string)$payload['tipo_cedula']))
            : null;
            
        $cedulaRaw = isset($payload['cedula']) && $payload['cedula'] !== '' && $payload['cedula'] !== null
            ? trim((string)$payload['cedula'])
            : null;

        $generoRaw = strtoupper(trim((string)($payload['genero'] ?? 'M')));
        if ($generoRaw === 'MASCULINO') {
            $generoRaw = 'M';
        } elseif ($generoRaw === 'FEMENINO') {
            $generoRaw = 'F';
        }

        $estadoRaw = strtolower(trim((string)($payload['estado'] ?? 'activo')));

        // Validación de Nombre
        if ($nombre === '' || mb_strlen($nombre) > 100) {
            throw new ExcepcionApi(
                'El nombre del atleta es obligatorio y no puede exceder 100 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!preg_match('/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s\-\.\']+$/u', $nombre) || !preg_match('/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/u', $nombre)) {
            throw new ExcepcionApi(
                'El nombre del atleta debe contener solo letras y al menos una letra válida.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        // Validación de Apellido
        if ($apellido === '' || mb_strlen($apellido) > 100) {
            throw new ExcepcionApi(
                'El apellido del atleta es obligatorio y no puede exceder 100 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!preg_match('/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s\-\.\']+$/u', $apellido) || !preg_match('/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/u', $apellido)) {
            throw new ExcepcionApi(
                'El apellido del atleta debe contener solo letras y al menos una letra válida.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        // Validación de Fecha de Nacimiento
        if ($fechaNacimiento === '') {
            throw new ExcepcionApi(
                'La fecha de nacimiento es requerida.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $d = \DateTimeImmutable::createFromFormat('Y-m-d', $fechaNacimiento);
        if (!$d || $d->format('Y-m-d') !== $fechaNacimiento) {
            throw new ExcepcionApi(
                'La fecha de nacimiento debe tener el formato YYYY-MM-DD.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $hoy = new \DateTimeImmutable('today');
        if ($d > $hoy) {
            throw new ExcepcionApi(
                'La fecha de nacimiento no puede ser una fecha futura.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $edad = $d->diff($hoy)->y;
        if ($edad < 3) {
            throw new ExcepcionApi(
                'El atleta debe tener al menos 3 años cumplidos para inscribirse.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($edad > 80) {
            throw new ExcepcionApi(
                'La edad del atleta no puede superar los 80 años.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        // Validación de Cédula Opcional (RF-DEP-02)
        if (($tipoCedulaRaw !== null && $cedulaRaw === null) || ($tipoCedulaRaw === null && $cedulaRaw !== null)) {
            throw new ExcepcionApi(
                'Si se suministra identificación, tanto el tipo de cédula como el número son obligatorios.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($tipoCedulaRaw !== null) {
            if (!in_array($tipoCedulaRaw, ['V', 'E', 'P'], true)) {
                throw new ExcepcionApi(
                    "El tipo de cédula debe ser 'V', 'E' o 'P'.",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $maxDocumento = $tipoCedulaRaw === 'P' ? 9 : 8;
            $patronDocumento = $tipoCedulaRaw === 'P'
                ? '/^[a-zA-Z0-9]{5,' . $maxDocumento . '}$/'
                : '/^[0-9]{5,' . $maxDocumento . '}$/';

            if (!preg_match($patronDocumento, $cedulaRaw)) {
                $unidad = $tipoCedulaRaw === 'P' ? 'caracteres alfanuméricos' : 'dígitos numéricos';
                throw new ExcepcionApi(
                    "La cédula debe contener entre 5 y {$maxDocumento} {$unidad} sin espacios ni guiones.",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        }

        // Validación de Género
        if (!in_array($generoRaw, ['M', 'F'], true)) {
            throw new ExcepcionApi(
                "El género del atleta debe ser 'M' (Masculino) o 'F' (Femenino).",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        // Validación de Estado
        if (!in_array($estadoRaw, ['activo', 'inactivo', 'retirado'], true)) {
            throw new ExcepcionApi(
                "El estado debe ser 'activo', 'inactivo' o 'retirado'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            nombre: $nombre,
            apellido: $apellido,
            fechaNacimiento: $fechaNacimiento,
            tipoCedula: $tipoCedulaRaw,
            cedula: $cedulaRaw,
            genero: $generoRaw,
            estado: $estadoRaw
        );
    }
}

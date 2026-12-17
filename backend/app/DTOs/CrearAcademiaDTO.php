<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use DateTimeZone;

final readonly class CrearAcademiaDTO
{
    public function __construct(
        public string $nombre,
        public ?string $documentoFiscal,
        public ?string $telefono,
        public ?string $correo,
        public string $zonaHoraria,
        public ?string $logoUrl,
        public ?CrearUsuarioDTO $adminInicial = null
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $nombre = trim((string)($payload['nombre'] ?? ''));
        $docRaw = trim((string)($payload['documento_fiscal'] ?? ''));
        $documentoFiscal = $docRaw !== '' ? strtoupper($docRaw) : null;
        $telRaw = trim((string)($payload['telefono'] ?? ''));
        $telefono = $telRaw !== '' ? $telRaw : null;
        $correoRaw = trim((string)($payload['correo'] ?? ''));
        $correo = $correoRaw !== '' ? strtolower($correoRaw) : null;
        $zonaRaw = trim((string)($payload['zona_horaria'] ?? ''));
        $zonaHoraria = $zonaRaw !== '' ? $zonaRaw : 'America/Caracas';
        $logoRaw = trim((string)($payload['logo_url'] ?? ''));
        $logoUrl = $logoRaw !== '' ? $logoRaw : null;

        if (mb_strlen($nombre) < 2 || mb_strlen($nombre) > 150) {
            throw new ExcepcionApi(
                'El nombre de la academia es obligatorio y debe tener entre 2 y 150 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($documentoFiscal !== null) {
            if (mb_strlen($documentoFiscal) > 30 || !preg_match('/^[A-Z0-9-]{4,30}$/', $documentoFiscal)) {
                throw new ExcepcionApi(
                    'El documento fiscal (RIF/NIT) debe contener entre 4 y 30 caracteres alfanuméricos o guiones.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        }

        if ($telefono !== null && mb_strlen($telefono) > 30) {
            throw new ExcepcionApi(
                'El número de teléfono de la academia no puede exceder 30 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($correo !== null) {
            if (mb_strlen($correo) > 150 || !filter_var($correo, FILTER_VALIDATE_EMAIL)) {
                throw new ExcepcionApi(
                    'El formato del correo electrónico de la academia es inválido o excede 150 caracteres.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        }

        if (mb_strlen($zonaHoraria) > 50 || !in_array($zonaHoraria, DateTimeZone::listIdentifiers(), true)) {
            throw new ExcepcionApi(
                'La zona horaria suministrada no es un identificador IANA válido (ej. America/Caracas).',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($logoUrl !== null) {
            if (!filter_var($logoUrl, FILTER_VALIDATE_URL) || !preg_match('/^https?:\/\//i', $logoUrl)) {
                throw new ExcepcionApi(
                    'La URL del logotipo debe ser un enlace HTTP o HTTPS válido.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        }

        $adminInicial = null;
        if (isset($payload['admin_inicial']) && $payload['admin_inicial'] !== null) {
            if (!is_array($payload['admin_inicial'])) {
                throw new ExcepcionApi(
                    'El bloque admin_inicial debe ser un objeto con los datos del administrador.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $datosAdmin = $payload['admin_inicial'];
            $datosAdmin['rol'] = 'administrador';
            self::validarComplejidadClave((string)($datosAdmin['clave'] ?? ''));
            $adminInicial = CrearUsuarioDTO::desdePeticion($datosAdmin);
        }

        return new self(
            nombre: $nombre,
            documentoFiscal: $documentoFiscal,
            telefono: $telefono,
            correo: $correo,
            zonaHoraria: $zonaHoraria,
            logoUrl: $logoUrl,
            adminInicial: $adminInicial
        );
    }

    public static function validarComplejidadClave(string $clave): void
    {
        if (
            mb_strlen($clave) < 8
            || mb_strlen($clave) > 32
            || preg_match('/\s/', $clave)
            || !preg_match('/[A-Z]/', $clave)
            || !preg_match('/[a-z]/', $clave)
            || !preg_match('/[0-9]/', $clave)
            || !preg_match('/[^A-Za-z0-9]/', $clave)
        ) {
            throw new ExcepcionApi(
                'La contraseña inicial debe tener entre 8 y 32 caracteres sin espacios, con mayúscula, minúscula, número y carácter especial.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }
    }
}

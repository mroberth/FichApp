<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use DateTimeZone;

final readonly class ActualizarAcademiaDTO
{
    public function __construct(
        public string $nombre,
        public ?string $documentoFiscal,
        public ?string $telefono,
        public ?string $correo,
        public string $zonaHoraria,
        public ?string $logoUrl
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $nombre = trim((string)($payload['nombre'] ?? ''));
        $documentoFiscal = CrearAcademiaDTO::normalizarDocumentoFiscal(
            isset($payload['documento_fiscal']) ? (string)$payload['documento_fiscal'] : null
        );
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

        return new self(
            nombre: $nombre,
            documentoFiscal: $documentoFiscal,
            telefono: $telefono,
            correo: $correo,
            zonaHoraria: $zonaHoraria,
            logoUrl: $logoUrl
        );
    }
}

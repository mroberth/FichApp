<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class GuardarFichaMedicaDTO
{
    public function __construct(
        public ?string $grupoSanguineo,
        public ?string $alergias,
        public ?string $condicionMedica,
        public ?string $contactoEmergencia,
        public ?string $numeroEmergencia,
        public ?string $fechaCertificadoMedico
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $grupoSanguineo = isset($payload['grupo_sanguineo']) && trim((string)$payload['grupo_sanguineo']) !== ''
            ? strtoupper(trim((string)$payload['grupo_sanguineo']))
            : null;

        $alergias = isset($payload['alergias']) && trim((string)$payload['alergias']) !== ''
            ? trim((string)$payload['alergias'])
            : null;

        $condicionMedica = isset($payload['condicion_medica']) && trim((string)$payload['condicion_medica']) !== ''
            ? trim((string)$payload['condicion_medica'])
            : null;

        $contactoEmergencia = isset($payload['contacto_emergencia']) && trim((string)$payload['contacto_emergencia']) !== ''
            ? trim((string)$payload['contacto_emergencia'])
            : null;

        $numeroEmergencia = isset($payload['numero_emergencia']) && trim((string)$payload['numero_emergencia']) !== ''
            ? trim((string)$payload['numero_emergencia'])
            : null;

        $fechaCertificadoMedico = isset($payload['fecha_certificado_medico']) && trim((string)$payload['fecha_certificado_medico']) !== ''
            ? trim((string)$payload['fecha_certificado_medico'])
            : null;

        if ($grupoSanguineo !== null) {
            $gruposPermitidos = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
            if (!in_array($grupoSanguineo, $gruposPermitidos, true)) {
                throw new ExcepcionApi(
                    "El grupo sanguíneo debe ser uno de los siguientes: " . implode(', ', $gruposPermitidos),
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        }

        if ($contactoEmergencia !== null && mb_strlen($contactoEmergencia) > 100) {
            throw new ExcepcionApi(
                'El nombre del contacto de emergencia no puede exceder 100 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($numeroEmergencia !== null && mb_strlen($numeroEmergencia) > 30) {
            throw new ExcepcionApi(
                'El número de emergencia no puede exceder 30 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($fechaCertificadoMedico !== null) {
            $d = \DateTimeImmutable::createFromFormat('Y-m-d', $fechaCertificadoMedico);
            if (!$d || $d->format('Y-m-d') !== $fechaCertificadoMedico) {
                throw new ExcepcionApi(
                    'La fecha del certificado médico debe tener el formato YYYY-MM-DD.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        }

        return new self(
            grupoSanguineo: $grupoSanguineo,
            alergias: $alergias,
            condicionMedica: $condicionMedica,
            contactoEmergencia: $contactoEmergencia,
            numeroEmergencia: $numeroEmergencia,
            fechaCertificadoMedico: $fechaCertificadoMedico
        );
    }
}

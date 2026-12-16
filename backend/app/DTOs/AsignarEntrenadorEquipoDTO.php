<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class AsignarEntrenadorEquipoDTO
{
    public const ROLES_CUERPO_TECNICO = [
        'principal',
        'asistente',
        'preparador_fisico',
        'entrenador_porteros'
    ];

    private const REGEX_UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';

    public function __construct(
        public string $idUsuario,
        public ?string $idTemporada,
        public string $rolCuerpoTecnico
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $idUsuario = trim((string)($payload['id_usuario'] ?? ''));
        if ($idUsuario === '' || !preg_match(self::REGEX_UUID, $idUsuario)) {
            throw new ExcepcionApi(
                'El id_usuario es obligatorio y debe ser un UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $idTemporadaRaw = isset($payload['id_temporada']) && $payload['id_temporada'] !== '' && $payload['id_temporada'] !== null
            ? trim((string)$payload['id_temporada'])
            : null;

        if ($idTemporadaRaw !== null && !preg_match(self::REGEX_UUID, $idTemporadaRaw)) {
            throw new ExcepcionApi(
                'El id_temporada debe ser un UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $rolCuerpoTecnico = strtolower(trim((string)($payload['rol_cuerpo_tecnico'] ?? 'principal')));
        if (!in_array($rolCuerpoTecnico, self::ROLES_CUERPO_TECNICO, true)) {
            throw new ExcepcionApi(
                'El rol_cuerpo_tecnico debe ser uno de: ' . implode(', ', self::ROLES_CUERPO_TECNICO) . '.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            idUsuario: $idUsuario,
            idTemporada: $idTemporadaRaw,
            rolCuerpoTecnico: $rolCuerpoTecnico
        );
    }
}

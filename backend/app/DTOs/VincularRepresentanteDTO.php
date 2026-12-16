<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class VincularRepresentanteDTO
{
    private const PARENTESCOS_PERMITIDOS = [
        'padre',
        'madre',
        'tutor_legal',
        'abuelo',
        'abuela',
        'tio',
        'tia',
        'otro'
    ];

    public function __construct(
        public string $idRepresentante,
        public string $parentesco,
        public bool $esContactoPrincipal
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $idRepresentante = trim((string)($payload['id_representante'] ?? ''));
        $parentesco = strtolower(trim((string)($payload['parentesco'] ?? 'padre')));

        if ($idRepresentante === '' || !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $idRepresentante)) {
            throw new ExcepcionApi(
                'El identificador del representante es obligatorio y debe tener formato UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!in_array($parentesco, self::PARENTESCOS_PERMITIDOS, true)) {
            throw new ExcepcionApi(
                'El parentesco debe ser uno de los valores permitidos: ' . implode(', ', self::PARENTESCOS_PERMITIDOS) . '.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $esContactoPrincipal = false;
        if (array_key_exists('es_contacto_principal', $payload)) {
            $parsed = filter_var($payload['es_contacto_principal'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($parsed === null) {
                throw new ExcepcionApi(
                    'El campo es_contacto_principal debe ser un valor booleano.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
            $esContactoPrincipal = $parsed;
        }

        return new self(
            idRepresentante: $idRepresentante,
            parentesco: $parentesco,
            esContactoPrincipal: $esContactoPrincipal
        );
    }
}

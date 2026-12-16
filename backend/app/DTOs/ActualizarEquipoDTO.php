<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class ActualizarEquipoDTO
{
    public function __construct(
        public string $idCategoria,
        public string $nombre,
        public string $genero
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $idCategoria = trim((string)($payload['id_categoria'] ?? ''));
        $nombre = trim((string)($payload['nombre'] ?? ''));
        $genero = strtolower(trim((string)($payload['genero'] ?? 'masculino')));

        if ($idCategoria === '' || !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i', $idCategoria)) {
            throw new ExcepcionApi(
                'El id_categoria es obligatorio y debe ser un UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($nombre === '' || mb_strlen($nombre) > 50) {
            throw new ExcepcionApi(
                'El nombre del equipo es obligatorio y no puede exceder 50 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!preg_match('/^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s\-]+$/u', $nombre) || !preg_match('/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/u', $nombre)) {
            throw new ExcepcionApi(
                'El nombre del equipo debe contener al menos una letra y no puede contener caracteres especiales no permitidos.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!in_array($genero, ['masculino', 'femenino', 'mixto'], true)) {
            throw new ExcepcionApi(
                "El género debe ser 'masculino', 'femenino' o 'mixto'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            idCategoria: $idCategoria,
            nombre: $nombre,
            genero: $genero
        );
    }
}

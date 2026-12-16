<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class AsignarJugadorEquipoDTO
{
    private const TIPOS_ASIGNACION = ['base', 'refuerzo'];
    private const REGEX_UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';

    public function __construct(
        public string $idJugador,
        public ?string $idTemporada,
        public string $tipoAsignacion,
        public ?string $dorsal,
        public ?string $posicion
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $idJugador = trim((string)($payload['id_jugador'] ?? ''));
        if ($idJugador === '' || !preg_match(self::REGEX_UUID, $idJugador)) {
            throw new ExcepcionApi(
                'El id_jugador es obligatorio y debe ser un UUID válido.',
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

        $tipoAsignacion = strtolower(trim((string)($payload['tipo_asignacion'] ?? 'base')));
        if (!in_array($tipoAsignacion, self::TIPOS_ASIGNACION, true)) {
            throw new ExcepcionApi(
                "El tipo_asignacion debe ser 'base' o 'refuerzo'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $dorsal = self::normalizarDorsal($payload['dorsal'] ?? null);
        $posicion = self::normalizarPosicion($payload['posicion'] ?? null);

        return new self(
            idJugador: $idJugador,
            idTemporada: $idTemporadaRaw,
            tipoAsignacion: $tipoAsignacion,
            dorsal: $dorsal,
            posicion: $posicion
        );
    }

    public static function normalizarDorsal(mixed $valor): ?string
    {
        if ($valor === null) {
            return null;
        }

        $dorsal = strtoupper(trim((string)$valor));
        if ($dorsal === '') {
            return null;
        }

        if (mb_strlen($dorsal) > 5 || !preg_match('/^[A-Z0-9]{1,5}$/', $dorsal)) {
            throw new ExcepcionApi(
                'El dorsal debe ser alfanumérico en mayúsculas de máximo 5 caracteres sin espacios ni símbolos (ej. 10 o 10B).',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return $dorsal;
    }

    public static function normalizarPosicion(mixed $valor): ?string
    {
        if ($valor === null) {
            return null;
        }

        $posicion = trim((string)$valor);
        if ($posicion === '') {
            return null;
        }

        if (mb_strlen($posicion) > 30) {
            throw new ExcepcionApi(
                'La posición no puede exceder los 30 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!preg_match('/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s\-]+$/u', $posicion) || !preg_match('/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/u', $posicion)) {
            throw new ExcepcionApi(
                'La posición solo puede contener letras, espacios y guiones.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return $posicion;
    }
}

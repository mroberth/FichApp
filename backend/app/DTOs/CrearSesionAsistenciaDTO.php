<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class CrearSesionAsistenciaDTO
{
    public function __construct(
        public ?string $id,
        public string $idEquipo,
        public ?string $idTemporada,
        public string $fecha,
        public ?string $horaInicio,
        public ?string $lugar,
        public ?string $observaciones
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $idRaw = isset($payload['id']) ? trim((string)$payload['id']) : '';
        $id = $idRaw !== '' ? $idRaw : null;
        if ($id !== null && !self::esUuidValido($id)) {
            throw new ExcepcionApi(
                'El identificador de la sesión debe tener formato UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $idEquipo = trim((string)($payload['id_equipo'] ?? ''));
        if ($idEquipo === '' || !self::esUuidValido($idEquipo)) {
            throw new ExcepcionApi(
                'El equipo seleccionado es obligatorio y debe ser un UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $idTemporadaRaw = isset($payload['id_temporada']) ? trim((string)$payload['id_temporada']) : '';
        $idTemporada = $idTemporadaRaw !== '' ? $idTemporadaRaw : null;
        if ($idTemporada !== null && !self::esUuidValido($idTemporada)) {
            throw new ExcepcionApi(
                'La temporada indicada debe tener formato UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $fecha = trim((string)($payload['fecha'] ?? ''));
        if (!self::esFechaIsoValida($fecha)) {
            throw new ExcepcionApi(
                'La fecha de la sesión es obligatoria y debe tener formato YYYY-MM-DD válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $horaRaw = isset($payload['hora_inicio']) ? trim((string)$payload['hora_inicio']) : '';
        $horaInicio = $horaRaw !== '' ? self::normalizarHora($horaRaw) : null;

        $lugarRaw = isset($payload['lugar']) ? trim((string)$payload['lugar']) : '';
        $lugar = $lugarRaw !== '' ? $lugarRaw : null;
        if ($lugar !== null && mb_strlen($lugar) > 150) {
            throw new ExcepcionApi(
                'El lugar de entrenamiento no puede exceder los 150 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $obsRaw = isset($payload['observaciones']) ? trim((string)$payload['observaciones']) : '';
        $observaciones = $obsRaw !== '' ? $obsRaw : null;
        if ($observaciones !== null && mb_strlen($observaciones) > 500) {
            throw new ExcepcionApi(
                'Las observaciones de la sesión no pueden exceder los 500 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            id: $id,
            idEquipo: $idEquipo,
            idTemporada: $idTemporada,
            fecha: $fecha,
            horaInicio: $horaInicio,
            lugar: $lugar,
            observaciones: $observaciones
        );
    }

    private static function esUuidValido(string $valor): bool
    {
        return (bool)preg_match(
            '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i',
            $valor
        );
    }

    private static function esFechaIsoValida(string $fecha): bool
    {
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha)) {
            return false;
        }

        [$anio, $mes, $dia] = array_map('intval', explode('-', $fecha));
        return checkdate($mes, $dia, $anio);
    }

    private static function normalizarHora(string $hora): string
    {
        if (preg_match('/^([01]\d|2[0-3]):([0-5]\d)$/', $hora)) {
            return $hora . ':00';
        }

        if (preg_match('/^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/', $hora)) {
            return $hora;
        }

        throw new ExcepcionApi(
            'La hora de inicio debe tener formato HH:MM o HH:MM:SS válido.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }
}

<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

/**
 * DTO inmutable para la apertura de una sesión de asistencia (RF-ASI-01).
 */
final readonly class CrearSesionAsistenciaDTO
{
    public function __construct(
        public ?string $id,
        public string $idEquipo,
        public ?string $idTemporada,
        public string $fecha,
        public ?string $horaInicio,
        public ?string $lugar,
        public ?string $observaciones,
    ) {
    }

    public static function desdeArray(array $datos): self
    {
        $id = isset($datos['id']) && trim((string) $datos['id']) !== ''
            ? trim((string) $datos['id'])
            : null;

        if ($id !== null && !self::esUuidValido($id)) {
            throw new ExcepcionApi(
                'El identificador de la sesión debe ser un UUID válido.',
                ErrorCodes::VALIDACION_FALLIDA,
                422
            );
        }

        $idEquipo = trim((string) ($datos['id_equipo'] ?? ''));
        if ($idEquipo === '' || !self::esUuidValido($idEquipo)) {
            throw new ExcepcionApi(
                'El campo id_equipo es obligatorio y debe ser un UUID válido.',
                ErrorCodes::VALIDACION_FALLIDA,
                422
            );
        }

        $idTemporada = isset($datos['id_temporada']) && trim((string) $datos['id_temporada']) !== ''
            ? trim((string) $datos['id_temporada'])
            : null;

        if ($idTemporada !== null && !self::esUuidValido($idTemporada)) {
            throw new ExcepcionApi(
                'El campo id_temporada debe ser un UUID válido.',
                ErrorCodes::VALIDACION_FALLIDA,
                422
            );
        }

        $fecha = trim((string) ($datos['fecha'] ?? ''));
        if ($fecha === '' || !self::esFechaValida($fecha)) {
            throw new ExcepcionApi(
                'El campo fecha es obligatorio y debe tener formato YYYY-MM-DD.',
                ErrorCodes::VALIDACION_FALLIDA,
                422
            );
        }

        $horaInicio = isset($datos['hora_inicio']) && trim((string) $datos['hora_inicio']) !== ''
            ? trim((string) $datos['hora_inicio'])
            : null;

        if ($horaInicio !== null && !preg_match('/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/', $horaInicio)) {
            throw new ExcepcionApi(
                'El campo hora_inicio debe tener formato HH:MM o HH:MM:SS.',
                ErrorCodes::VALIDACION_FALLIDA,
                422
            );
        }

        $lugar = isset($datos['lugar']) && trim((string) $datos['lugar']) !== ''
            ? mb_substr(trim((string) $datos['lugar']), 0, 150)
            : null;

        $observaciones = isset($datos['observaciones']) && trim((string) $datos['observaciones']) !== ''
            ? trim((string) $datos['observaciones'])
            : null;

        return new self(
            id: $id,
            idEquipo: $idEquipo,
            idTemporada: $idTemporada,
            fecha: $fecha,
            horaInicio: $horaInicio,
            lugar: $lugar,
            observaciones: $observaciones,
        );
    }

    private static function esUuidValido(string $uuid): bool
    {
        return preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $uuid) === 1;
    }

    private static function esFechaValida(string $fecha): bool
    {
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha) !== 1) {
            return false;
        }
        $partes = explode('-', $fecha);
        return checkdate((int) $partes[1], (int) $partes[2], (int) $partes[0]);
    }
}

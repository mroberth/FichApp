<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class SincronizarAsistenciaDTO
{
    public const MAX_SESIONES_POR_LOTE = 50;

    /**
     * @param array<int, array{
     *     id: string,
     *     id_equipo: string,
     *     id_temporada: ?string,
     *     fecha: string,
     *     hora_inicio: ?string,
     *     lugar: ?string,
     *     observaciones: ?string,
     *     registros: array<int, array{id: ?string, id_jugador: string, estado_asistencia: string, observaciones: ?string}>
     * }> $sesiones
     */
    public function __construct(
        public array $sesiones
    ) {}

    public static function desdePeticion(array $payload): self
    {
        if (!isset($payload['sesiones']) || !is_array($payload['sesiones']) || count($payload['sesiones']) === 0) {
            throw new ExcepcionApi(
                'El lote de sincronización debe incluir al menos una sesión de asistencia.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (count($payload['sesiones']) > self::MAX_SESIONES_POR_LOTE) {
            throw new ExcepcionApi(
                'El lote excede el máximo permitido de ' . self::MAX_SESIONES_POR_LOTE . ' sesiones por petición.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $sesionesNormalizadas = [];

        foreach ($payload['sesiones'] as $indice => $item) {
            if (!is_array($item)) {
                throw new ExcepcionApi(
                    "La sesión en la posición {$indice} tiene un formato inválido.",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $idCliente = trim((string)($item['id'] ?? ''));
            if ($idCliente === '' || !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $idCliente)) {
                throw new ExcepcionApi(
                    "Toda sesión del lote offline (posición {$indice}) debe incluir un UUID válido generado por el cliente.",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $sesionDto = CrearSesionAsistenciaDTO::desdePeticion($item);

            $registros = [];
            if (isset($item['registros']) && is_array($item['registros']) && count($item['registros']) > 0) {
                $registrosDto = GuardarRegistrosAsistenciaDTO::desdePeticion(['registros' => $item['registros']]);
                $registros = $registrosDto->registros;
            }

            $sesionesNormalizadas[] = [
                'id' => $idCliente,
                'id_equipo' => $sesionDto->idEquipo,
                'id_temporada' => $sesionDto->idTemporada,
                'fecha' => $sesionDto->fecha,
                'hora_inicio' => $sesionDto->horaInicio,
                'lugar' => $sesionDto->lugar,
                'observaciones' => $sesionDto->observaciones,
                'registros' => $registros
            ];
        }

        return new self(sesiones: $sesionesNormalizadas);
    }
}

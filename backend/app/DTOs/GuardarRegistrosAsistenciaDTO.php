<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

/**
 * DTO inmutable para el pase de lista individual o masivo de una sesión (RF-ASI-02).
 */
final readonly class GuardarRegistrosAsistenciaDTO
{
    public const array ESTADOS_PERMITIDOS = ['asistio', 'no_asistio', 'justificado'];

    /**
     * @param array<int, array{id: ?string, id_jugador: string, estado_asistencia: string, observaciones: ?string}> $registros
     */
    public function __construct(
        public array $registros,
    ) {
    }

    public static function desdeArray(array $datos): self
    {
        if (!isset($datos['registros']) || !is_array($datos['registros']) || count($datos['registros']) === 0) {
            throw new ExcepcionApi(
                'Debe enviar al menos un registro de asistencia en el arreglo registros.',
                ErrorCodes::VALIDACION_FALLIDA,
                422
            );
        }

        $registrosValidados = [];
        foreach ($datos['registros'] as $indice => $item) {
            if (!is_array($item)) {
                throw new ExcepcionApi(
                    "El registro en la posición {$indice} tiene un formato inválido.",
                    ErrorCodes::VALIDACION_FALLIDA,
                    422
                );
            }

            $id = isset($item['id']) && trim((string) $item['id']) !== ''
                ? trim((string) $item['id'])
                : null;

            if ($id !== null && !self::esUuidValido($id)) {
                throw new ExcepcionApi(
                    "El id del registro en la posición {$indice} debe ser un UUID válido.",
                    ErrorCodes::VALIDACION_FALLIDA,
                    422
                );
            }

            $idJugador = trim((string) ($item['id_jugador'] ?? ''));
            if ($idJugador === '' || !self::esUuidValido($idJugador)) {
                throw new ExcepcionApi(
                    "El id_jugador en la posición {$indice} es obligatorio y debe ser un UUID válido.",
                    ErrorCodes::VALIDACION_FALLIDA,
                    422
                );
            }

            $estado = trim((string) ($item['estado_asistencia'] ?? ''));
            if (!in_array($estado, self::ESTADOS_PERMITIDOS, true)) {
                throw new ExcepcionApi(
                    "El estado_asistencia '{$estado}' no es válido. Permitidos: asistio, no_asistio, justificado.",
                    ErrorCodes::VALIDACION_FALLIDA,
                    422
                );
            }

            $observaciones = isset($item['observaciones']) && trim((string) $item['observaciones']) !== ''
                ? trim((string) $item['observaciones'])
                : null;

            $registrosValidados[] = [
                'id' => $id,
                'id_jugador' => $idJugador,
                'estado_asistencia' => $estado,
                'observaciones' => $observaciones,
            ];
        }

        return new self(registros: $registrosValidados);
    }

    private static function esUuidValido(string $uuid): bool
    {
        return preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $uuid) === 1;
    }
}

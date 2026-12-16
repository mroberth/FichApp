<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

/**
 * DTO inmutable para la sincronización idempotente en lote Offline-First (RF-ASI-03).
 */
final readonly class SincronizarAsistenciaLoteDTO
{
    /**
     * @param array<int, array{
     *   id: string,
     *   id_equipo: string,
     *   id_temporada: ?string,
     *   fecha: string,
     *   hora_inicio: ?string,
     *   lugar: ?string,
     *   observaciones: ?string,
     *   registros: array<int, array{id: string, id_jugador: string, estado_asistencia: string, observaciones: ?string}>
     * }> $sesiones
     */
    public function __construct(
        public array $sesiones,
    ) {
    }

    public static function desdeArray(array $datos): self
    {
        if (!isset($datos['sesiones']) || !is_array($datos['sesiones']) || count($datos['sesiones']) === 0) {
            throw new ExcepcionApi(
                'Debe enviar al menos una sesión en el arreglo sesiones para sincronizar.',
                ErrorCodes::VALIDACION_FALLIDA,
                422
            );
        }

        $sesionesValidadas = [];
        foreach ($datos['sesiones'] as $indice => $sesion) {
            if (!is_array($sesion)) {
                throw new ExcepcionApi(
                    "La sesión en la posición {$indice} tiene un formato inválido.",
                    ErrorCodes::VALIDACION_FALLIDA,
                    422
                );
            }

            $idSesion = trim((string) ($sesion['id'] ?? ''));
            if ($idSesion === '' || !self::esUuidValido($idSesion)) {
                throw new ExcepcionApi(
                    "La sesión en la posición {$indice} requiere un UUID válido generado en el cliente.",
                    ErrorCodes::VALIDACION_FALLIDA,
                    422
                );
            }

            $sesionDto = CrearSesionAsistenciaDTO::desdeArray($sesion);

            $registrosValidados = [];
            if (isset($sesion['registros'])) {
                if (!is_array($sesion['registros'])) {
                    throw new ExcepcionApi(
                        "El campo registros de la sesión {$idSesion} debe ser un arreglo.",
                        ErrorCodes::VALIDACION_FALLIDA,
                        422
                    );
                }

                if (count($sesion['registros']) > 0) {
                    foreach ($sesion['registros'] as $idxReg => $reg) {
                        if (!is_array($reg) || empty($reg['id']) || !self::esUuidValido((string) $reg['id'])) {
                            throw new ExcepcionApi(
                                "El registro {$idxReg} de la sesión {$idSesion} requiere un UUID válido generado en el cliente.",
                                ErrorCodes::VALIDACION_FALLIDA,
                                422
                            );
                        }
                    }
                    $registrosDto = GuardarRegistrosAsistenciaDTO::desdeArray(['registros' => $sesion['registros']]);
                    $registrosValidados = $registrosDto->registros;
                }
            }

            $sesionesValidadas[] = [
                'id' => $idSesion,
                'id_equipo' => $sesionDto->idEquipo,
                'id_temporada' => $sesionDto->idTemporada,
                'fecha' => $sesionDto->fecha,
                'hora_inicio' => $sesionDto->horaInicio,
                'lugar' => $sesionDto->lugar,
                'observaciones' => $sesionDto->observaciones,
                'registros' => $registrosValidados,
            ];
        }

        return new self(sesiones: $sesionesValidadas);
    }

    private static function esUuidValido(string $uuid): bool
    {
        return preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $uuid) === 1;
    }
}

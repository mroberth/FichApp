<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class GuardarRegistrosAsistenciaDTO
{
    public const ESTADOS_VALIDOS = ['asistio', 'no_asistio', 'justificado'];

    /**
     * @param array<int, array{id: ?string, id_jugador: string, estado_asistencia: string, observaciones: ?string}> $registros
     */
    public function __construct(
        public array $registros
    ) {}

    public static function desdePeticion(array $payload): self
    {
        if (!isset($payload['registros']) || !is_array($payload['registros']) || count($payload['registros']) === 0) {
            throw new ExcepcionApi(
                'Debe enviar al menos un registro de asistencia para guardar el pase de lista.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $registrosNormalizados = [];
        $jugadoresVistos = [];

        foreach ($payload['registros'] as $indice => $item) {
            if (!is_array($item)) {
                throw new ExcepcionApi(
                    "El registro en la posición {$indice} tiene un formato inválido.",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $idRaw = isset($item['id']) ? trim((string)$item['id']) : '';
            $id = $idRaw !== '' ? $idRaw : null;
            if ($id !== null && !self::esUuidValido($id)) {
                throw new ExcepcionApi(
                    "El identificador del registro en la posición {$indice} no es un UUID válido.",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $idJugador = trim((string)($item['id_jugador'] ?? ''));
            if ($idJugador === '' || !self::esUuidValido($idJugador)) {
                throw new ExcepcionApi(
                    "El identificador del atleta en la posición {$indice} es obligatorio y debe ser un UUID válido.",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            if (isset($jugadoresVistos[$idJugador])) {
                throw new ExcepcionApi(
                    'No se permiten registros duplicados para el mismo atleta en una misma sesión.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
            $jugadoresVistos[$idJugador] = true;

            $estado = strtolower(trim((string)($item['estado_asistencia'] ?? '')));
            if (!in_array($estado, self::ESTADOS_VALIDOS, true)) {
                throw new ExcepcionApi(
                    'El estado de asistencia debe ser asistio, no_asistio o justificado.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $obsRaw = isset($item['observaciones']) ? trim((string)$item['observaciones']) : '';
            $observaciones = $obsRaw !== '' ? $obsRaw : null;
            if ($observaciones !== null && mb_strlen($observaciones) > 300) {
                throw new ExcepcionApi(
                    'Las observaciones por atleta no pueden exceder los 300 caracteres.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $registrosNormalizados[] = [
                'id' => $id,
                'id_jugador' => $idJugador,
                'estado_asistencia' => $estado,
                'observaciones' => $observaciones
            ];
        }

        return new self(registros: $registrosNormalizados);
    }

    private static function esUuidValido(string $valor): bool
    {
        return (bool)preg_match(
            '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i',
            $valor
        );
    }
}

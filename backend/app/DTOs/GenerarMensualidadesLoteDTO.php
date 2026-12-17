<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class GenerarMensualidadesLoteDTO
{
    private const REGEX_UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';

    public function __construct(
        public int $anio,
        public int $mes,
        public string $periodoInicio,
        public string $periodoFin,
        public ?string $idPoliticaCobranza,
        public ?string $descripcion
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $anioRaw = $payload['anio'] ?? (int)date('Y');
        $mesRaw = $payload['mes'] ?? (int)date('n');
        $idPoliticaRaw = isset($payload['id_politica_cobranza']) ? trim((string)$payload['id_politica_cobranza']) : '';
        $idPolitica = $idPoliticaRaw !== '' ? $idPoliticaRaw : null;
        $descripcionRaw = isset($payload['descripcion']) ? trim((string)$payload['descripcion']) : '';
        $descripcion = $descripcionRaw !== '' ? $descripcionRaw : null;

        if (!is_numeric($anioRaw) || !is_numeric($mesRaw)) {
            throw new ExcepcionApi(
                'El año y el mes deben ser valores numéricos enteros.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $anio = (int)$anioRaw;
        $mes = (int)$mesRaw;

        if ($anio < 2024 || $anio > 2100) {
            throw new ExcepcionApi(
                'El año indicado para generar mensualidades está fuera de rango (2024-2100).',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($mes < 1 || $mes > 12) {
            throw new ExcepcionApi(
                'El mes debe estar comprendido entre 1 y 12.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($idPolitica !== null && !preg_match(self::REGEX_UUID, $idPolitica)) {
            throw new ExcepcionApi(
                'El identificador de la política de cobranza debe ser un UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($descripcion !== null && mb_strlen($descripcion) > 150) {
            throw new ExcepcionApi(
                'La descripción no puede superar los 150 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $periodoInicio = sprintf('%04d-%02d-01', $anio, $mes);
        $periodoFin = date('Y-m-t', strtotime($periodoInicio));

        return new self(
            anio: $anio,
            mes: $mes,
            periodoInicio: $periodoInicio,
            periodoFin: $periodoFin,
            idPoliticaCobranza: $idPolitica,
            descripcion: $descripcion
        );
    }
}

<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\DecimalMath;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class AplicarSaldoFavorDTO
{
    private const REGEX_UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';

    public function __construct(
        public string $idRepresentante,
        public string $idObligacion,
        public string $montoUsd,
        public string $descripcion
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $idRepresentante = trim((string)($payload['id_representante'] ?? ''));
        $idObligacion = trim((string)($payload['id_obligacion'] ?? ''));
        $montoRaw = str_replace(',', '.', trim((string)($payload['monto_usd'] ?? '')));
        $descripcion = trim((string)($payload['descripcion'] ?? 'Aplicación de saldo a favor a obligación pendiente'));

        if ($idRepresentante === '' || !preg_match(self::REGEX_UUID, $idRepresentante)) {
            throw new ExcepcionApi(
                'El identificador del representante es obligatorio y debe ser un UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($idObligacion === '' || !preg_match(self::REGEX_UUID, $idObligacion)) {
            throw new ExcepcionApi(
                'El identificador de la obligación es obligatorio y debe ser un UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($montoRaw === '' || !preg_match('/^\d+(\.\d{1,2})?$/', $montoRaw) || !DecimalMath::esMayor($montoRaw, '0.00')) {
            throw new ExcepcionApi(
                'El monto a aplicar en USD debe ser mayor a cero con hasta 2 decimales.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($descripcion === '') {
            $descripcion = 'Aplicación de saldo a favor a obligación pendiente';
        }

        return new self(
            idRepresentante: $idRepresentante,
            idObligacion: $idObligacion,
            montoUsd: DecimalMath::redondear($montoRaw, DecimalMath::ESCALA_MONETARIA),
            descripcion: $descripcion
        );
    }
}

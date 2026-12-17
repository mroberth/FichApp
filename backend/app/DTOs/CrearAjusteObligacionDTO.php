<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\DecimalMath;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class CrearAjusteObligacionDTO
{
    private const TIPOS_MANUALES = ['descuento_manual', 'ajuste_exoneracion', 'correccion'];

    public function __construct(
        public string $tipoAjuste,
        public string $montoUsd,
        public string $motivo
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $tipoAjuste = strtolower(trim((string)($payload['tipo_ajuste'] ?? '')));
        $montoRaw = str_replace(',', '.', trim((string)($payload['monto_usd'] ?? '')));
        $motivo = trim((string)($payload['motivo'] ?? ''));

        if (!in_array($tipoAjuste, self::TIPOS_MANUALES, true)) {
            throw new ExcepcionApi(
                'El tipo de ajuste manual debe ser descuento_manual, ajuste_exoneracion o correccion.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($montoRaw === '' || !preg_match('/^\d+(\.\d{1,2})?$/', $montoRaw) || !DecimalMath::esMayor($montoRaw, '0.00')) {
            throw new ExcepcionApi(
                'El monto del ajuste en USD debe ser mayor a cero con hasta 2 decimales.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($motivo === '' || mb_strlen($motivo) < 5) {
            throw new ExcepcionApi(
                'Debes indicar el motivo del ajuste (mínimo 5 caracteres).',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            tipoAjuste: $tipoAjuste,
            montoUsd: DecimalMath::redondear($montoRaw, DecimalMath::ESCALA_MONETARIA),
            motivo: $motivo
        );
    }
}

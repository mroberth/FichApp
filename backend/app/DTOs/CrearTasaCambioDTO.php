<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\DecimalMath;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class CrearTasaCambioDTO
{
    public function __construct(
        public string $monedaBase,
        public string $monedaCotizada,
        public string $valorTasa,
        public string $vigenteDesde,
        public string $fuente
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $monedaBase = strtoupper(trim((string)($payload['moneda_base'] ?? 'USD')));
        $monedaCotizada = strtoupper(trim((string)($payload['moneda_cotizada'] ?? 'VES')));
        $valorRaw = str_replace(',', '.', trim((string)($payload['valor_tasa'] ?? '')));
        $vigenteRaw = trim((string)($payload['vigente_desde'] ?? ''));
        $fuente = trim((string)($payload['fuente'] ?? 'BCV'));

        if ($monedaBase !== 'USD' || $monedaCotizada !== 'VES') {
            throw new ExcepcionApi(
                'Solo se admite la paridad bimonetaria USD a VES.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($valorRaw === '' || !preg_match('/^\d+(\.\d{1,8})?$/', $valorRaw)) {
            throw new ExcepcionApi(
                'El valor de la tasa debe ser un número positivo con hasta 8 decimales.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!DecimalMath::esMayor($valorRaw, '0', DecimalMath::ESCALA_TASA)) {
            throw new ExcepcionApi(
                'El valor de la tasa de cambio debe ser mayor a cero.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $valorNormalizado = DecimalMath::redondear($valorRaw, DecimalMath::ESCALA_TASA);

        if ($vigenteRaw === '') {
            $vigenteDesde = date('c');
        } else {
            $dt = date_create($vigenteRaw);
            if ($dt === false) {
                throw new ExcepcionApi(
                    'La fecha vigente_desde no tiene un formato ISO válido.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
            $vigenteDesde = $dt->format('c');
        }

        if ($fuente === '') {
            $fuente = 'BCV';
        }

        if (mb_strlen($fuente) > 50) {
            throw new ExcepcionApi(
                'La fuente de la tasa no puede superar los 50 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            monedaBase: $monedaBase,
            monedaCotizada: $monedaCotizada,
            valorTasa: $valorNormalizado,
            vigenteDesde: $vigenteDesde,
            fuente: $fuente
        );
    }
}

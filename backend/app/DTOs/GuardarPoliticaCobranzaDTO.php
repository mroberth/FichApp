<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\DecimalMath;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class GuardarPoliticaCobranzaDTO
{
    public function __construct(
        public string $nombre,
        public string $montoOrdinarioUsd,
        public bool $aplicaProntoPago,
        public ?string $montoProntoPagoUsd,
        public ?int $diaLimiteProntoPago,
        public int $diaVencimientoOrdinario,
        public string $vigenteDesde,
        public ?string $vigenteHasta,
        public bool $cerrarAnterior
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $nombre = trim((string)($payload['nombre'] ?? 'Mensualidad Estándar'));
        $montoOrdRaw = str_replace(',', '.', trim((string)($payload['monto_ordinario_usd'] ?? '')));
        $aplicaProntoPago = filter_var($payload['aplica_pronto_pago'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $montoProntoRaw = isset($payload['monto_pronto_pago_usd']) && $payload['monto_pronto_pago_usd'] !== ''
            ? str_replace(',', '.', trim((string)$payload['monto_pronto_pago_usd']))
            : null;
        $diaLimiteRaw = $payload['dia_limite_pronto_pago'] ?? null;
        $diaVencRaw = $payload['dia_vencimiento_ordinario'] ?? 28;
        $vigenteDesde = trim((string)($payload['vigente_desde'] ?? date('Y-m-d')));
        $vigenteHastaRaw = isset($payload['vigente_hasta']) ? trim((string)$payload['vigente_hasta']) : '';
        $vigenteHasta = $vigenteHastaRaw !== '' ? $vigenteHastaRaw : null;
        $cerrarAnterior = filter_var($payload['cerrar_anterior'] ?? true, FILTER_VALIDATE_BOOLEAN);

        if ($nombre === '' || mb_strlen($nombre) > 100) {
            throw new ExcepcionApi(
                'El nombre de la política es obligatorio y debe tener máximo 100 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($montoOrdRaw === '' || !preg_match('/^\d+(\.\d{1,2})?$/', $montoOrdRaw) || !DecimalMath::esMayor($montoOrdRaw, '0.00')) {
            throw new ExcepcionApi(
                'El monto ordinario en USD debe ser un número positivo con hasta 2 decimales.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $montoOrdinario = DecimalMath::redondear($montoOrdRaw, DecimalMath::ESCALA_MONETARIA);

        if (!is_numeric($diaVencRaw)) {
            throw new ExcepcionApi(
                'El día de vencimiento ordinario debe ser un número entero entre 1 y 31.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }
        $diaVencimiento = (int)$diaVencRaw;
        if ($diaVencimiento < 1 || $diaVencimiento > 31) {
            throw new ExcepcionApi(
                'El día de vencimiento ordinario debe estar entre 1 y 31.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $montoProntoPago = null;
        $diaLimiteProntoPago = null;

        if ($aplicaProntoPago) {
            if ($montoProntoRaw === null || !preg_match('/^\d+(\.\d{1,2})?$/', $montoProntoRaw)) {
                throw new ExcepcionApi(
                    'Al activar pronto-pago debes indicar un monto_pronto_pago_usd válido.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $montoProntoPago = DecimalMath::redondear($montoProntoRaw, DecimalMath::ESCALA_MONETARIA);

            if (!DecimalMath::esMayor($montoProntoPago, '0.00') || !DecimalMath::esMenor($montoProntoPago, $montoOrdinario)) {
                throw new ExcepcionApi(
                    'El monto de pronto-pago debe ser mayor a 0 y estrictamente menor al monto ordinario.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            if ($diaLimiteRaw === null || $diaLimiteRaw === '' || !is_numeric($diaLimiteRaw)) {
                throw new ExcepcionApi(
                    'Al activar pronto-pago debes indicar un día límite válido (entre 1 y 28).',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $diaLimiteProntoPago = (int)$diaLimiteRaw;
            if ($diaLimiteProntoPago < 1 || $diaLimiteProntoPago > 28) {
                throw new ExcepcionApi(
                    'El día límite de pronto-pago debe estar entre 1 y 28.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            if ($diaLimiteProntoPago >= $diaVencimiento) {
                throw new ExcepcionApi(
                    'El día límite de pronto-pago debe ser anterior al día de vencimiento ordinario.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        }

        if (!self::esFechaIsoValida($vigenteDesde)) {
            throw new ExcepcionApi(
                'La fecha vigente_desde debe tener formato YYYY-MM-DD válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($vigenteHasta !== null) {
            if (!self::esFechaIsoValida($vigenteHasta)) {
                throw new ExcepcionApi(
                    'La fecha vigente_hasta debe tener formato YYYY-MM-DD válido.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
            if ($vigenteHasta < $vigenteDesde) {
                throw new ExcepcionApi(
                    'La fecha vigente_hasta no puede ser anterior a vigente_desde.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        }

        return new self(
            nombre: $nombre,
            montoOrdinarioUsd: $montoOrdinario,
            aplicaProntoPago: $aplicaProntoPago,
            montoProntoPagoUsd: $montoProntoPago,
            diaLimiteProntoPago: $diaLimiteProntoPago,
            diaVencimientoOrdinario: $diaVencimiento,
            vigenteDesde: $vigenteDesde,
            vigenteHasta: $vigenteHasta,
            cerrarAnterior: $cerrarAnterior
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
}

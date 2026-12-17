<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\DecimalMath;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class CrearExcepcionCobroDTO
{
    private const TIPOS_PERMITIDOS = ['tarifa_reducida', 'exoneracion'];
    private const REGEX_UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';

    public function __construct(
        public string $idJugador,
        public string $tipoExcepcion,
        public ?string $montoMensualUsd,
        public bool $permiteProntoPago,
        public ?string $montoProntoPagoUsd,
        public string $vigenteDesde,
        public ?string $vigenteHasta,
        public string $motivo
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $idJugador = trim((string)($payload['id_jugador'] ?? ''));
        $tipoExcepcion = strtolower(trim((string)($payload['tipo_excepcion'] ?? '')));
        $montoMensualRaw = isset($payload['monto_mensual_usd']) && $payload['monto_mensual_usd'] !== ''
            ? str_replace(',', '.', trim((string)$payload['monto_mensual_usd']))
            : null;
        $permiteProntoPago = filter_var($payload['permite_pronto_pago'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $montoProntoRaw = isset($payload['monto_pronto_pago_usd']) && $payload['monto_pronto_pago_usd'] !== ''
            ? str_replace(',', '.', trim((string)$payload['monto_pronto_pago_usd']))
            : null;
        $vigenteDesde = trim((string)($payload['vigente_desde'] ?? date('Y-m-d')));
        $vigenteHastaRaw = isset($payload['vigente_hasta']) ? trim((string)$payload['vigente_hasta']) : '';
        $vigenteHasta = $vigenteHastaRaw !== '' ? $vigenteHastaRaw : null;
        $motivo = trim((string)($payload['motivo'] ?? ''));

        if ($idJugador === '' || !preg_match(self::REGEX_UUID, $idJugador)) {
            throw new ExcepcionApi(
                'El identificador del jugador (id_jugador) es obligatorio y debe ser un UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!in_array($tipoExcepcion, self::TIPOS_PERMITIDOS, true)) {
            throw new ExcepcionApi(
                'El tipo de excepción debe ser tarifa_reducida o exoneracion.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($motivo === '' || mb_strlen($motivo) < 5) {
            throw new ExcepcionApi(
                'Debes indicar el motivo de la beca o excepción (mínimo 5 caracteres).',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $montoMensual = null;
        $montoProntoPago = null;

        if ($tipoExcepcion === 'exoneracion') {
            $montoMensual = '0.00';
            $permiteProntoPago = false;
            $montoProntoPago = null;
        } else {
            if ($montoMensualRaw === null || !preg_match('/^\d+(\.\d{1,2})?$/', $montoMensualRaw) || !DecimalMath::esMayor($montoMensualRaw, '0.00')) {
                throw new ExcepcionApi(
                    'Para tarifa_reducida debes indicar un monto_mensual_usd mayor a 0.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
            $montoMensual = DecimalMath::redondear($montoMensualRaw, DecimalMath::ESCALA_MONETARIA);

            if ($permiteProntoPago) {
                if ($montoProntoRaw === null || !preg_match('/^\d+(\.\d{1,2})?$/', $montoProntoRaw)) {
                    throw new ExcepcionApi(
                        'Al permitir pronto-pago en una beca debes indicar monto_pronto_pago_usd válido.',
                        ErrorCodes::DATOS_INVALIDOS,
                        422
                    );
                }
                $montoProntoPago = DecimalMath::redondear($montoProntoRaw, DecimalMath::ESCALA_MONETARIA);

                if (!DecimalMath::esMayor($montoProntoPago, '0.00') || !DecimalMath::esMenor($montoProntoPago, $montoMensual)) {
                    throw new ExcepcionApi(
                        'El monto de pronto-pago de la beca debe ser mayor a 0 y menor al monto mensual reducido.',
                        ErrorCodes::DATOS_INVALIDOS,
                        422
                    );
                }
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
            idJugador: $idJugador,
            tipoExcepcion: $tipoExcepcion,
            montoMensualUsd: $montoMensual,
            permiteProntoPago: $permiteProntoPago,
            montoProntoPagoUsd: $montoProntoPago,
            vigenteDesde: $vigenteDesde,
            vigenteHasta: $vigenteHasta,
            motivo: $motivo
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

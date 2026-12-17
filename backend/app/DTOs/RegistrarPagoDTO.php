<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\DecimalMath;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class RegistrarPagoDTO
{
    private const MONEDAS_PERMITIDAS = ['USD', 'VES'];
    private const METODOS_PERMITIDOS = [
        'pago_movil',
        'transferencia_bancaria',
        'efectivo_usd',
        'efectivo_ves',
        'zelle'
    ];
    private const METODOS_SOLO_USD = ['efectivo_usd', 'zelle'];
    private const METODOS_SOLO_VES = ['pago_movil', 'efectivo_ves'];
    private const REGEX_UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';

    /**
     * @param array<int, array{id_obligacion: string, monto_imputado_usd: string}> $imputaciones
     */
    public function __construct(
        public string $idRepresentante,
        public string $montoRecibido,
        public string $monedaRecibida,
        public string $metodoPago,
        public ?string $referencia,
        public ?string $comprobanteUrl,
        public string $fechaRecepcion,
        public ?string $idTasaCambio,
        public string $claveIdempotencia,
        public array $imputaciones
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $idRepresentante = trim((string)($payload['id_representante'] ?? ''));
        $montoRaw = str_replace(',', '.', trim((string)($payload['monto_recibido'] ?? '')));
        $monedaRecibida = strtoupper(trim((string)($payload['moneda_recibida'] ?? '')));
        $metodoPago = strtolower(trim((string)($payload['metodo_pago'] ?? '')));
        $referenciaRaw = isset($payload['referencia']) ? trim((string)$payload['referencia']) : '';
        $referencia = $referenciaRaw !== '' ? $referenciaRaw : null;
        $comprobanteRaw = isset($payload['comprobante_url']) ? trim((string)$payload['comprobante_url']) : '';
        $comprobanteUrl = $comprobanteRaw !== '' ? $comprobanteRaw : null;
        $fechaRecepcionRaw = trim((string)($payload['fecha_recepcion'] ?? ''));
        $idTasaRaw = isset($payload['id_tasa_cambio']) ? trim((string)$payload['id_tasa_cambio']) : '';
        $idTasaCambio = $idTasaRaw !== '' ? $idTasaRaw : null;
        $claveIdempotencia = trim((string)($payload['clave_idempotencia'] ?? ''));
        $imputacionesRaw = $payload['imputaciones'] ?? [];

        if ($idRepresentante === '' || !preg_match(self::REGEX_UUID, $idRepresentante)) {
            throw new ExcepcionApi(
                'El identificador del representante (id_representante) es obligatorio y debe ser un UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($montoRaw === '' || !preg_match('/^\d+(\.\d{1,2})?$/', $montoRaw) || !DecimalMath::esMayor($montoRaw, '0.00')) {
            throw new ExcepcionApi(
                'El monto recibido debe ser un número positivo con hasta 2 decimales.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!in_array($monedaRecibida, self::MONEDAS_PERMITIDAS, true)) {
            throw new ExcepcionApi(
                'La moneda recibida debe ser USD o VES.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!in_array($metodoPago, self::METODOS_PERMITIDOS, true)) {
            throw new ExcepcionApi(
                'Método de pago inválido. Permitidos: pago_movil, transferencia_bancaria, efectivo_usd, efectivo_ves, zelle.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (in_array($metodoPago, self::METODOS_SOLO_USD, true) && $monedaRecibida !== 'USD') {
            throw new ExcepcionApi(
                "El método de pago '{$metodoPago}' requiere moneda_recibida = USD.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (in_array($metodoPago, self::METODOS_SOLO_VES, true) && $monedaRecibida !== 'VES') {
            throw new ExcepcionApi(
                "El método de pago '{$metodoPago}' requiere moneda_recibida = VES.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (in_array($metodoPago, ['pago_movil', 'transferencia_bancaria', 'zelle'], true) && $referencia === null) {
            throw new ExcepcionApi(
                'Los pagos electrónicos (Pago Móvil, Transferencia o Zelle) requieren un número de referencia.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($referencia !== null && mb_strlen($referencia) > 100) {
            throw new ExcepcionApi(
                'La referencia no puede superar los 100 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($fechaRecepcionRaw === '') {
            $fechaRecepcion = date('c');
        } else {
            $dt = date_create($fechaRecepcionRaw);
            if ($dt === false) {
                throw new ExcepcionApi(
                    'La fecha_recepcion no tiene un formato ISO válido.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
            $fechaRecepcion = $dt->format('c');
        }

        if ($idTasaCambio !== null && !preg_match(self::REGEX_UUID, $idTasaCambio)) {
            throw new ExcepcionApi(
                'El identificador de tasa de cambio debe ser un UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($claveIdempotencia === '' || mb_strlen($claveIdempotencia) > 100) {
            throw new ExcepcionApi(
                'La clave_idempotencia es obligatoria y debe tener máximo 100 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!is_array($imputacionesRaw)) {
            throw new ExcepcionApi(
                'El campo imputaciones debe ser una lista de obligaciones y montos.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $imputaciones = [];
        $obligacionesVistas = [];

        foreach ($imputacionesRaw as $indice => $item) {
            if (!is_array($item)) {
                throw new ExcepcionApi(
                    "La imputación en la posición {$indice} tiene formato inválido.",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $idObligacion = trim((string)($item['id_obligacion'] ?? ''));
            $montoImpRaw = str_replace(',', '.', trim((string)($item['monto_imputado_usd'] ?? '')));

            if ($idObligacion === '' || !preg_match(self::REGEX_UUID, $idObligacion)) {
                throw new ExcepcionApi(
                    "La imputación #{$indice} contiene un id_obligacion inválido.",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            if (isset($obligacionesVistas[$idObligacion])) {
                throw new ExcepcionApi(
                    'No puedes imputar la misma obligación más de una vez en el mismo pago.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
            $obligacionesVistas[$idObligacion] = true;

            if ($montoImpRaw === '' || !preg_match('/^\d+(\.\d{1,2})?$/', $montoImpRaw) || !DecimalMath::esMayor($montoImpRaw, '0.00')) {
                throw new ExcepcionApi(
                    "El monto imputado en USD de la imputación #{$indice} debe ser mayor a cero.",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $imputaciones[] = [
                'id_obligacion' => $idObligacion,
                'monto_imputado_usd' => DecimalMath::redondear($montoImpRaw, DecimalMath::ESCALA_MONETARIA)
            ];
        }

        return new self(
            idRepresentante: $idRepresentante,
            montoRecibido: DecimalMath::redondear($montoRaw, DecimalMath::ESCALA_MONETARIA),
            monedaRecibida: $monedaRecibida,
            metodoPago: $metodoPago,
            referencia: $referencia,
            comprobanteUrl: $comprobanteUrl,
            fechaRecepcion: $fechaRecepcion,
            idTasaCambio: $idTasaCambio,
            claveIdempotencia: $claveIdempotencia,
            imputaciones: $imputaciones
        );
    }
}

<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\DecimalMath;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class CrearGastoDTO
{
    private const CATEGORIAS_PERMITIDAS = [
        'material_deportivo',
        'nomina_entrenadores',
        'logistica',
        'mantenimiento',
        'otro'
    ];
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

    public function __construct(
        public string $categoria,
        public string $concepto,
        public string $montoOriginal,
        public string $moneda,
        public string $metodoPago,
        public ?string $referencia,
        public ?string $beneficiario,
        public ?string $comprobanteUrl,
        public string $fechaGasto,
        public ?string $idTasaCambio,
        public string $claveIdempotencia
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $categoria = strtolower(trim((string)($payload['categoria'] ?? '')));
        $concepto = trim((string)($payload['concepto'] ?? ''));
        $montoRaw = str_replace(',', '.', trim((string)($payload['monto_original'] ?? '')));
        $moneda = strtoupper(trim((string)($payload['moneda'] ?? '')));
        $metodoPago = strtolower(trim((string)($payload['metodo_pago'] ?? '')));
        $referenciaRaw = isset($payload['referencia']) ? trim((string)$payload['referencia']) : '';
        $referencia = $referenciaRaw !== '' ? $referenciaRaw : null;
        $beneficiarioRaw = isset($payload['beneficiario']) ? trim((string)$payload['beneficiario']) : '';
        $beneficiario = $beneficiarioRaw !== '' ? $beneficiarioRaw : null;
        $comprobanteRaw = isset($payload['comprobante_url']) ? trim((string)$payload['comprobante_url']) : '';
        $comprobanteUrl = $comprobanteRaw !== '' ? $comprobanteRaw : null;
        $fechaGasto = trim((string)($payload['fecha_gasto'] ?? date('Y-m-d')));
        $idTasaRaw = isset($payload['id_tasa_cambio']) ? trim((string)$payload['id_tasa_cambio']) : '';
        $idTasaCambio = $idTasaRaw !== '' ? $idTasaRaw : null;
        $claveIdempotencia = trim((string)($payload['clave_idempotencia'] ?? ''));

        if (!in_array($categoria, self::CATEGORIAS_PERMITIDAS, true)) {
            throw new ExcepcionApi(
                'Categoría de egreso inválida. Permitidas: material_deportivo, nomina_entrenadores, logistica, mantenimiento, otro.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($concepto === '' || mb_strlen($concepto) > 150) {
            throw new ExcepcionApi(
                'El concepto del gasto es obligatorio y debe tener máximo 150 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($montoRaw === '' || !preg_match('/^\d+(\.\d{1,2})?$/', $montoRaw) || !DecimalMath::esMayor($montoRaw, '0.00')) {
            throw new ExcepcionApi(
                'El monto del gasto debe ser mayor a cero con hasta 2 decimales.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!in_array($moneda, self::MONEDAS_PERMITIDAS, true)) {
            throw new ExcepcionApi(
                'La moneda del gasto debe ser USD o VES.',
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

        if (in_array($metodoPago, self::METODOS_SOLO_USD, true) && $moneda !== 'USD') {
            throw new ExcepcionApi(
                "El método de pago '{$metodoPago}' requiere moneda = USD.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (in_array($metodoPago, self::METODOS_SOLO_VES, true) && $moneda !== 'VES') {
            throw new ExcepcionApi(
                "El método de pago '{$metodoPago}' requiere moneda = VES.",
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

        if ($beneficiario !== null && mb_strlen($beneficiario) > 150) {
            throw new ExcepcionApi(
                'El beneficiario no puede superar los 150 caracteres.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $fechaGasto)) {
            throw new ExcepcionApi(
                'La fecha_gasto debe tener formato YYYY-MM-DD válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }
        [$anio, $mes, $dia] = array_map('intval', explode('-', $fechaGasto));
        if (!checkdate($mes, $dia, $anio)) {
            throw new ExcepcionApi(
                'La fecha_gasto no es una fecha calendario válida.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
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

        return new self(
            categoria: $categoria,
            concepto: $concepto,
            montoOriginal: DecimalMath::redondear($montoRaw, DecimalMath::ESCALA_MONETARIA),
            moneda: $moneda,
            metodoPago: $metodoPago,
            referencia: $referencia,
            beneficiario: $beneficiario,
            comprobanteUrl: $comprobanteUrl,
            fechaGasto: $fechaGasto,
            idTasaCambio: $idTasaCambio,
            claveIdempotencia: $claveIdempotencia
        );
    }
}

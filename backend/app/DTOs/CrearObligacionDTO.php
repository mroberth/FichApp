<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\DecimalMath;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class CrearObligacionDTO
{
    private const CONCEPTOS_PERMITIDOS = ['mensualidad', 'inscripcion', 'uniforme', 'torneo', 'otro'];
    private const REGEX_UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i';

    public function __construct(
        public string $idJugador,
        public string $concepto,
        public ?string $descripcion,
        public ?string $periodoInicio,
        public ?string $periodoFin,
        public ?string $fechaVencimiento,
        public ?string $montoOrdinarioUsd,
        public ?string $montoProntoPagoUsd,
        public ?string $fechaLimiteProntoPago,
        public ?string $idPoliticaCobranza
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $idJugador = trim((string)($payload['id_jugador'] ?? ''));
        $concepto = strtolower(trim((string)($payload['concepto'] ?? 'mensualidad')));
        $descripcionRaw = isset($payload['descripcion']) ? trim((string)$payload['descripcion']) : '';
        $descripcion = $descripcionRaw !== '' ? $descripcionRaw : null;

        $periodoInicioRaw = isset($payload['periodo_inicio']) ? trim((string)$payload['periodo_inicio']) : '';
        $periodoInicio = $periodoInicioRaw !== '' ? $periodoInicioRaw : null;

        $periodoFinRaw = isset($payload['periodo_fin']) ? trim((string)$payload['periodo_fin']) : '';
        $periodoFin = $periodoFinRaw !== '' ? $periodoFinRaw : null;

        $fechaVencRaw = isset($payload['fecha_vencimiento']) ? trim((string)$payload['fecha_vencimiento']) : '';
        $fechaVencimiento = $fechaVencRaw !== '' ? $fechaVencRaw : null;

        $montoOrdRaw = isset($payload['monto_ordinario_usd']) && $payload['monto_ordinario_usd'] !== ''
            ? str_replace(',', '.', trim((string)$payload['monto_ordinario_usd']))
            : null;
        $montoProntoRaw = isset($payload['monto_pronto_pago_usd']) && $payload['monto_pronto_pago_usd'] !== ''
            ? str_replace(',', '.', trim((string)$payload['monto_pronto_pago_usd']))
            : null;

        $fechaLimiteRaw = isset($payload['fecha_limite_pronto_pago']) ? trim((string)$payload['fecha_limite_pronto_pago']) : '';
        $fechaLimiteProntoPago = $fechaLimiteRaw !== '' ? $fechaLimiteRaw : null;

        $idPoliticaRaw = isset($payload['id_politica_cobranza']) ? trim((string)$payload['id_politica_cobranza']) : '';
        $idPolitica = $idPoliticaRaw !== '' ? $idPoliticaRaw : null;

        if ($idJugador === '' || !preg_match(self::REGEX_UUID, $idJugador)) {
            throw new ExcepcionApi(
                'El identificador del atleta (id_jugador) es obligatorio y debe ser un UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if (!in_array($concepto, self::CONCEPTOS_PERMITIDOS, true)) {
            throw new ExcepcionApi(
                'El concepto debe ser mensualidad, inscripcion, uniforme, torneo u otro.',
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

        if ($idPolitica !== null && !preg_match(self::REGEX_UUID, $idPolitica)) {
            throw new ExcepcionApi(
                'El identificador de política de cobranza debe ser un UUID válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($concepto === 'mensualidad') {
            if ($periodoInicio === null || !self::esFechaIsoValida($periodoInicio)) {
                throw new ExcepcionApi(
                    'Para el concepto mensualidad debes especificar periodo_inicio (formato YYYY-MM-DD).',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
            // Normalizar siempre al primer día del mes para garantizar idempotencia
            $periodoInicio = substr($periodoInicio, 0, 7) . '-01';
            if ($periodoFin === null) {
                $periodoFin = date('Y-m-t', strtotime($periodoInicio));
            }
        }

        if ($periodoInicio !== null && !self::esFechaIsoValida($periodoInicio)) {
            throw new ExcepcionApi(
                'periodo_inicio debe tener formato YYYY-MM-DD válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($periodoFin !== null) {
            if (!self::esFechaIsoValida($periodoFin)) {
                throw new ExcepcionApi(
                    'periodo_fin debe tener formato YYYY-MM-DD válido.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
            if ($periodoInicio !== null && $periodoFin < $periodoInicio) {
                throw new ExcepcionApi(
                    'periodo_fin no puede ser anterior a periodo_inicio.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        }

        if ($fechaVencimiento !== null && !self::esFechaIsoValida($fechaVencimiento)) {
            throw new ExcepcionApi(
                'fecha_vencimiento debe tener formato YYYY-MM-DD válido.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($concepto !== 'mensualidad' && $fechaVencimiento === null) {
            throw new ExcepcionApi(
                'Debes indicar fecha_vencimiento para obligaciones distintas a mensualidad.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $montoOrdinario = null;
        if ($montoOrdRaw !== null) {
            if (!preg_match('/^\d+(\.\d{1,2})?$/', $montoOrdRaw)) {
                throw new ExcepcionApi(
                    'monto_ordinario_usd debe ser un monto numérico válido con hasta 2 decimales.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
            $montoOrdinario = DecimalMath::redondear($montoOrdRaw, DecimalMath::ESCALA_MONETARIA);
            if ($concepto !== 'mensualidad' && !DecimalMath::esMayor($montoOrdinario, '0.00')) {
                throw new ExcepcionApi(
                    'El monto de la obligación debe ser mayor a cero.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        } elseif ($concepto !== 'mensualidad') {
            throw new ExcepcionApi(
                'Debes indicar monto_ordinario_usd para obligaciones distintas a mensualidad.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $montoProntoPago = null;
        if ($montoProntoRaw !== null) {
            if (!preg_match('/^\d+(\.\d{1,2})?$/', $montoProntoRaw)) {
                throw new ExcepcionApi(
                    'monto_pronto_pago_usd debe ser un monto numérico válido con hasta 2 decimales.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
            $montoProntoPago = DecimalMath::redondear($montoProntoRaw, DecimalMath::ESCALA_MONETARIA);
            if ($montoOrdinario !== null && !DecimalMath::esMenor($montoProntoPago, $montoOrdinario)) {
                throw new ExcepcionApi(
                    'monto_pronto_pago_usd debe ser menor al monto ordinario.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
            if ($fechaLimiteProntoPago === null) {
                throw new ExcepcionApi(
                    'Si defines monto_pronto_pago_usd debes indicar fecha_limite_pronto_pago.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        }

        if ($fechaLimiteProntoPago !== null) {
            if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $fechaLimiteProntoPago)) {
                $fechaLimiteProntoPago .= 'T23:59:59-04:00';
            }
            $dt = date_create($fechaLimiteProntoPago);
            if ($dt === false) {
                throw new ExcepcionApi(
                    'fecha_limite_pronto_pago no tiene un formato de fecha/hora válido.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
            $fechaLimiteProntoPago = $dt->format('c');
        }

        return new self(
            idJugador: $idJugador,
            concepto: $concepto,
            descripcion: $descripcion,
            periodoInicio: $periodoInicio,
            periodoFin: $periodoFin,
            fechaVencimiento: $fechaVencimiento,
            montoOrdinarioUsd: $montoOrdinario,
            montoProntoPagoUsd: $montoProntoPago,
            fechaLimiteProntoPago: $fechaLimiteProntoPago,
            idPoliticaCobranza: $idPolitica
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

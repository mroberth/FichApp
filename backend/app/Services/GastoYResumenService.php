<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\DecimalMath;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\AnularGastoDTO;
use App\DTOs\CrearGastoDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\GastoRepository;
use App\Repositories\MovimientoSaldoFavorRepository;
use App\Repositories\ObligacionRepository;
use App\Repositories\PagoRepository;
use App\Repositories\PoliticaCobranzaRepository;
use App\Repositories\TasaCambioRepository;

final class GastoYResumenService
{
    public function __construct(
        private GastoRepository $gastoRepo,
        private PagoRepository $pagoRepo,
        private ObligacionRepository $obligacionRepo,
        private MovimientoSaldoFavorRepository $saldoFavorRepo,
        private TasaCambioRepository $tasaRepo,
        private PoliticaCobranzaRepository $politicaRepo,
        private AuditoriaRepository $auditoriaRepo,
        private Database $db
    ) {}

    // =========================================================================
    // RF-FIN-10: Egresos Operativos de la Academia
    // =========================================================================

    public function listarGastos(
        string $idAcademia,
        ?string $categoria = null,
        ?string $estado = null,
        ?string $moneda = null,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null,
        int $limite = 50,
        int $offset = 0
    ): array {
        $limite = max(1, min(100, $limite));
        $offset = max(0, $offset);

        return [
            'total' => $this->gastoRepo->contarPorAcademia(
                $idAcademia,
                $categoria,
                $estado,
                $moneda,
                $fechaDesde,
                $fechaHasta
            ),
            'gastos' => $this->gastoRepo->listarPorAcademia(
                $idAcademia,
                $categoria,
                $estado,
                $moneda,
                $fechaDesde,
                $fechaHasta,
                $limite,
                $offset
            )
        ];
    }

    public function obtenerGasto(string $id, string $idAcademia): array
    {
        $gasto = $this->gastoRepo->buscarPorIdYAcademia($id, $idAcademia);
        if (!$gasto) {
            throw new ExcepcionApi(
                'El gasto solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        return $gasto;
    }

    public function registrarGasto(
        CrearGastoDTO $dto,
        string $idAcademia,
        string $idUsuario
    ): array {
        $previo = $this->gastoRepo->buscarPorClaveIdempotencia($dto->claveIdempotencia, $idAcademia);
        if ($previo !== null) {
            $previo['idempotente'] = true;
            return $previo;
        }

        $idTasaCambio = null;
        $valorTasaAplicada = null;

        if ($dto->moneda === 'VES') {
            $tasa = $dto->idTasaCambio !== null
                ? $this->tasaRepo->buscarPorIdYAcademia($dto->idTasaCambio, $idAcademia)
                : $this->tasaRepo->obtenerVigente($idAcademia);

            if (!$tasa) {
                throw new ExcepcionApi(
                    'Debes registrar una tasa de cambio BCV vigente antes de asentar egresos en bolívares (VES).',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $idTasaCambio = $tasa['id'];
            $valorTasaAplicada = DecimalMath::redondear((string)$tasa['valor_tasa'], DecimalMath::ESCALA_TASA);
            $equivalenteUsd = DecimalMath::redondear(
                DecimalMath::dividir($dto->montoOriginal, $valorTasaAplicada, 6),
                DecimalMath::ESCALA_MONETARIA
            );

            if (!DecimalMath::esMayor($equivalenteUsd, '0.00')) {
                throw new ExcepcionApi(
                    'El monto del gasto en bolívares produce un equivalente en USD igual a cero.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        } else {
            $equivalenteUsd = $dto->montoOriginal;
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $gasto = $this->gastoRepo->crear([
                'id_academia' => $idAcademia,
                'categoria' => $dto->categoria,
                'concepto' => $dto->concepto,
                'monto_original' => $dto->montoOriginal,
                'moneda' => $dto->moneda,
                'equivalente_usd' => $equivalenteUsd,
                'id_tasa_cambio' => $idTasaCambio,
                'valor_tasa_aplicada' => $valorTasaAplicada,
                'metodo_pago' => $dto->metodoPago,
                'referencia' => $dto->referencia,
                'beneficiario' => $dto->beneficiario,
                'comprobante_url' => $dto->comprobanteUrl,
                'fecha_gasto' => $dto->fechaGasto,
                'id_usuario_registro' => $idUsuario,
                'clave_idempotencia' => $dto->claveIdempotencia
            ]);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'REGISTRAR_GASTO',
                'gasto',
                $gasto['id'],
                [
                    'categoria' => $dto->categoria,
                    'concepto' => $dto->concepto,
                    'monto_original' => $dto->montoOriginal,
                    'moneda' => $dto->moneda,
                    'equivalente_usd' => $equivalenteUsd,
                    'valor_tasa_aplicada' => $valorTasaAplicada
                ]
            );

            $pdo->commit();
            $gasto['idempotente'] = false;
            return $gasto;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function anularGasto(
        string $idGasto,
        AnularGastoDTO $dto,
        string $idAcademia,
        string $idUsuario
    ): array {
        $existente = $this->gastoRepo->buscarPorIdYAcademia($idGasto, $idAcademia);
        if (!$existente) {
            throw new ExcepcionApi(
                'El gasto solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($existente['estado'] === 'anulado') {
            throw new ExcepcionApi(
                'Este gasto ya se encuentra anulado.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $anulado = $this->gastoRepo->anular($idGasto, $idAcademia, $idUsuario, $dto->motivoAnulacion);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'ANULAR_GASTO',
                'gasto',
                $idGasto,
                [
                    'concepto' => $existente['concepto'],
                    'equivalente_usd' => $existente['equivalente_usd'],
                    'motivo_anulacion' => $dto->motivoAnulacion
                ]
            );

            $pdo->commit();
            return $anulado;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    // =========================================================================
    // Resumen Ejecutivo Financiero y KPIs (Hub Finanzas + Dashboard Admin)
    // =========================================================================

    public function obtenerResumenFinanciero(
        string $idAcademia,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null
    ): array {
        $desde = $fechaDesde ?? date('Y-m-01');
        $hasta = $fechaHasta ?? date('Y-m-t');

        $this->obligacionRepo->sincronizarVencimientos($idAcademia);

        $tasaVigente = $this->tasaRepo->obtenerVigente($idAcademia);
        $politicaVigente = $this->politicaRepo->obtenerVigente($idAcademia);
        $ingresos = $this->pagoRepo->obtenerResumenIngresos($idAcademia, $desde, $hasta);
        $egresos = $this->gastoRepo->obtenerResumenEgresos($idAcademia, $desde, $hasta);
        $cartera = $this->obligacionRepo->obtenerResumenCartera($idAcademia, $desde, $hasta);
        $saldoFavorTotal = DecimalMath::redondear(
            $this->saldoFavorRepo->obtenerTotalSaldoFavorAcademia($idAcademia),
            2
        );

        $ingresosUsd = DecimalMath::redondear($ingresos['total_usd'], 2);
        $egresosUsd = DecimalMath::redondear($egresos['total_usd'], 2);
        $flujoNetoUsd = DecimalMath::restar($ingresosUsd, $egresosUsd);

        $carteraPendienteVes = null;
        if ($tasaVigente !== null && isset($tasaVigente['valor_tasa'])) {
            $carteraPendienteVes = DecimalMath::redondear(
                DecimalMath::multiplicar($cartera['total_pendiente_usd'], (string)$tasaVigente['valor_tasa'], 4),
                2
            );
        }

        return [
            'periodo' => [
                'fecha_desde' => $desde,
                'fecha_hasta' => $hasta
            ],
            'tasa_bcv_vigente' => $tasaVigente,
            'politica_vigente' => $politicaVigente,
            'ingresos' => [
                'total_usd' => $ingresosUsd,
                'total_operaciones' => $ingresos['total_operaciones'],
                'por_metodo' => $ingresos['por_metodo']
            ],
            'egresos' => [
                'total_usd' => $egresosUsd,
                'total_operaciones' => $egresos['total_operaciones'],
                'por_categoria' => $egresos['por_categoria']
            ],
            'flujo_neto_usd' => $flujoNetoUsd,
            'cartera' => array_merge($cartera, [
                'total_pendiente_usd' => DecimalMath::redondear($cartera['total_pendiente_usd'], 2),
                'total_vencido_usd' => DecimalMath::redondear($cartera['total_vencido_usd'], 2),
                'total_pendiente_ves' => $carteraPendienteVes
            ]),
            'saldo_favor_total_usd' => $saldoFavorTotal
        ];
    }
}

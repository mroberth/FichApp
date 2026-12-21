<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\DecimalMath;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\AplicarSaldoFavorDTO;
use App\DTOs\RegistrarPagoDTO;
use App\DTOs\RevertirConsumoSaldoFavorDTO;
use App\DTOs\RevertirPagoDTO;
use App\Repositories\AcademiaRepository;
use App\Repositories\AuditoriaRepository;
use App\Repositories\ImputacionPagoRepository;
use App\Repositories\JugadorRepresentanteRepository;
use App\Repositories\MovimientoSaldoFavorRepository;
use App\Repositories\ObligacionRepository;
use App\Repositories\PagoRepository;
use App\Repositories\RepresentanteRepository;
use App\Repositories\TasaCambioRepository;

final class CobranzaService
{
    public function __construct(
        private PagoRepository $pagoRepo,
        private ImputacionPagoRepository $imputacionRepo,
        private ObligacionRepository $obligacionRepo,
        private MovimientoSaldoFavorRepository $saldoFavorRepo,
        private TasaCambioRepository $tasaRepo,
        private RepresentanteRepository $representanteRepo,
        private JugadorRepresentanteRepository $vinculoRepo,
        private ObligacionService $obligacionService,
        private AuditoriaRepository $auditoriaRepo,
        private Database $db,
        private ?AcademiaRepository $academiaRepo = null
    ) {}

    // =========================================================================
    // RF-FIN-05, RF-FIN-06, RF-FIN-07, RF-FIN-08: Pagos, Imputaciones y Excedentes
    // =========================================================================

    public function listarPagos(
        string $idAcademia,
        ?string $idRepresentante = null,
        ?string $estado = null,
        ?string $metodoPago = null,
        ?string $moneda = null,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null,
        int $limite = 50,
        int $offset = 0
    ): array {
        $limite = max(1, min(100, $limite));
        $offset = max(0, $offset);

        return [
            'total' => $this->pagoRepo->contarPorAcademia(
                $idAcademia,
                $idRepresentante,
                $estado,
                $metodoPago,
                $moneda,
                $fechaDesde,
                $fechaHasta
            ),
            'limite' => $limite,
            'offset' => $offset,
            'pagos' => $this->pagoRepo->listarPorAcademia(
                $idAcademia,
                $idRepresentante,
                $estado,
                $metodoPago,
                $moneda,
                $fechaDesde,
                $fechaHasta,
                $limite,
                $offset
            )
        ];
    }

    public function obtenerPagoDetalle(string $idPago, string $idAcademia): array
    {
        $pago = $this->pagoRepo->buscarPorIdYAcademia($idPago, $idAcademia);
        if (!$pago) {
            throw new ExcepcionApi(
                'El pago solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $pago['imputaciones'] = $this->imputacionRepo->listarPorPago($idPago, $idAcademia);
        $pago['excedente_saldo_favor'] = $this->saldoFavorRepo->buscarIngresoExcedentePorPago($idPago, $idAcademia);
        $pago['saldo_favor_disponible_usd'] = DecimalMath::redondear(
            $this->saldoFavorRepo->calcularSaldoDisponible($pago['id_representante'], $idAcademia),
            2
        );

        return $pago;
    }

    public function registrarPago(
        RegistrarPagoDTO $dto,
        string $idAcademia,
        string $idUsuario
    ): array {
        // 1. Idempotencia: si la clave ya fue asentada en esta academia, devolver sin duplicar
        $pagoPrevio = $this->pagoRepo->buscarPorClaveIdempotencia($dto->claveIdempotencia, $idAcademia);
        if ($pagoPrevio !== null) {
            $pagoPrevio['imputaciones'] = $this->imputacionRepo->listarPorPago($pagoPrevio['id'], $idAcademia);
            $pagoPrevio['excedente_saldo_favor'] = $this->saldoFavorRepo->buscarIngresoExcedentePorPago($pagoPrevio['id'], $idAcademia);
            $pagoPrevio['saldo_favor_disponible_usd'] = $this->saldoFavorRepo->calcularSaldoDisponible(
                $pagoPrevio['id_representante'],
                $idAcademia
            );
            $pagoPrevio['idempotente'] = true;
            return $pagoPrevio;
        }

        // 2. Validar representante en el tenant
        $representante = $this->representanteRepo->buscarPorIdYAcademia($dto->idRepresentante, $idAcademia);
        if (!$representante) {
            throw new ExcepcionApi(
                'El representante seleccionado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        // 3. Resolver tasa BCV congelada y equivalente_usd con bcmath
        $idTasaCambio = null;
        $valorTasaAplicada = null;

        if ($dto->monedaRecibida === 'VES') {
            $tasa = $dto->idTasaCambio !== null
                ? $this->tasaRepo->buscarPorIdYAcademia($dto->idTasaCambio, $idAcademia)
                : $this->tasaRepo->obtenerVigente($idAcademia);

            if (!$tasa) {
                throw new ExcepcionApi(
                    'Debes registrar una tasa de cambio BCV vigente antes de asentar pagos en bolívares (VES).',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $idTasaCambio = $tasa['id'];
            $valorTasaAplicada = DecimalMath::redondear((string)$tasa['valor_tasa'], DecimalMath::ESCALA_TASA);
            $equivalenteUsd = DecimalMath::redondear(
                DecimalMath::dividir($dto->montoRecibido, $valorTasaAplicada, 6),
                DecimalMath::ESCALA_MONETARIA
            );

            if (!DecimalMath::esMayor($equivalenteUsd, '0.00')) {
                throw new ExcepcionApi(
                    'El monto en bolívares convertido a la tasa vigente produce un equivalente en USD igual a cero.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        } else {
            $equivalenteUsd = $dto->montoRecibido;
        }

        // 4. Verificar que la suma de imputaciones no supere el equivalente en USD
        $totalImputado = '0.00';
        foreach ($dto->imputaciones as $imp) {
            $totalImputado = DecimalMath::sumar($totalImputado, $imp['monto_imputado_usd']);
        }

        if (DecimalMath::esMayor($totalImputado, $equivalenteUsd)) {
            throw new ExcepcionApi(
                "El total imputado (\${$totalImputado}) supera el equivalente en USD del pago (\${$equivalenteUsd}).",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        // 5. Obtener atletas vinculados al grupo familiar del representante
        $jugadoresFamilia = $this->vinculoRepo->listarJugadoresPorRepresentante($dto->idRepresentante, $idAcademia);
        $idsJugadoresFamilia = array_flip(array_column($jugadoresFamilia, 'id_jugador'));

        // 6. Ejecutar transacción atómica (RNF-05)
        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $pago = $this->pagoRepo->crear([
                'id_academia' => $idAcademia,
                'id_representante' => $dto->idRepresentante,
                'monto_recibido' => $dto->montoRecibido,
                'moneda_recibida' => $dto->monedaRecibida,
                'equivalente_usd' => $equivalenteUsd,
                'id_tasa_cambio' => $idTasaCambio,
                'valor_tasa_aplicada' => $valorTasaAplicada,
                'metodo_pago' => $dto->metodoPago,
                'referencia' => $dto->referencia,
                'comprobante_url' => $dto->comprobanteUrl,
                'fecha_recepcion' => $dto->fechaRecepcion,
                'id_usuario_registro' => $idUsuario,
                'clave_idempotencia' => $dto->claveIdempotencia
            ]);

            $imputacionesCreadas = [];
            $obligacionesActualizadas = [];

            foreach ($dto->imputaciones as $imp) {
                $filaObligacion = $this->obligacionRepo->bloquearFila($imp['id_obligacion'], $idAcademia);
                if (!$filaObligacion) {
                    throw new ExcepcionApi(
                        'Una de las obligaciones indicadas no existe en esta academia.',
                        ErrorCodes::RECURSO_NO_ENCONTRADO,
                        404
                    );
                }

                if (!isset($idsJugadoresFamilia[$filaObligacion['id_jugador']])) {
                    throw new ExcepcionApi(
                        'Una de las obligaciones no corresponde a un atleta vinculado a este representante.',
                        ErrorCodes::DATOS_INVALIDOS,
                        422
                    );
                }

                if (in_array($filaObligacion['estado'], ['pagada', 'exonerada'], true)) {
                    throw new ExcepcionApi(
                        'No se puede imputar un pago sobre una obligación ya pagada o exonerada.',
                        ErrorCodes::CONFLICTO_REGISTRO,
                        409
                    );
                }

                $estadoObligacion = $this->obligacionRepo->buscarConEstadoPorIdYAcademia($imp['id_obligacion'], $idAcademia);
                $saldoPendiente = DecimalMath::redondear((string)($estadoObligacion['saldo_pendiente_usd'] ?? '0.00'), 2);

                if (DecimalMath::esMayor($imp['monto_imputado_usd'], $saldoPendiente)) {
                    throw new ExcepcionApi(
                        "El monto imputado (\${$imp['monto_imputado_usd']}) supera el saldo pendiente (\${$saldoPendiente}) de la obligación.",
                        ErrorCodes::DATOS_INVALIDOS,
                        422
                    );
                }

                $creada = $this->imputacionRepo->crear([
                    'id_academia' => $idAcademia,
                    'id_pago' => $pago['id'],
                    'id_obligacion' => $imp['id_obligacion'],
                    'monto_imputado_usd' => $imp['monto_imputado_usd']
                ]);
                $imputacionesCreadas[] = $creada;

                $obligacionesActualizadas[] = $this->obligacionService->recalcularEstadoObligacionEnTransaccion(
                    $imp['id_obligacion'],
                    $idAcademia,
                    $idUsuario
                );
            }

            // 7. Asentar excedente en Libro Mayor de Saldo a Favor (RF-FIN-08)
            $excedenteUsd = DecimalMath::restar($equivalenteUsd, $totalImputado);
            $movimientoExcedente = null;

            if (DecimalMath::esMayor($excedenteUsd, '0.00')) {
                $movimientoExcedente = $this->saldoFavorRepo->crear([
                    'id_academia' => $idAcademia,
                    'id_representante' => $dto->idRepresentante,
                    'tipo_movimiento' => 'ingreso_excedente',
                    'monto_usd' => $excedenteUsd,
                    'id_pago_origen' => $pago['id'],
                    'id_obligacion_destino' => null,
                    'descripcion' => count($imputacionesCreadas) > 0
                        ? 'Excedente de pago acreditado automáticamente al saldo a favor.'
                        : 'Abono adelantado acreditado al saldo a favor del representante.',
                    'id_usuario_registro' => $idUsuario
                ]);
            }

            $saldoDisponible = $this->saldoFavorRepo->calcularSaldoDisponible($dto->idRepresentante, $idAcademia);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'REGISTRAR_PAGO',
                'pago',
                $pago['id'],
                [
                    'id_representante' => $dto->idRepresentante,
                    'monto_recibido' => $dto->montoRecibido,
                    'moneda_recibida' => $dto->monedaRecibida,
                    'equivalente_usd' => $equivalenteUsd,
                    'valor_tasa_aplicada' => $valorTasaAplicada,
                    'metodo_pago' => $dto->metodoPago,
                    'total_imputado_usd' => $totalImputado,
                    'excedente_saldo_favor_usd' => $excedenteUsd
                ]
            );

            $pdo->commit();

            return array_merge($pago, [
                'representante_nombre' => $representante['nombre'],
                'representante_apellido' => $representante['apellido'],
                'imputaciones' => $imputacionesCreadas,
                'obligaciones_actualizadas' => $obligacionesActualizadas,
                'excedente_saldo_favor' => $movimientoExcedente,
                'saldo_favor_disponible_usd' => $saldoDisponible,
                'idempotente' => false
            ]);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    // =========================================================================
    // RF-FIN-09: Reversión Contable No Destructiva de Pagos
    // =========================================================================

    public function revertirPago(
        string $idPago,
        RevertirPagoDTO $dto,
        string $idAcademia,
        string $idUsuario
    ): array {
        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $pago = $this->pagoRepo->buscarPorIdYAcademia($idPago, $idAcademia, bloquear: true);
            if (!$pago) {
                throw new ExcepcionApi(
                    'El pago solicitado no existe en esta academia.',
                    ErrorCodes::RECURSO_NO_ENCONTRADO,
                    404
                );
            }

            if ($pago['estado'] === 'revertido') {
                throw new ExcepcionApi(
                    'Este pago ya se encuentra revertido.',
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }

            // 1. Si el pago generó excedente en saldo a favor, verificar que aún esté disponible
            $ingresoExcedente = $this->saldoFavorRepo->buscarIngresoExcedentePorPago($idPago, $idAcademia);
            $reversionSaldo = null;

            if ($ingresoExcedente !== null) {
                $saldoDisponible = $this->saldoFavorRepo->calcularSaldoDisponible($pago['id_representante'], $idAcademia);
                $montoExcedente = DecimalMath::redondear((string)$ingresoExcedente['monto_usd'], 2);

                if (DecimalMath::esMenor($saldoDisponible, $montoExcedente)) {
                    throw new ExcepcionApi(
                        "No se puede revertir el pago porque su excedente de \${$montoExcedente} ya fue consumido en otra obligación (saldo actual: \${$saldoDisponible}). Revierte primero el consumo de saldo a favor.",
                        ErrorCodes::CONFLICTO_REGISTRO,
                        409
                    );
                }

                $reversionSaldo = $this->saldoFavorRepo->crear([
                    'id_academia' => $idAcademia,
                    'id_representante' => $pago['id_representante'],
                    'tipo_movimiento' => 'reversion_ingreso',
                    'monto_usd' => $montoExcedente,
                    'id_pago_origen' => $idPago,
                    'id_obligacion_destino' => null,
                    'descripcion' => 'Reversión de excedente por anulación de pago: ' . $dto->motivoReversion,
                    'id_usuario_registro' => $idUsuario
                ]);
            }

            // 2. Marcar pago como revertido y sus imputaciones como revertidas
            $pagoRevertido = $this->pagoRepo->marcarRevertido($idPago, $idAcademia, $idUsuario, $dto->motivoReversion);
            $imputacionesRevertidas = $this->imputacionRepo->revertirPorPago($idPago, $idAcademia);

            // 3. Recalcular estado y revocar pronto-pago en cada obligación afectada
            $obligacionesRecalculadas = [];
            foreach ($imputacionesRevertidas as $imp) {
                $this->obligacionRepo->bloquearFila($imp['id_obligacion'], $idAcademia);
                $obligacionesRecalculadas[] = $this->obligacionService->recalcularEstadoObligacionEnTransaccion(
                    $imp['id_obligacion'],
                    $idAcademia,
                    $idUsuario
                );
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'REVERTIR_PAGO',
                'pago',
                $idPago,
                [
                    'id_representante' => $pago['id_representante'],
                    'equivalente_usd' => $pago['equivalente_usd'],
                    'motivo_reversion' => $dto->motivoReversion,
                    'imputaciones_revertidas' => count($imputacionesRevertidas),
                    'reversion_saldo_favor_usd' => $reversionSaldo['monto_usd'] ?? '0.00'
                ]
            );

            $pdo->commit();

            return [
                'pago' => $pagoRevertido,
                'imputaciones_revertidas' => $imputacionesRevertidas,
                'reversion_saldo_favor' => $reversionSaldo,
                'obligaciones_recalculadas' => $obligacionesRecalculadas
            ];
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    // =========================================================================
    // RF-FIN-08: Libro Mayor de Saldo a Favor y Estado de Cuenta Familiar
    // =========================================================================

    public function listarSaldosFavorAcademia(string $idAcademia, bool $soloPositivos = true): array
    {
        $saldos = $this->saldoFavorRepo->listarSaldosPorAcademia($idAcademia, $soloPositivos);
        $totalAcademia = $this->saldoFavorRepo->obtenerTotalSaldoFavorAcademia($idAcademia);

        return [
            'total_saldo_favor_usd' => DecimalMath::redondear($totalAcademia, 2),
            'total_representantes' => count($saldos),
            'representantes' => $saldos
        ];
    }

    public function obtenerSaldoFavorRepresentante(string $idRepresentante, string $idAcademia): array
    {
        $representante = $this->representanteRepo->buscarPorIdYAcademia($idRepresentante, $idAcademia);
        if (!$representante) {
            throw new ExcepcionApi(
                'El representante solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $saldo = DecimalMath::redondear(
            $this->saldoFavorRepo->calcularSaldoDisponible($idRepresentante, $idAcademia),
            2
        );
        $movimientos = $this->saldoFavorRepo->listarPorRepresentante($idRepresentante, $idAcademia);

        return [
            'representante' => [
                'id' => $representante['id'],
                'nombre' => $representante['nombre'],
                'apellido' => $representante['apellido'],
                'tipo_cedula' => $representante['tipo_cedula'],
                'cedula' => $representante['cedula']
            ],
            'saldo_disponible_usd' => $saldo,
            'total_movimientos' => count($movimientos),
            'movimientos' => $movimientos
        ];
    }

    public function aplicarSaldoFavor(
        AplicarSaldoFavorDTO $dto,
        string $idAcademia,
        string $idUsuario
    ): array {
        $representante = $this->representanteRepo->buscarPorIdYAcademia($dto->idRepresentante, $idAcademia);
        if (!$representante) {
            throw new ExcepcionApi(
                'El representante seleccionado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $jugadoresFamilia = $this->vinculoRepo->listarJugadoresPorRepresentante($dto->idRepresentante, $idAcademia);
        $idsJugadoresFamilia = array_flip(array_column($jugadoresFamilia, 'id_jugador'));

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $filaObligacion = $this->obligacionRepo->bloquearFila($dto->idObligacion, $idAcademia);
            if (!$filaObligacion) {
                throw new ExcepcionApi(
                    'La obligación destino no existe en esta academia.',
                    ErrorCodes::RECURSO_NO_ENCONTRADO,
                    404
                );
            }

            if (!isset($idsJugadoresFamilia[$filaObligacion['id_jugador']])) {
                throw new ExcepcionApi(
                    'La obligación destino no pertenece a un atleta vinculado a este representante.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            if (in_array($filaObligacion['estado'], ['pagada', 'exonerada'], true)) {
                throw new ExcepcionApi(
                    'No se puede aplicar saldo a favor sobre una obligación ya pagada o exonerada.',
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }

            $saldoDisponible = DecimalMath::redondear(
                $this->saldoFavorRepo->calcularSaldoDisponible($dto->idRepresentante, $idAcademia),
                2
            );

            if (DecimalMath::esMayor($dto->montoUsd, $saldoDisponible)) {
                throw new ExcepcionApi(
                    "Saldo a favor insuficiente. Disponible: \${$saldoDisponible}, solicitado: \${$dto->montoUsd}.",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $estadoObligacion = $this->obligacionRepo->buscarConEstadoPorIdYAcademia($dto->idObligacion, $idAcademia);
            $saldoPendiente = DecimalMath::redondear((string)($estadoObligacion['saldo_pendiente_usd'] ?? '0.00'), 2);

            if (DecimalMath::esMayor($dto->montoUsd, $saldoPendiente)) {
                throw new ExcepcionApi(
                    "El monto a aplicar (\${$dto->montoUsd}) supera el saldo pendiente de la obligación (\${$saldoPendiente}).",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $movimiento = $this->saldoFavorRepo->crear([
                'id_academia' => $idAcademia,
                'id_representante' => $dto->idRepresentante,
                'tipo_movimiento' => 'consumo_obligacion',
                'monto_usd' => $dto->montoUsd,
                'id_pago_origen' => null,
                'id_obligacion_destino' => $dto->idObligacion,
                'descripcion' => $dto->descripcion,
                'id_usuario_registro' => $idUsuario
            ]);

            $obligacionActualizada = $this->obligacionService->recalcularEstadoObligacionEnTransaccion(
                $dto->idObligacion,
                $idAcademia,
                $idUsuario
            );

            $nuevoSaldoDisponible = DecimalMath::redondear(
                $this->saldoFavorRepo->calcularSaldoDisponible($dto->idRepresentante, $idAcademia),
                2
            );

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'APLICAR_SALDO_FAVOR',
                'movimiento_saldo_favor',
                $movimiento['id'],
                [
                    'id_representante' => $dto->idRepresentante,
                    'id_obligacion_destino' => $dto->idObligacion,
                    'monto_usd' => $dto->montoUsd,
                    'nuevo_saldo_disponible_usd' => $nuevoSaldoDisponible
                ]
            );

            $pdo->commit();

            return [
                'movimiento' => $movimiento,
                'obligacion' => $obligacionActualizada,
                'saldo_disponible_usd' => $nuevoSaldoDisponible
            ];
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function revertirConsumoSaldoFavor(
        string $idMovimiento,
        RevertirConsumoSaldoFavorDTO $dto,
        string $idAcademia,
        string $idUsuario
    ): array {
        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $movimiento = $this->saldoFavorRepo->buscarPorIdYAcademia($idMovimiento, $idAcademia);
            if (!$movimiento) {
                throw new ExcepcionApi(
                    'El movimiento de saldo a favor no existe en esta academia.',
                    ErrorCodes::RECURSO_NO_ENCONTRADO,
                    404
                );
            }

            if ($movimiento['tipo_movimiento'] !== 'consumo_obligacion' || $movimiento['id_obligacion_destino'] === null) {
                throw new ExcepcionApi(
                    'Solo se pueden revertir movimientos de tipo consumo_obligacion.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $idObligacion = (string)$movimiento['id_obligacion_destino'];
            $montoARevertir = DecimalMath::redondear((string)$movimiento['monto_usd'], 2);

            $this->obligacionRepo->bloquearFila($idObligacion, $idAcademia);

            $consumoNetoActual = DecimalMath::redondear(
                $this->saldoFavorRepo->sumarConsumosNetosPorObligacion(
                    $idObligacion,
                    $idAcademia,
                    $movimiento['id_representante']
                ),
                2
            );

            if (DecimalMath::esMenor($consumoNetoActual, $montoARevertir)) {
                throw new ExcepcionApi(
                    'Este consumo de saldo a favor ya fue revertido anteriormente.',
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }

            $reversion = $this->saldoFavorRepo->crear([
                'id_academia' => $idAcademia,
                'id_representante' => $movimiento['id_representante'],
                'tipo_movimiento' => 'reversion_consumo',
                'monto_usd' => $montoARevertir,
                'id_pago_origen' => null,
                'id_obligacion_destino' => $idObligacion,
                'descripcion' => 'Reversión de consumo de saldo a favor: ' . $dto->motivo,
                'id_usuario_registro' => $idUsuario
            ]);

            $obligacionActualizada = $this->obligacionService->recalcularEstadoObligacionEnTransaccion(
                $idObligacion,
                $idAcademia,
                $idUsuario
            );

            $nuevoSaldo = DecimalMath::redondear(
                $this->saldoFavorRepo->calcularSaldoDisponible($movimiento['id_representante'], $idAcademia),
                2
            );

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'REVERTIR_CONSUMO_SALDO_FAVOR',
                'movimiento_saldo_favor',
                $reversion['id'],
                [
                    'id_movimiento_original' => $idMovimiento,
                    'id_representante' => $movimiento['id_representante'],
                    'id_obligacion_destino' => $idObligacion,
                    'monto_usd' => $montoARevertir,
                    'motivo' => $dto->motivo
                ]
            );

            $pdo->commit();

            return [
                'movimiento_reversion' => $reversion,
                'obligacion' => $obligacionActualizada,
                'saldo_disponible_usd' => $nuevoSaldo
            ];
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function obtenerEstadoCuentaRepresentante(string $idRepresentante, string $idAcademia): array
    {
        $representante = $this->representanteRepo->buscarPorIdYAcademia($idRepresentante, $idAcademia);
        if (!$representante) {
            throw new ExcepcionApi(
                'El representante solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $this->obligacionRepo->sincronizarVencimientos($idAcademia);

        $tasaVigente = $this->tasaRepo->obtenerVigente($idAcademia);
        $jugadores = $this->vinculoRepo->listarJugadoresPorRepresentante($idRepresentante, $idAcademia);
        $obligaciones = $this->obligacionRepo->listarConEstadoPorAcademia(
            $idAcademia,
            idJugador: null,
            idRepresentante: $idRepresentante,
            estado: null,
            concepto: null,
            periodoInicio: null,
            termino: null,
            limite: 100,
            offset: 0
        );

        $totalDeudaUsd = '0.00';
        $totalDeudaProntoPagoUsd = '0.00';

        foreach ($obligaciones as &$ob) {
            $saldo = DecimalMath::redondear((string)$ob['saldo_pendiente_usd'], 2);
            if (in_array($ob['estado'], ['pendiente', 'parcial', 'vencida'], true)) {
                $totalDeudaUsd = DecimalMath::sumar($totalDeudaUsd, $saldo);

                if ($ob['estado_pronto_pago'] === 'disponible' && $ob['monto_pronto_pago_usd'] !== null) {
                    $cubierto = DecimalMath::sumar((string)$ob['total_pagado_usd'], (string)$ob['total_saldo_favor_usd']);
                    $faltantePronto = DecimalMath::restar((string)$ob['monto_pronto_pago_usd'], $cubierto);
                    $exigiblePronto = DecimalMath::esMayor($faltantePronto, '0.00') ? $faltantePronto : '0.00';
                    $totalDeudaProntoPagoUsd = DecimalMath::sumar($totalDeudaProntoPagoUsd, $exigiblePronto);
                } else {
                    $totalDeudaProntoPagoUsd = DecimalMath::sumar($totalDeudaProntoPagoUsd, $saldo);
                }
            }

            if ($tasaVigente !== null) {
                $ob['saldo_pendiente_ves'] = DecimalMath::redondear(
                    DecimalMath::multiplicar($saldo, (string)$tasaVigente['valor_tasa'], 4),
                    2
                );
            } else {
                $ob['saldo_pendiente_ves'] = null;
            }
        }
        unset($ob);

        $saldoFavor = DecimalMath::redondear(
            $this->saldoFavorRepo->calcularSaldoDisponible($idRepresentante, $idAcademia),
            2
        );

        $totalDeudaVes = $tasaVigente !== null
            ? DecimalMath::redondear(DecimalMath::multiplicar($totalDeudaUsd, (string)$tasaVigente['valor_tasa'], 4), 2)
            : null;

        $pagosRecientes = $this->pagoRepo->listarPorAcademia(
            $idAcademia,
            idRepresentante: $idRepresentante,
            limite: 20,
            offset: 0
        );

        $academia = $this->academiaRepo?->obtenerDatosBasicos($idAcademia);

        return [
            'academia' => $academia,
            'representante' => [
                'id' => $representante['id'],
                'nombre' => $representante['nombre'],
                'apellido' => $representante['apellido'],
                'tipo_cedula' => $representante['tipo_cedula'],
                'cedula' => $representante['cedula'],
                'telefono' => $representante['telefono'],
                'correo' => $representante['correo'] ?? null
            ],
            'tasa_vigente' => $tasaVigente,
            'resumen' => [
                'total_deuda_usd' => $totalDeudaUsd,
                'total_deuda_pronto_pago_usd' => $totalDeudaProntoPagoUsd,
                'total_deuda_ves' => $totalDeudaVes,
                'saldo_favor_disponible_usd' => $saldoFavor
            ],
            'jugadores' => $jugadores,
            'obligaciones' => $obligaciones,
            'pagos_recientes' => $pagosRecientes
        ];
    }
}

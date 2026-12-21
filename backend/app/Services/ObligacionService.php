<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\DecimalMath;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\CrearAjusteObligacionDTO;
use App\DTOs\CrearObligacionDTO;
use App\DTOs\GenerarMensualidadesLoteDTO;
use App\Repositories\AjusteObligacionRepository;
use App\Repositories\AuditoriaRepository;
use App\Repositories\ExcepcionCobroRepository;
use App\Repositories\ImputacionPagoRepository;
use App\Repositories\JugadorRepository;
use App\Repositories\JugadorRepresentanteRepository;
use App\Repositories\MovimientoSaldoFavorRepository;
use App\Repositories\ObligacionRepository;
use App\Repositories\PoliticaCobranzaRepository;
use App\Repositories\TasaCambioRepository;

class ObligacionService
{
    private const MESES_ES = [
        1 => 'Enero', 2 => 'Febrero', 3 => 'Marzo', 4 => 'Abril',
        5 => 'Mayo', 6 => 'Junio', 7 => 'Julio', 8 => 'Agosto',
        9 => 'Septiembre', 10 => 'Octubre', 11 => 'Noviembre', 12 => 'Diciembre'
    ];

    public function __construct(
        private ObligacionRepository $obligacionRepo,
        private PoliticaCobranzaRepository $politicaRepo,
        private ExcepcionCobroRepository $excepcionRepo,
        private AjusteObligacionRepository $ajusteRepo,
        private ImputacionPagoRepository $imputacionRepo,
        private MovimientoSaldoFavorRepository $saldoFavorRepo,
        private JugadorRepository $jugadorRepo,
        private JugadorRepresentanteRepository $vinculoRepo,
        private TasaCambioRepository $tasaRepo,
        private AuditoriaRepository $auditoriaRepo,
        private Database $db
    ) {}

    public function listarObligaciones(
        string $idAcademia,
        ?string $idJugador = null,
        ?string $idRepresentante = null,
        ?string $estado = null,
        ?string $concepto = null,
        ?string $periodoInicio = null,
        ?string $termino = null,
        int $limite = 50,
        int $offset = 0
    ): array {
        $limite = max(1, min(100, $limite));
        $offset = max(0, $offset);

        $this->obligacionRepo->sincronizarVencimientos($idAcademia);

        $tasaVigente = $this->tasaRepo->obtenerVigente($idAcademia);
        $obligaciones = $this->obligacionRepo->listarConEstadoPorAcademia(
            $idAcademia,
            $idJugador,
            $idRepresentante,
            $estado,
            $concepto,
            $periodoInicio,
            $termino,
            $limite,
            $offset
        );

        $obligacionesEnriquecidas = array_map(
            fn(array $ob): array => $this->enriquecerConVes($ob, $tasaVigente),
            $obligaciones
        );

        return [
            'tasa_vigente' => $tasaVigente,
            'total' => $this->obligacionRepo->contarPorAcademia(
                $idAcademia,
                $idJugador,
                $idRepresentante,
                $estado,
                $concepto,
                $periodoInicio,
                $termino
            ),
            'limite' => $limite,
            'offset' => $offset,
            'obligaciones' => $obligacionesEnriquecidas
        ];
    }

    public function obtenerObligacionDetalle(string $id, string $idAcademia): array
    {
        $this->obligacionRepo->sincronizarVencimientos($idAcademia);

        $obligacion = $this->obligacionRepo->buscarConEstadoPorIdYAcademia($id, $idAcademia);
        if (!$obligacion) {
            throw new ExcepcionApi(
                'La obligación solicitada no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $tasaVigente = $this->tasaRepo->obtenerVigente($idAcademia);
        $obligacion = $this->enriquecerConVes($obligacion, $tasaVigente);
        $obligacion['imputaciones'] = $this->imputacionRepo->listarPorObligacion($id, $idAcademia);
        $obligacion['ajustes'] = $this->ajusteRepo->listarPorObligacion($id, $idAcademia);
        $obligacion['movimientos_saldo_favor'] = $this->saldoFavorRepo->listarPorObligacion($id, $idAcademia);
        $obligacion['representantes'] = $this->vinculoRepo->listarRepresentantesPorJugador($obligacion['id_jugador'], $idAcademia);

        return $obligacion;
    }

    public function crearObligacion(
        CrearObligacionDTO $dto,
        string $idAcademia,
        string $idUsuario
    ): array {
        $jugador = $this->jugadorRepo->buscarPorIdYAcademia($dto->idJugador, $idAcademia);
        if (!$jugador) {
            throw new ExcepcionApi(
                'El atleta seleccionado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($dto->concepto === 'mensualidad' && $dto->periodoInicio !== null) {
            $duplicada = $this->obligacionRepo->buscarMensualidadPorPeriodo(
                $dto->idJugador,
                $dto->periodoInicio,
                $idAcademia
            );
            if ($duplicada !== null) {
                throw new ExcepcionApi(
                    'Ya existe una obligación de mensualidad para este atleta en el periodo indicado.',
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }
        }

        $datosCreacion = $this->construirDatosObligacionIndividual($dto, $idAcademia);

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $creada = $this->obligacionRepo->crear($datosCreacion);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'CREAR_OBLIGACION',
                'obligacion',
                $creada['id'],
                [
                    'id_jugador' => $creada['id_jugador'],
                    'concepto' => $creada['concepto'],
                    'periodo_inicio' => $creada['periodo_inicio'],
                    'monto_ordinario_usd' => $creada['monto_ordinario_usd'],
                    'estado' => $creada['estado']
                ]
            );

            $pdo->commit();

            return $this->obligacionRepo->buscarConEstadoPorIdYAcademia($creada['id'], $idAcademia) ?? $creada;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function generarMensualidadesLote(
        GenerarMensualidadesLoteDTO $dto,
        string $idAcademia,
        string $idUsuario
    ): array {
        $politica = $dto->idPoliticaCobranza !== null
            ? $this->politicaRepo->buscarPorIdYAcademia($dto->idPoliticaCobranza, $idAcademia)
            : $this->politicaRepo->obtenerVigente($idAcademia, $dto->periodoInicio);

        if (!$politica) {
            throw new ExcepcionApi(
                'No existe una política de cobranza vigente para generar las mensualidades del periodo.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $jugadoresActivos = $this->jugadorRepo->listarPorAcademia(
            $idAcademia,
            genero: null,
            estado: 'activo',
            termino: null,
            limite: 5000,
            offset: 0
        );

        $descripcionBase = $dto->descripcion
            ?? ('Mensualidad ' . (self::MESES_ES[$dto->mes] ?? $dto->mes) . ' ' . $dto->anio);

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        $generadas = [];
        $omitidas = 0;
        $exoneradas = 0;

        try {
            foreach ($jugadoresActivos as $jugador) {
                $existente = $this->obligacionRepo->buscarMensualidadPorPeriodo(
                    $jugador['id'],
                    $dto->periodoInicio,
                    $idAcademia
                );

                if ($existente !== null) {
                    $omitidas++;
                    continue;
                }

                $excepcion = $this->excepcionRepo->obtenerVigentePorJugador(
                    $jugador['id'],
                    $idAcademia,
                    $dto->periodoInicio
                );

                $datos = $this->calcularMensualidadDesdePoliticaYExcepcion(
                    $idAcademia,
                    $jugador['id'],
                    $dto->anio,
                    $dto->mes,
                    $dto->periodoInicio,
                    $dto->periodoFin,
                    $descripcionBase,
                    $politica,
                    $excepcion
                );

                $creada = $this->obligacionRepo->crear($datos);
                if ($creada['estado'] === 'exonerada') {
                    $exoneradas++;
                }

                $creada['jugador_nombre'] = $jugador['nombre'];
                $creada['jugador_apellido'] = $jugador['apellido'];
                $generadas[] = $creada;
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'GENERAR_MENSUALIDADES_LOTE',
                'obligacion',
                $politica['id'],
                [
                    'periodo_inicio' => $dto->periodoInicio,
                    'periodo_fin' => $dto->periodoFin,
                    'total_activos' => count($jugadoresActivos),
                    'total_generadas' => count($generadas),
                    'total_omitidas_existentes' => $omitidas,
                    'total_exoneradas' => $exoneradas
                ]
            );

            $pdo->commit();

            return [
                'periodo_inicio' => $dto->periodoInicio,
                'periodo_fin' => $dto->periodoFin,
                'politica_aplicada' => [
                    'id' => $politica['id'],
                    'nombre' => $politica['nombre'],
                    'monto_ordinario_usd' => $politica['monto_ordinario_usd'],
                    'aplica_pronto_pago' => $politica['aplica_pronto_pago']
                ],
                'total_activos' => count($jugadoresActivos),
                'total_generadas' => count($generadas),
                'total_omitidas_existentes' => $omitidas,
                'total_exoneradas' => $exoneradas,
                'obligaciones' => $generadas
            ];
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function aplicarAjusteManual(
        string $idObligacion,
        CrearAjusteObligacionDTO $dto,
        string $idAcademia,
        string $idUsuario
    ): array {
        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $filaBloqueada = $this->obligacionRepo->bloquearFila($idObligacion, $idAcademia);
            if (!$filaBloqueada) {
                throw new ExcepcionApi(
                    'La obligación solicitada no existe en esta academia.',
                    ErrorCodes::RECURSO_NO_ENCONTRADO,
                    404
                );
            }

            if (in_array($filaBloqueada['estado'], ['pagada', 'exonerada'], true)) {
                throw new ExcepcionApi(
                    'No se pueden aplicar ajustes a una obligación ya pagada o exonerada.',
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }

            $estadoActual = $this->obligacionRepo->buscarConEstadoPorIdYAcademia($idObligacion, $idAcademia);
            $saldoPendiente = (string)($estadoActual['saldo_pendiente_usd'] ?? '0.00');

            if (DecimalMath::esMayor($dto->montoUsd, $saldoPendiente)) {
                throw new ExcepcionApi(
                    "El monto del ajuste (\${$dto->montoUsd}) supera el saldo pendiente de la obligación (\${$saldoPendiente}).",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }

            $ajuste = $this->ajusteRepo->crear([
                'id_academia' => $idAcademia,
                'id_obligacion' => $idObligacion,
                'tipo_ajuste' => $dto->tipoAjuste,
                'monto_usd' => $dto->montoUsd,
                'motivo' => $dto->motivo,
                'id_usuario_aprobador' => $idUsuario,
                'id_ajuste_revertido' => null
            ]);

            $obligacionActualizada = $this->recalcularEstadoObligacionEnTransaccion(
                $idObligacion,
                $idAcademia,
                $idUsuario,
                $dto->tipoAjuste === 'ajuste_exoneracion'
            );

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'APLICAR_AJUSTE_OBLIGACION',
                'ajuste_obligacion',
                $ajuste['id'],
                [
                    'id_obligacion' => $idObligacion,
                    'tipo_ajuste' => $dto->tipoAjuste,
                    'monto_usd' => $dto->montoUsd,
                    'motivo' => $dto->motivo,
                    'estado_resultante' => $obligacionActualizada['estado']
                ]
            );

            $pdo->commit();

            return [
                'ajuste' => $ajuste,
                'obligacion' => $obligacionActualizada
            ];
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    /**
     * Máquina de estados contable (RF-FIN-04, RF-FIN-07, RF-FIN-09).
     * Debe ejecutarse dentro de una transacción PDO con la fila bloqueada.
     */
    public function recalcularEstadoObligacionEnTransaccion(
        string $idObligacion,
        string $idAcademia,
        string $idUsuario,
        bool $esExoneracion = false
    ): array {
        $obligacion = $this->obligacionRepo->buscarConEstadoPorIdYAcademia($idObligacion, $idAcademia);
        if (!$obligacion) {
            throw new ExcepcionApi(
                'La obligación no existe al recalcular estado.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($obligacion['estado'] === 'exonerada' && DecimalMath::esIgual((string)$obligacion['monto_ordinario_usd'], '0.00')) {
            return $obligacion;
        }

        $estadoPronto = (string)$obligacion['estado_pronto_pago'];
        $montoOrdinario = DecimalMath::redondear((string)$obligacion['monto_ordinario_usd'], 2);
        $montoPronto = $obligacion['monto_pronto_pago_usd'] !== null
            ? DecimalMath::redondear((string)$obligacion['monto_pronto_pago_usd'], 2)
            : null;
        $fechaLimitePronto = $obligacion['fecha_limite_pronto_pago'];

        // 1. Evaluar pronto-pago (otorgamiento o revocación tras reversión)
        if ($montoPronto !== null && $fechaLimitePronto !== null && $estadoPronto !== 'no_aplica') {
            $pagadoEnPlazo = $this->imputacionRepo->sumarAplicadasHastaFecha($idObligacion, $idAcademia, $fechaLimitePronto);
            $saldoFavorEnPlazo = $this->saldoFavorRepo->sumarConsumosNetosPorObligacion($idObligacion, $idAcademia, null, $fechaLimitePronto);
            $cubiertoEnPlazo = DecimalMath::sumar($pagadoEnPlazo, $saldoFavorEnPlazo);

            $ahoraTs = time();
            $limiteTs = strtotime($fechaLimitePronto);
            $dentroDePlazo = $limiteTs !== false && $ahoraTs <= $limiteTs;

            if ($estadoPronto === 'disponible') {
                if (DecimalMath::esMayorOIgual($cubiertoEnPlazo, $montoPronto)) {
                    $diferenciaPronto = DecimalMath::restar($montoOrdinario, $montoPronto);
                    $saldoActual = DecimalMath::redondear((string)$obligacion['saldo_pendiente_usd'], 2);
                    $montoDescuento = DecimalMath::esMenor($saldoActual, $diferenciaPronto)
                        ? $saldoActual
                        : $diferenciaPronto;

                    if (DecimalMath::esMayor($montoDescuento, '0.00')) {
                        $this->ajusteRepo->crear([
                            'id_academia' => $idAcademia,
                            'id_obligacion' => $idObligacion,
                            'tipo_ajuste' => 'descuento_pronto_pago',
                            'monto_usd' => $montoDescuento,
                            'motivo' => 'Descuento automático por pronto-pago alcanzado dentro de la fecha límite.',
                            'id_usuario_aprobador' => $idUsuario,
                            'id_ajuste_revertido' => null
                        ]);
                    }

                    $estadoPronto = 'conseguido';
                    $obligacion = $this->obligacionRepo->buscarConEstadoPorIdYAcademia($idObligacion, $idAcademia) ?? $obligacion;
                } elseif (!$dentroDePlazo) {
                    $estadoPronto = 'vencido';
                }
            } elseif ($estadoPronto === 'conseguido') {
                if (DecimalMath::esMenor($cubiertoEnPlazo, $montoPronto)) {
                    $descuentoActivo = $this->ajusteRepo->buscarDescuentoProntoPagoActivo($idObligacion, $idAcademia);
                    if ($descuentoActivo !== null) {
                        $this->ajusteRepo->crear([
                            'id_academia' => $idAcademia,
                            'id_obligacion' => $idObligacion,
                            'tipo_ajuste' => 'reversion',
                            'monto_usd' => DecimalMath::redondear((string)$descuentoActivo['monto_usd'], 2),
                            'motivo' => 'Revocación automática de descuento por pronto-pago tras reversión de cobro o saldo a favor.',
                            'id_usuario_aprobador' => $idUsuario,
                            'id_ajuste_revertido' => $descuentoActivo['id']
                        ]);
                    }

                    $estadoPronto = $dentroDePlazo ? 'disponible' : 'vencido';
                    $obligacion = $this->obligacionRepo->buscarConEstadoPorIdYAcademia($idObligacion, $idAcademia) ?? $obligacion;
                }
            }
        }

        // 2. Determinar estado final desde la vista contable negocio.v_estado_obligacion
        $saldoPendiente = DecimalMath::redondear((string)$obligacion['saldo_pendiente_usd'], 2);
        $totalPagado = DecimalMath::redondear((string)$obligacion['total_pagado_usd'], 2);
        $totalSaldoFavor = DecimalMath::redondear((string)$obligacion['total_saldo_favor_usd'], 2);
        $totalAjustes = DecimalMath::redondear((string)$obligacion['total_ajustes_usd'], 2);
        $totalCubierto = DecimalMath::sumar(DecimalMath::sumar($totalPagado, $totalSaldoFavor), $totalAjustes);

        $hoy = date('Y-m-d');
        $fechaVenc = (string)$obligacion['fecha_vencimiento'];

        if (DecimalMath::esMenorOIgual($saldoPendiente, '0.00')) {
            $nuevoEstado = ($esExoneracion && DecimalMath::esIgual($totalPagado, '0.00') && DecimalMath::esIgual($totalSaldoFavor, '0.00'))
                ? 'exonerada'
                : 'pagada';
        } elseif (DecimalMath::esMayor($totalCubierto, '0.00')) {
            $nuevoEstado = 'parcial';
        } else {
            $nuevoEstado = $hoy > $fechaVenc ? 'vencida' : 'pendiente';
        }

        $this->obligacionRepo->actualizarEstados($idObligacion, $idAcademia, $nuevoEstado, $estadoPronto);

        return $this->obligacionRepo->buscarConEstadoPorIdYAcademia($idObligacion, $idAcademia) ?? array_merge($obligacion, [
            'estado' => $nuevoEstado,
            'estado_pronto_pago' => $estadoPronto
        ]);
    }

    private function construirDatosObligacionIndividual(CrearObligacionDTO $dto, string $idAcademia): array
    {
        if ($dto->concepto === 'mensualidad' && $dto->montoOrdinarioUsd === null) {
            $politica = $dto->idPoliticaCobranza !== null
                ? $this->politicaRepo->buscarPorIdYAcademia($dto->idPoliticaCobranza, $idAcademia)
                : $this->politicaRepo->obtenerVigente($idAcademia, $dto->periodoInicio);

            if (!$politica) {
                throw new ExcepcionApi(
                    'No existe una política de cobranza vigente y no se indicó monto manual.',
                    ErrorCodes::RECURSO_NO_ENCONTRADO,
                    404
                );
            }

            $excepcion = $this->excepcionRepo->obtenerVigentePorJugador(
                $dto->idJugador,
                $idAcademia,
                $dto->periodoInicio
            );

            $anio = (int)substr((string)$dto->periodoInicio, 0, 4);
            $mes = (int)substr((string)$dto->periodoInicio, 5, 2);
            $descripcion = $dto->descripcion ?? ('Mensualidad ' . (self::MESES_ES[$mes] ?? $mes) . ' ' . $anio);

            return $this->calcularMensualidadDesdePoliticaYExcepcion(
                $idAcademia,
                $dto->idJugador,
                $anio,
                $mes,
                (string)$dto->periodoInicio,
                (string)$dto->periodoFin,
                $descripcion,
                $politica,
                $excepcion
            );
        }

        $fechaVencimiento = $dto->fechaVencimiento;
        if ($fechaVencimiento === null && $dto->periodoFin !== null) {
            $fechaVencimiento = $dto->periodoFin;
        }

        $montoOrdinario = $dto->montoOrdinarioUsd ?? '0.00';
        $tienePronto = $dto->montoProntoPagoUsd !== null && $dto->fechaLimiteProntoPago !== null;
        $estado = DecimalMath::esIgual($montoOrdinario, '0.00')
            ? 'exonerada'
            : (date('Y-m-d') > (string)$fechaVencimiento ? 'vencida' : 'pendiente');

        $estadoPronto = 'no_aplica';
        if ($tienePronto && $estado !== 'exonerada') {
            $limiteTs = strtotime((string)$dto->fechaLimiteProntoPago);
            $estadoPronto = ($limiteTs !== false && time() <= $limiteTs) ? 'disponible' : 'vencido';
        }

        return [
            'id_academia' => $idAcademia,
            'id_jugador' => $dto->idJugador,
            'concepto' => $dto->concepto,
            'descripcion' => $dto->descripcion,
            'periodo_inicio' => $dto->periodoInicio,
            'periodo_fin' => $dto->periodoFin,
            'fecha_vencimiento' => $fechaVencimiento,
            'id_politica_cobranza' => $dto->idPoliticaCobranza,
            'id_excepcion_cobro' => null,
            'monto_ordinario_usd' => $montoOrdinario,
            'monto_pronto_pago_usd' => $tienePronto ? $dto->montoProntoPagoUsd : null,
            'fecha_limite_pronto_pago' => $tienePronto ? $dto->fechaLimiteProntoPago : null,
            'estado_pronto_pago' => $estadoPronto,
            'estado' => $estado
        ];
    }

    private function calcularMensualidadDesdePoliticaYExcepcion(
        string $idAcademia,
        string $idJugador,
        int $anio,
        int $mes,
        string $periodoInicio,
        string $periodoFin,
        string $descripcion,
        array $politica,
        ?array $excepcion
    ): array {
        $ultimoDiaMes = (int)date('t', strtotime($periodoInicio));
        $diaVenc = min((int)$politica['dia_vencimiento_ordinario'], $ultimoDiaMes);
        $fechaVencimiento = sprintf('%04d-%02d-%02d', $anio, $mes, $diaVenc);

        $fechaLimitePronto = null;
        if (!empty($politica['aplica_pronto_pago']) && $politica['dia_limite_pronto_pago'] !== null) {
            $diaLimite = min((int)$politica['dia_limite_pronto_pago'], $ultimoDiaMes);
            $fechaLimitePronto = sprintf('%04d-%02d-%02dT23:59:59-04:00', $anio, $mes, $diaLimite);
        }

        if ($excepcion !== null && $excepcion['tipo_excepcion'] === 'exoneracion') {
            return [
                'id_academia' => $idAcademia,
                'id_jugador' => $idJugador,
                'concepto' => 'mensualidad',
                'descripcion' => $descripcion . ' (Exonerado)',
                'periodo_inicio' => $periodoInicio,
                'periodo_fin' => $periodoFin,
                'fecha_vencimiento' => $fechaVencimiento,
                'id_politica_cobranza' => $politica['id'],
                'id_excepcion_cobro' => $excepcion['id'],
                'monto_ordinario_usd' => '0.00',
                'monto_pronto_pago_usd' => null,
                'fecha_limite_pronto_pago' => null,
                'estado_pronto_pago' => 'no_aplica',
                'estado' => 'exonerada'
            ];
        }

        if ($excepcion !== null && $excepcion['tipo_excepcion'] === 'tarifa_reducida') {
            $montoOrdinario = DecimalMath::redondear((string)$excepcion['monto_mensual_usd'], 2);
            $aplicaPronto = !empty($excepcion['permite_pronto_pago'])
                && $excepcion['monto_pronto_pago_usd'] !== null
                && $fechaLimitePronto !== null;
            $montoPronto = $aplicaPronto
                ? DecimalMath::redondear((string)$excepcion['monto_pronto_pago_usd'], 2)
                : null;
            $idExcepcion = $excepcion['id'];
        } else {
            $montoOrdinario = DecimalMath::redondear((string)$politica['monto_ordinario_usd'], 2);
            $aplicaPronto = !empty($politica['aplica_pronto_pago'])
                && $politica['monto_pronto_pago_usd'] !== null
                && $fechaLimitePronto !== null;
            $montoPronto = $aplicaPronto
                ? DecimalMath::redondear((string)$politica['monto_pronto_pago_usd'], 2)
                : null;
            $idExcepcion = null;
        }

        $estadoPronto = 'no_aplica';
        if ($aplicaPronto && $fechaLimitePronto !== null) {
            $limiteTs = strtotime($fechaLimitePronto);
            $estadoPronto = ($limiteTs !== false && time() <= $limiteTs) ? 'disponible' : 'vencido';
        }

        $estado = date('Y-m-d') > $fechaVencimiento ? 'vencida' : 'pendiente';

        return [
            'id_academia' => $idAcademia,
            'id_jugador' => $idJugador,
            'concepto' => 'mensualidad',
            'descripcion' => $descripcion,
            'periodo_inicio' => $periodoInicio,
            'periodo_fin' => $periodoFin,
            'fecha_vencimiento' => $fechaVencimiento,
            'id_politica_cobranza' => $politica['id'],
            'id_excepcion_cobro' => $idExcepcion,
            'monto_ordinario_usd' => $montoOrdinario,
            'monto_pronto_pago_usd' => $montoPronto,
            'fecha_limite_pronto_pago' => $aplicaPronto ? $fechaLimitePronto : null,
            'estado_pronto_pago' => $estadoPronto,
            'estado' => $estado
        ];
    }

    private function enriquecerConVes(array $obligacion, ?array $tasaVigente): array
    {
        if ($tasaVigente !== null && isset($tasaVigente['valor_tasa'])) {
            $tasa = (string)$tasaVigente['valor_tasa'];
            $saldoUsd = (string)($obligacion['saldo_pendiente_usd'] ?? '0.00');
            $obligacion['saldo_pendiente_ves'] = DecimalMath::redondear(
                DecimalMath::multiplicar($saldoUsd, $tasa, 4),
                2
            );
        } else {
            $obligacion['saldo_pendiente_ves'] = null;
        }

        return $obligacion;
    }
}

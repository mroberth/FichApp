<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\AnularGastoDTO;
use App\DTOs\AplicarSaldoFavorDTO;
use App\DTOs\CrearGastoDTO;
use App\DTOs\GenerarMensualidadesLoteDTO;
use App\DTOs\RegistrarPagoDTO;
use App\DTOs\RevertirPagoDTO;
use App\Repositories\AjusteObligacionRepository;
use App\Repositories\AuditoriaRepository;
use App\Repositories\ExcepcionCobroRepository;
use App\Repositories\GastoRepository;
use App\Repositories\ImputacionPagoRepository;
use App\Repositories\JugadorRepository;
use App\Repositories\JugadorRepresentanteRepository;
use App\Repositories\MovimientoSaldoFavorRepository;
use App\Repositories\ObligacionRepository;
use App\Repositories\PagoRepository;
use App\Repositories\PoliticaCobranzaRepository;
use App\Repositories\RepresentanteRepository;
use App\Repositories\TasaCambioRepository;
use App\Services\CobranzaService;
use App\Services\GastoYResumenService;
use App\Services\ObligacionService;
use PDO;
use PHPUnit\Framework\TestCase;

final class FinanzasCobranzaServiceTest extends TestCase
{
    private const TENANT_ID = '11111111-1111-1111-1111-111111111111';
    private const ADMIN_ID = '22222222-2222-2222-2222-222222222222';
    private const REP_ID = '33333333-3333-3333-3333-333333333331';
    private const JUGADOR_1_ID = '55555555-5555-5555-5555-555555555551';
    private const JUGADOR_2_ID = '55555555-5555-5555-5555-555555555552';
    private const JUGADOR_3_ID = '55555555-5555-5555-5555-555555555553';
    private const POLITICA_ID = '66666666-6666-6666-6666-666666666661';
    private const TASA_ID = '66666666-6666-6666-6666-666666666662';
    private const OBL_1_ID = '77777777-7777-7777-7777-777777777771';
    private const PAGO_1_ID = '88888888-8888-8888-8888-888888888881';
    private const AJUSTE_PP_ID = '99999999-9999-9999-9999-999999999991';
    private const GASTO_1_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1';

    private ObligacionRepository $obligacionRepo;
    private PoliticaCobranzaRepository $politicaRepo;
    private ExcepcionCobroRepository $excepcionRepo;
    private AjusteObligacionRepository $ajusteRepo;
    private ImputacionPagoRepository $imputacionRepo;
    private MovimientoSaldoFavorRepository $saldoFavorRepo;
    private JugadorRepository $jugadorRepo;
    private JugadorRepresentanteRepository $vinculoRepo;
    private TasaCambioRepository $tasaRepo;
    private PagoRepository $pagoRepo;
    private RepresentanteRepository $representanteRepo;
    private GastoRepository $gastoRepo;
    private AuditoriaRepository $auditoriaRepo;
    private Database $db;
    private PDO $pdo;

    private ObligacionService $obligacionService;
    private CobranzaService $cobranzaService;
    private GastoYResumenService $gastoService;

    protected function setUp(): void
    {
        $this->obligacionRepo = $this->createMock(ObligacionRepository::class);
        $this->politicaRepo = $this->createMock(PoliticaCobranzaRepository::class);
        $this->excepcionRepo = $this->createMock(ExcepcionCobroRepository::class);
        $this->ajusteRepo = $this->createMock(AjusteObligacionRepository::class);
        $this->imputacionRepo = $this->createMock(ImputacionPagoRepository::class);
        $this->saldoFavorRepo = $this->createMock(MovimientoSaldoFavorRepository::class);
        $this->jugadorRepo = $this->createMock(JugadorRepository::class);
        $this->vinculoRepo = $this->createMock(JugadorRepresentanteRepository::class);
        $this->tasaRepo = $this->createMock(TasaCambioRepository::class);
        $this->pagoRepo = $this->createMock(PagoRepository::class);
        $this->representanteRepo = $this->createMock(RepresentanteRepository::class);
        $this->gastoRepo = $this->createMock(GastoRepository::class);
        $this->auditoriaRepo = $this->createMock(AuditoriaRepository::class);
        $this->db = $this->createMock(Database::class);
        $this->pdo = $this->createMock(PDO::class);

        $this->db->method('obtenerPdo')->willReturn($this->pdo);

        $this->obligacionService = new ObligacionService(
            $this->obligacionRepo,
            $this->politicaRepo,
            $this->excepcionRepo,
            $this->ajusteRepo,
            $this->imputacionRepo,
            $this->saldoFavorRepo,
            $this->jugadorRepo,
            $this->vinculoRepo,
            $this->tasaRepo,
            $this->auditoriaRepo,
            $this->db
        );

        $this->cobranzaService = new CobranzaService(
            $this->pagoRepo,
            $this->imputacionRepo,
            $this->obligacionRepo,
            $this->saldoFavorRepo,
            $this->tasaRepo,
            $this->representanteRepo,
            $this->vinculoRepo,
            $this->obligacionService,
            $this->auditoriaRepo,
            $this->db
        );

        $this->gastoService = new GastoYResumenService(
            $this->gastoRepo,
            $this->pagoRepo,
            $this->obligacionRepo,
            $this->saldoFavorRepo,
            $this->tasaRepo,
            $this->politicaRepo,
            $this->auditoriaRepo,
            $this->db
        );
    }

    public function testGenerarMensualidadesLoteEsIdempotenteYAplicaExoneracion(): void
    {
        $dto = GenerarMensualidadesLoteDTO::desdePeticion(['anio' => 2027, 'mes' => 1]);

        $this->politicaRepo->method('obtenerVigente')->willReturn([
            'id' => self::POLITICA_ID,
            'nombre' => 'Mensualidad Estándar',
            'monto_ordinario_usd' => '30.00',
            'aplica_pronto_pago' => true,
            'monto_pronto_pago_usd' => '25.00',
            'dia_limite_pronto_pago' => 5,
            'dia_vencimiento_ordinario' => 28
        ]);

        $this->jugadorRepo->method('listarPorAcademia')->willReturn([
            ['id' => self::JUGADOR_1_ID, 'nombre' => 'Luis', 'apellido' => 'Pérez'],
            ['id' => self::JUGADOR_2_ID, 'nombre' => 'Ana', 'apellido' => 'Gómez'],
            ['id' => self::JUGADOR_3_ID, 'nombre' => 'Carlos', 'apellido' => 'Díaz']
        ]);

        $this->obligacionRepo->method('buscarMensualidadPorPeriodo')
            ->willReturnOnConsecutiveCalls(
                ['id' => 'existente'], // Jugador 1 ya tenía mensualidad
                null,
                null
            );

        $this->excepcionRepo->method('obtenerVigentePorJugador')
            ->willReturnOnConsecutiveCalls(
                ['id' => 'exc-1', 'tipo_excepcion' => 'exoneracion'], // Jugador 2 exonerado
                null // Jugador 3 tarifa estándar
            );

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->obligacionRepo->expects($this->exactly(2))
            ->method('crear')
            ->willReturnCallback(fn(array $datos): array => array_merge(['id' => 'ob-' . $datos['id_jugador']], $datos));

        $this->auditoriaRepo->expects($this->once())->method('registrar');

        $res = $this->obligacionService->generarMensualidadesLote($dto, self::TENANT_ID, self::ADMIN_ID);

        $this->assertSame(3, $res['total_activos']);
        $this->assertSame(2, $res['total_generadas']);
        $this->assertSame(1, $res['total_omitidas_existentes']);
        $this->assertSame(1, $res['total_exoneradas']);
        $this->assertSame('exonerada', $res['obligaciones'][0]['estado']);
        $this->assertSame('0.00', $res['obligaciones'][0]['monto_ordinario_usd']);
        $this->assertSame('30.00', $res['obligaciones'][1]['monto_ordinario_usd']);
        $this->assertSame('25.00', $res['obligaciones'][1]['monto_pronto_pago_usd']);
    }

    public function testRegistrarPagoVesCongelaTasaBcvYAcreditaExcedenteAlLedger(): void
    {
        // Pago de 1500.00 VES a tasa 50.00000000 => $30.00 USD
        // Imputa $25.00 a obligación (con pronto pago $25.00) y $5.00 van a saldo a favor
        $dto = RegistrarPagoDTO::desdePeticion([
            'id_representante' => self::REP_ID,
            'monto_recibido' => '1500.00',
            'moneda_recibida' => 'VES',
            'metodo_pago' => 'pago_movil',
            'referencia' => 'PM-987654',
            'fecha_recepcion' => '2027-01-03T10:00:00-04:00',
            'clave_idempotencia' => 'pago-ves-001',
            'imputaciones' => [
                ['id_obligacion' => self::OBL_1_ID, 'monto_imputado_usd' => '25.00']
            ]
        ]);

        $this->pagoRepo->method('buscarPorClaveIdempotencia')->willReturn(null);
        $this->representanteRepo->method('buscarPorIdYAcademia')->willReturn([
            'id' => self::REP_ID, 'nombre' => 'Juan', 'apellido' => 'Pérez'
        ]);
        $this->tasaRepo->method('obtenerVigente')->willReturn([
            'id' => self::TASA_ID, 'valor_tasa' => '50.00000000'
        ]);
        $this->vinculoRepo->method('listarJugadoresPorRepresentante')->willReturn([
            ['id_jugador' => self::JUGADOR_1_ID]
        ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->pagoRepo->expects($this->once())
            ->method('crear')
            ->with($this->callback(fn(array $datos): bool =>
                $datos['equivalente_usd'] === '30.00'
                && $datos['id_tasa_cambio'] === self::TASA_ID
                && $datos['valor_tasa_aplicada'] === '50.00000000'
            ))
            ->willReturn([
                'id' => self::PAGO_1_ID,
                'monto_recibido' => '1500.00',
                'moneda_recibida' => 'VES',
                'equivalente_usd' => '30.00',
                'valor_tasa_aplicada' => '50.00000000',
                'estado' => 'confirmado'
            ]);

        $this->obligacionRepo->method('bloquearFila')->willReturn([
            'id' => self::OBL_1_ID,
            'id_jugador' => self::JUGADOR_1_ID,
            'estado' => 'pendiente',
            'estado_pronto_pago' => 'disponible'
        ]);

        // 1ra lectura: antes de imputar ($30 pendiente)
        // 2da lectura: dentro de recalcular ($25 pagado, $5 pendiente)
        // 3ra lectura: tras insertar descuento pronto-pago ($25 pagado, $5 ajuste, $0 pendiente)
        // 4ta lectura: lectura final tras actualizar estado
        $limiteFuturo = date('Y-m-d', strtotime('+10 days')) . 'T23:59:59-04:00';
        $vencFuturo = date('Y-m-d', strtotime('+25 days'));

        $this->obligacionRepo->method('buscarConEstadoPorIdYAcademia')
            ->willReturnOnConsecutiveCalls(
                [
                    'id' => self::OBL_1_ID, 'id_jugador' => self::JUGADOR_1_ID, 'estado' => 'pendiente',
                    'estado_pronto_pago' => 'disponible', 'monto_ordinario_usd' => '30.00',
                    'monto_pronto_pago_usd' => '25.00', 'fecha_limite_pronto_pago' => $limiteFuturo,
                    'fecha_vencimiento' => $vencFuturo, 'total_pagado_usd' => '0.00',
                    'total_saldo_favor_usd' => '0.00', 'total_ajustes_usd' => '0.00', 'saldo_pendiente_usd' => '30.00'
                ],
                [
                    'id' => self::OBL_1_ID, 'id_jugador' => self::JUGADOR_1_ID, 'estado' => 'pendiente',
                    'estado_pronto_pago' => 'disponible', 'monto_ordinario_usd' => '30.00',
                    'monto_pronto_pago_usd' => '25.00', 'fecha_limite_pronto_pago' => $limiteFuturo,
                    'fecha_vencimiento' => $vencFuturo, 'total_pagado_usd' => '25.00',
                    'total_saldo_favor_usd' => '0.00', 'total_ajustes_usd' => '0.00', 'saldo_pendiente_usd' => '5.00'
                ],
                [
                    'id' => self::OBL_1_ID, 'id_jugador' => self::JUGADOR_1_ID, 'estado' => 'pendiente',
                    'estado_pronto_pago' => 'disponible', 'monto_ordinario_usd' => '30.00',
                    'monto_pronto_pago_usd' => '25.00', 'fecha_limite_pronto_pago' => $limiteFuturo,
                    'fecha_vencimiento' => $vencFuturo, 'total_pagado_usd' => '25.00',
                    'total_saldo_favor_usd' => '0.00', 'total_ajustes_usd' => '5.00', 'saldo_pendiente_usd' => '0.00'
                ],
                [
                    'id' => self::OBL_1_ID, 'id_jugador' => self::JUGADOR_1_ID, 'estado' => 'pagada',
                    'estado_pronto_pago' => 'conseguido', 'monto_ordinario_usd' => '30.00',
                    'monto_pronto_pago_usd' => '25.00', 'fecha_limite_pronto_pago' => $limiteFuturo,
                    'fecha_vencimiento' => $vencFuturo, 'total_pagado_usd' => '25.00',
                    'total_saldo_favor_usd' => '0.00', 'total_ajustes_usd' => '5.00', 'saldo_pendiente_usd' => '0.00'
                ]
            );

        $this->imputacionRepo->expects($this->once())->method('crear')->willReturn([
            'id' => 'imp-1', 'id_obligacion' => self::OBL_1_ID, 'monto_imputado_usd' => '25.00'
        ]);
        $this->imputacionRepo->method('sumarAplicadasHastaFecha')->willReturn('25.00');
        $this->saldoFavorRepo->method('sumarConsumosNetosPorObligacion')->willReturn('0.00');

        // Debe otorgar automáticamente el descuento pronto-pago de $5.00
        $this->ajusteRepo->expects($this->once())
            ->method('crear')
            ->with($this->callback(fn(array $datos): bool =>
                $datos['tipo_ajuste'] === 'descuento_pronto_pago' && $datos['monto_usd'] === '5.00'
            ))
            ->willReturn(['id' => self::AJUSTE_PP_ID, 'monto_usd' => '5.00']);

        $this->obligacionRepo->expects($this->once())
            ->method('actualizarEstados')
            ->with(self::OBL_1_ID, self::TENANT_ID, 'pagada', 'conseguido');

        // Debe acreditar el excedente de $5.00 en el libro mayor
        $this->saldoFavorRepo->expects($this->once())
            ->method('crear')
            ->with($this->callback(fn(array $datos): bool =>
                $datos['tipo_movimiento'] === 'ingreso_excedente' && $datos['monto_usd'] === '5.00'
            ))
            ->willReturn(['id' => 'sf-1', 'tipo_movimiento' => 'ingreso_excedente', 'monto_usd' => '5.00']);

        $this->saldoFavorRepo->method('calcularSaldoDisponible')->willReturn('5.00');
        $this->auditoriaRepo->expects($this->once())->method('registrar');

        $res = $this->cobranzaService->registrarPago($dto, self::TENANT_ID, self::ADMIN_ID);

        $this->assertSame('30.00', $res['equivalente_usd']);
        $this->assertSame('5.00', $res['excedente_saldo_favor']['monto_usd']);
        $this->assertSame('5.00', $res['saldo_favor_disponible_usd']);
        $this->assertSame('pagada', $res['obligaciones_actualizadas'][0]['estado']);
        $this->assertSame('conseguido', $res['obligaciones_actualizadas'][0]['estado_pronto_pago']);
    }

    public function testAplicarSaldoFavorSumaParaAlcanzarProntoPagoFraccionado(): void
    {
        // Ya pagó $15 de caja antes del día 5; ahora aplica $10 de saldo a favor => $25 => gana pronto-pago ($5)
        $dto = AplicarSaldoFavorDTO::desdePeticion([
            'id_representante' => self::REP_ID,
            'id_obligacion' => self::OBL_1_ID,
            'monto_usd' => '10.00'
        ]);

        $this->representanteRepo->method('buscarPorIdYAcademia')->willReturn(['id' => self::REP_ID]);
        $this->vinculoRepo->method('listarJugadoresPorRepresentante')->willReturn([
            ['id_jugador' => self::JUGADOR_1_ID]
        ]);
        $this->obligacionRepo->method('bloquearFila')->willReturn([
            'id' => self::OBL_1_ID, 'id_jugador' => self::JUGADOR_1_ID, 'estado' => 'parcial'
        ]);

        $this->saldoFavorRepo->method('calcularSaldoDisponible')
            ->willReturnOnConsecutiveCalls('10.00', '0.00');

        $limiteFuturo = date('Y-m-d', strtotime('+10 days')) . 'T23:59:59-04:00';
        $vencFuturo = date('Y-m-d', strtotime('+25 days'));

        $this->obligacionRepo->method('buscarConEstadoPorIdYAcademia')
            ->willReturnOnConsecutiveCalls(
                [
                    'id' => self::OBL_1_ID, 'estado' => 'parcial', 'estado_pronto_pago' => 'disponible',
                    'monto_ordinario_usd' => '30.00', 'monto_pronto_pago_usd' => '25.00',
                    'fecha_limite_pronto_pago' => $limiteFuturo, 'fecha_vencimiento' => $vencFuturo,
                    'total_pagado_usd' => '15.00', 'total_saldo_favor_usd' => '0.00',
                    'total_ajustes_usd' => '0.00', 'saldo_pendiente_usd' => '15.00'
                ],
                [
                    'id' => self::OBL_1_ID, 'estado' => 'parcial', 'estado_pronto_pago' => 'disponible',
                    'monto_ordinario_usd' => '30.00', 'monto_pronto_pago_usd' => '25.00',
                    'fecha_limite_pronto_pago' => $limiteFuturo, 'fecha_vencimiento' => $vencFuturo,
                    'total_pagado_usd' => '15.00', 'total_saldo_favor_usd' => '10.00',
                    'total_ajustes_usd' => '0.00', 'saldo_pendiente_usd' => '5.00'
                ],
                [
                    'id' => self::OBL_1_ID, 'estado' => 'parcial', 'estado_pronto_pago' => 'disponible',
                    'monto_ordinario_usd' => '30.00', 'monto_pronto_pago_usd' => '25.00',
                    'fecha_limite_pronto_pago' => $limiteFuturo, 'fecha_vencimiento' => $vencFuturo,
                    'total_pagado_usd' => '15.00', 'total_saldo_favor_usd' => '10.00',
                    'total_ajustes_usd' => '5.00', 'saldo_pendiente_usd' => '0.00'
                ],
                [
                    'id' => self::OBL_1_ID, 'estado' => 'pagada', 'estado_pronto_pago' => 'conseguido',
                    'monto_ordinario_usd' => '30.00', 'monto_pronto_pago_usd' => '25.00',
                    'fecha_limite_pronto_pago' => $limiteFuturo, 'fecha_vencimiento' => $vencFuturo,
                    'total_pagado_usd' => '15.00', 'total_saldo_favor_usd' => '10.00',
                    'total_ajustes_usd' => '5.00', 'saldo_pendiente_usd' => '0.00'
                ]
            );

        $this->imputacionRepo->method('sumarAplicadasHastaFecha')->willReturn('15.00');
        $this->saldoFavorRepo->method('sumarConsumosNetosPorObligacion')->willReturn('10.00');

        $this->saldoFavorRepo->expects($this->once())
            ->method('crear')
            ->with($this->callback(fn(array $datos): bool => $datos['tipo_movimiento'] === 'consumo_obligacion'))
            ->willReturn(['id' => 'mov-1', 'tipo_movimiento' => 'consumo_obligacion', 'monto_usd' => '10.00']);

        $this->ajusteRepo->expects($this->once())
            ->method('crear')
            ->with($this->callback(fn(array $datos): bool =>
                $datos['tipo_ajuste'] === 'descuento_pronto_pago' && $datos['monto_usd'] === '5.00'
            ));

        $this->obligacionRepo->expects($this->once())
            ->method('actualizarEstados')
            ->with(self::OBL_1_ID, self::TENANT_ID, 'pagada', 'conseguido');

        $res = $this->cobranzaService->aplicarSaldoFavor($dto, self::TENANT_ID, self::ADMIN_ID);

        $this->assertSame('pagada', $res['obligacion']['estado']);
        $this->assertSame('0.00', $res['saldo_disponible_usd']);
    }

    public function testRevertirPagoRevocaDescuentoProntoPagoYReviertaExcedente(): void
    {
        $dto = RevertirPagoDTO::desdePeticion(['motivo_reversion' => 'Transferencia devuelta por el banco']);

        $this->pagoRepo->method('buscarPorIdYAcademia')->willReturn([
            'id' => self::PAGO_1_ID,
            'id_representante' => self::REP_ID,
            'equivalente_usd' => '30.00',
            'estado' => 'confirmado'
        ]);

        $this->saldoFavorRepo->method('buscarIngresoExcedentePorPago')->willReturn([
            'id' => 'sf-in', 'monto_usd' => '5.00'
        ]);
        $this->saldoFavorRepo->method('calcularSaldoDisponible')->willReturn('5.00');

        $this->saldoFavorRepo->expects($this->once())
            ->method('crear')
            ->with($this->callback(fn(array $datos): bool =>
                $datos['tipo_movimiento'] === 'reversion_ingreso' && $datos['monto_usd'] === '5.00'
            ))
            ->willReturn(['id' => 'sf-rev', 'tipo_movimiento' => 'reversion_ingreso', 'monto_usd' => '5.00']);

        $this->pagoRepo->expects($this->once())->method('marcarRevertido')->willReturn([
            'id' => self::PAGO_1_ID, 'estado' => 'revertido'
        ]);

        $this->imputacionRepo->expects($this->once())->method('revertirPorPago')->willReturn([
            ['id' => 'imp-1', 'id_obligacion' => self::OBL_1_ID, 'monto_imputado_usd' => '25.00']
        ]);

        $limitePasado = date('Y-m-d', strtotime('-10 days')) . 'T23:59:59-04:00';
        $vencFuturo = date('Y-m-d', strtotime('+25 days'));

        $this->obligacionRepo->method('buscarConEstadoPorIdYAcademia')
            ->willReturnOnConsecutiveCalls(
                [
                    'id' => self::OBL_1_ID, 'estado' => 'pagada', 'estado_pronto_pago' => 'conseguido',
                    'monto_ordinario_usd' => '30.00', 'monto_pronto_pago_usd' => '25.00',
                    'fecha_limite_pronto_pago' => $limitePasado, 'fecha_vencimiento' => $vencFuturo,
                    'total_pagado_usd' => '0.00', 'total_saldo_favor_usd' => '0.00',
                    'total_ajustes_usd' => '5.00', 'saldo_pendiente_usd' => '25.00'
                ],
                [
                    'id' => self::OBL_1_ID, 'estado' => 'pagada', 'estado_pronto_pago' => 'vencido',
                    'monto_ordinario_usd' => '30.00', 'monto_pronto_pago_usd' => '25.00',
                    'fecha_limite_pronto_pago' => $limitePasado, 'fecha_vencimiento' => $vencFuturo,
                    'total_pagado_usd' => '0.00', 'total_saldo_favor_usd' => '0.00',
                    'total_ajustes_usd' => '0.00', 'saldo_pendiente_usd' => '30.00'
                ],
                [
                    'id' => self::OBL_1_ID, 'estado' => 'pendiente', 'estado_pronto_pago' => 'vencido',
                    'saldo_pendiente_usd' => '30.00'
                ]
            );

        $this->imputacionRepo->method('sumarAplicadasHastaFecha')->willReturn('0.00');
        $this->saldoFavorRepo->method('sumarConsumosNetosPorObligacion')->willReturn('0.00');

        $this->ajusteRepo->method('buscarDescuentoProntoPagoActivo')->willReturn([
            'id' => self::AJUSTE_PP_ID, 'monto_usd' => '5.00'
        ]);

        // Debe insertar asiento compensatorio tipo_ajuste = 'reversion'
        $this->ajusteRepo->expects($this->once())
            ->method('crear')
            ->with($this->callback(fn(array $datos): bool =>
                $datos['tipo_ajuste'] === 'reversion'
                && $datos['id_ajuste_revertido'] === self::AJUSTE_PP_ID
                && $datos['monto_usd'] === '5.00'
            ));

        $this->obligacionRepo->expects($this->once())
            ->method('actualizarEstados')
            ->with(self::OBL_1_ID, self::TENANT_ID, 'pendiente', 'vencido');

        $res = $this->cobranzaService->revertirPago(self::PAGO_1_ID, $dto, self::TENANT_ID, self::ADMIN_ID);

        $this->assertSame('revertido', $res['pago']['estado']);
        $this->assertSame('pendiente', $res['obligaciones_recalculadas'][0]['estado']);
    }

    public function testRevertirPagoBloqueaSiExcedenteYaFueConsumido(): void
    {
        $dto = RevertirPagoDTO::desdePeticion(['motivo_reversion' => 'Error de carga en monto']);

        $this->pagoRepo->method('buscarPorIdYAcademia')->willReturn([
            'id' => self::PAGO_1_ID,
            'id_representante' => self::REP_ID,
            'equivalente_usd' => '40.00',
            'estado' => 'confirmado'
        ]);

        $this->saldoFavorRepo->method('buscarIngresoExcedentePorPago')->willReturn([
            'id' => 'sf-in', 'monto_usd' => '10.00'
        ]);
        $this->saldoFavorRepo->method('calcularSaldoDisponible')->willReturn('2.00');

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        try {
            $this->cobranzaService->revertirPago(self::PAGO_1_ID, $dto, self::TENANT_ID, self::ADMIN_ID);
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::CONFLICTO_REGISTRO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testRegistrarYAnularGastoBimonetarioConAuditoria(): void
    {
        $dtoCrear = CrearGastoDTO::desdePeticion([
            'categoria' => 'material_deportivo',
            'concepto' => 'Compra de 5 balones Mikasa',
            'monto_original' => '2500.00',
            'moneda' => 'VES',
            'metodo_pago' => 'pago_movil',
            'referencia' => 'PM-554433',
            'beneficiario' => 'Deportes Lara C.A.',
            'fecha_gasto' => '2026-12-17',
            'clave_idempotencia' => 'gasto-001'
        ]);

        $this->gastoRepo->method('buscarPorClaveIdempotencia')->willReturn(null);
        $this->tasaRepo->method('obtenerVigente')->willReturn([
            'id' => self::TASA_ID, 'valor_tasa' => '50.00000000'
        ]);

        $this->gastoRepo->expects($this->once())
            ->method('crear')
            ->with($this->callback(fn(array $datos): bool => $datos['equivalente_usd'] === '50.00'))
            ->willReturn([
                'id' => self::GASTO_1_ID,
                'concepto' => 'Compra de 5 balones Mikasa',
                'equivalente_usd' => '50.00',
                'estado' => 'activo'
            ]);

        $creado = $this->gastoService->registrarGasto($dtoCrear, self::TENANT_ID, self::ADMIN_ID);
        $this->assertSame('50.00', $creado['equivalente_usd']);

        $this->gastoRepo->method('buscarPorIdYAcademia')->willReturn($creado);
        $this->gastoRepo->expects($this->once())->method('anular')->willReturn([
            'id' => self::GASTO_1_ID, 'estado' => 'anulado'
        ]);

        $anulado = $this->gastoService->anularGasto(
            self::GASTO_1_ID,
            AnularGastoDTO::desdePeticion(['motivo_anulacion' => 'Factura anulada por proveedor']),
            self::TENANT_ID,
            self::ADMIN_ID
        );

        $this->assertSame('anulado', $anulado['estado']);
    }
}

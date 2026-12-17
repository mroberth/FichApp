<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\CrearExcepcionCobroDTO;
use App\DTOs\CrearTasaCambioDTO;
use App\DTOs\GuardarPoliticaCobranzaDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\ExcepcionCobroRepository;
use App\Repositories\JugadorRepository;
use App\Repositories\PoliticaCobranzaRepository;
use App\Repositories\TasaCambioRepository;
use App\Services\ConfiguracionFinancieraService;
use PDO;
use PHPUnit\Framework\TestCase;

final class ConfiguracionFinancieraServiceTest extends TestCase
{
    private const TENANT_ID = '11111111-1111-1111-1111-111111111111';
    private const ADMIN_ID = '22222222-2222-2222-2222-222222222222';
    private const JUGADOR_ID = '55555555-5555-5555-5555-555555555551';
    private const TASA_ID = '99999999-9999-9999-9999-999999999991';
    private const POLITICA_ID = '99999999-9999-9999-9999-999999999992';
    private const EXCEPCION_ID = '99999999-9999-9999-9999-999999999993';

    private TasaCambioRepository $tasaRepo;
    private PoliticaCobranzaRepository $politicaRepo;
    private ExcepcionCobroRepository $excepcionRepo;
    private JugadorRepository $jugadorRepo;
    private AuditoriaRepository $auditoriaRepo;
    private Database $db;
    private PDO $pdo;

    protected function setUp(): void
    {
        $this->tasaRepo = $this->createMock(TasaCambioRepository::class);
        $this->politicaRepo = $this->createMock(PoliticaCobranzaRepository::class);
        $this->excepcionRepo = $this->createMock(ExcepcionCobroRepository::class);
        $this->jugadorRepo = $this->createMock(JugadorRepository::class);
        $this->auditoriaRepo = $this->createMock(AuditoriaRepository::class);
        $this->db = $this->createMock(Database::class);
        $this->pdo = $this->createMock(PDO::class);

        $this->db->method('obtenerPdo')->willReturn($this->pdo);
    }

    public function testRegistrarTasaManualNormaliza8DecimalesYAudita(): void
    {
        $service = new ConfiguracionFinancieraService(
            $this->tasaRepo,
            $this->politicaRepo,
            $this->excepcionRepo,
            $this->jugadorRepo,
            $this->auditoriaRepo,
            $this->db
        );

        $dto = CrearTasaCambioDTO::desdePeticion([
            'valor_tasa' => '52,4567',
            'fuente' => 'BCV'
        ]);

        $this->assertSame('52.45670000', $dto->valorTasa);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->tasaRepo->expects($this->once())
            ->method('crear')
            ->willReturn([
                'id' => self::TASA_ID,
                'id_academia' => self::TENANT_ID,
                'moneda_base' => 'USD',
                'moneda_cotizada' => 'VES',
                'valor_tasa' => '52.45670000',
                'vigente_desde' => $dto->vigenteDesde,
                'fuente' => 'BCV'
            ]);

        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(self::TENANT_ID, self::ADMIN_ID, 'REGISTRAR_TASA_CAMBIO', 'tasa_cambio', self::TASA_ID);

        $res = $service->registrarTasaManual($dto, self::TENANT_ID, self::ADMIN_ID);

        $this->assertSame('52.45670000', $res['valor_tasa']);
    }

    public function testSincronizarTasaBcvExternaParseaRespuestaJsonYGuarda(): void
    {
        putenv('BCV_API_URL=https://ve.dolarapi.com/v1/dolares/oficial');

        $mockHttp = static fn(string $url, int $timeout): string => json_encode([
            'fuente' => 'oficial',
            'nombre' => 'Oficial',
            'promedio' => 53.1842,
            'fechaActualizacion' => '2026-12-17T12:00:00Z'
        ]);

        $service = new ConfiguracionFinancieraService(
            $this->tasaRepo,
            $this->politicaRepo,
            $this->excepcionRepo,
            $this->jugadorRepo,
            $this->auditoriaRepo,
            $this->db,
            $mockHttp
        );

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->tasaRepo->expects($this->once())
            ->method('crear')
            ->with($this->callback(fn(array $datos): bool =>
                $datos['valor_tasa'] === '53.18420000' && $datos['fuente'] === 'BCV_API'
            ))
            ->willReturn([
                'id' => self::TASA_ID,
                'valor_tasa' => '53.18420000',
                'fuente' => 'BCV_API',
                'vigente_desde' => '2026-12-17T12:00:00+00:00'
            ]);

        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(self::TENANT_ID, self::ADMIN_ID, 'SINCRONIZAR_TASA_BCV', 'tasa_cambio', self::TASA_ID);

        $res = $service->sincronizarTasaBcvExterna(self::TENANT_ID, self::ADMIN_ID);

        $this->assertSame('53.18420000', $res['valor_tasa']);
        $this->assertSame('BCV_API', $res['fuente']);
        $this->assertFalse($res['ya_actualizada']);
    }

    public function testSincronizarTasaBcvNoConsultaApiExternaSiYaFueSincronizadaHoy(): void
    {
        $peticionEjecutada = false;
        $mockHttp = static function () use (&$peticionEjecutada): string {
            $peticionEjecutada = true;
            return '{}';
        };

        $this->tasaRepo->method('buscarSincronizadaHoy')
            ->with(self::TENANT_ID)
            ->willReturn([
                'id' => self::TASA_ID,
                'valor_tasa' => '53.18420000',
                'fuente' => 'BCV_API',
                'vigente_desde' => '2026-12-17T12:00:00-04:00'
            ]);

        $this->tasaRepo->expects($this->never())->method('crear');

        $service = new ConfiguracionFinancieraService(
            $this->tasaRepo,
            $this->politicaRepo,
            $this->excepcionRepo,
            $this->jugadorRepo,
            $this->auditoriaRepo,
            $this->db,
            $mockHttp
        );

        $res = $service->sincronizarTasaBcvExterna(self::TENANT_ID, self::ADMIN_ID);

        $this->assertFalse($peticionEjecutada);
        $this->assertTrue($res['ya_actualizada']);
        $this->assertSame('53.18420000', $res['valor_tasa']);
    }

    public function testPoliticaCobranzaRechazaMontoProntoPagoMayorOIgualAOrdinario(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        GuardarPoliticaCobranzaDTO::desdePeticion([
            'nombre' => 'Mensualidad 2026',
            'monto_ordinario_usd' => '30.00',
            'aplica_pronto_pago' => true,
            'monto_pronto_pago_usd' => '30.00',
            'dia_limite_pronto_pago' => 5,
            'dia_vencimiento_ordinario' => 28
        ]);
    }

    public function testPoliticaCobranzaRechazaDiaLimitePosteriorAVencimiento(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        GuardarPoliticaCobranzaDTO::desdePeticion([
            'nombre' => 'Mensualidad 2026',
            'monto_ordinario_usd' => '30.00',
            'aplica_pronto_pago' => true,
            'monto_pronto_pago_usd' => '25.00',
            'dia_limite_pronto_pago' => 15,
            'dia_vencimiento_ordinario' => 10
        ]);
    }

    public function testCrearPoliticaCobranzaCierraVigenciaAnteriorYAudita(): void
    {
        $service = new ConfiguracionFinancieraService(
            $this->tasaRepo,
            $this->politicaRepo,
            $this->excepcionRepo,
            $this->jugadorRepo,
            $this->auditoriaRepo,
            $this->db
        );

        $dto = GuardarPoliticaCobranzaDTO::desdePeticion([
            'nombre' => 'Mensualidad Estándar 2026',
            'monto_ordinario_usd' => '30.00',
            'aplica_pronto_pago' => true,
            'monto_pronto_pago_usd' => '25.00',
            'dia_limite_pronto_pago' => 5,
            'dia_vencimiento_ordinario' => 28,
            'vigente_desde' => '2026-12-01'
        ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->politicaRepo->expects($this->once())
            ->method('cerrarVigenciasAbiertasAnteriores')
            ->with(self::TENANT_ID, '2026-12-01');

        $this->politicaRepo->expects($this->once())
            ->method('crear')
            ->willReturn([
                'id' => self::POLITICA_ID,
                'nombre' => 'Mensualidad Estándar 2026',
                'monto_ordinario_usd' => '30.00',
                'aplica_pronto_pago' => true,
                'monto_pronto_pago_usd' => '25.00'
            ]);

        $this->auditoriaRepo->expects($this->once())->method('registrar');

        $res = $service->crearPolitica($dto, self::TENANT_ID, self::ADMIN_ID);

        $this->assertSame(self::POLITICA_ID, $res['id']);
        $this->assertTrue($res['aplica_pronto_pago']);
    }

    public function testCrearExcepcionBecaValidaAtletaYAudita(): void
    {
        $service = new ConfiguracionFinancieraService(
            $this->tasaRepo,
            $this->politicaRepo,
            $this->excepcionRepo,
            $this->jugadorRepo,
            $this->auditoriaRepo,
            $this->db
        );

        $dto = CrearExcepcionCobroDTO::desdePeticion([
            'id_jugador' => self::JUGADOR_ID,
            'tipo_excepcion' => 'tarifa_reducida',
            'monto_mensual_usd' => '15.00',
            'permite_pronto_pago' => true,
            'monto_pronto_pago_usd' => '12.00',
            'vigente_desde' => '2026-12-01',
            'motivo' => 'Beca por mérito deportivo Sub-15'
        ]);

        $this->jugadorRepo->method('buscarPorIdYAcademia')
            ->with(self::JUGADOR_ID, self::TENANT_ID)
            ->willReturn(['id' => self::JUGADOR_ID, 'nombre' => 'Mateo', 'apellido' => 'Rojas']);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');

        $this->excepcionRepo->expects($this->once())->method('cerrarVigenciasAbiertasJugador');
        $this->excepcionRepo->expects($this->once())->method('crear')->willReturn([
            'id' => self::EXCEPCION_ID,
            'id_jugador' => self::JUGADOR_ID,
            'tipo_excepcion' => 'tarifa_reducida',
            'monto_mensual_usd' => '15.00',
            'permite_pronto_pago' => true,
            'monto_pronto_pago_usd' => '12.00'
        ]);

        $this->auditoriaRepo->expects($this->once())
            ->method('registrar')
            ->with(self::TENANT_ID, self::ADMIN_ID, 'CREAR_EXCEPCION_COBRO', 'excepcion_cobro_jugador', self::EXCEPCION_ID);

        $res = $service->crearExcepcion($dto, self::TENANT_ID, self::ADMIN_ID);

        $this->assertSame('15.00', $res['monto_mensual_usd']);
        $this->assertSame('Mateo', $res['jugador_nombre']);
    }

    public function testCrearExcepcionRechazaJugadorInexistente(): void
    {
        $service = new ConfiguracionFinancieraService(
            $this->tasaRepo,
            $this->politicaRepo,
            $this->excepcionRepo,
            $this->jugadorRepo,
            $this->auditoriaRepo,
            $this->db
        );

        $dto = CrearExcepcionCobroDTO::desdePeticion([
            'id_jugador' => self::JUGADOR_ID,
            'tipo_excepcion' => 'exoneracion',
            'motivo' => 'Hijo de entrenador principal'
        ]);

        $this->jugadorRepo->method('buscarPorIdYAcademia')->willReturn(null);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(404);

        try {
            $service->crearExcepcion($dto, self::TENANT_ID, self::ADMIN_ID);
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::RECURSO_NO_ENCONTRADO, $e->obtenerCodigoError());
            throw $e;
        }
    }
}

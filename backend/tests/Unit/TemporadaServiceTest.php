<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarTemporadaDTO;
use App\DTOs\CrearTemporadaDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\TemporadaRepository;
use App\Services\TemporadaService;
use PDO;
use PHPUnit\Framework\TestCase;

final class TemporadaServiceTest extends TestCase
{
    private TemporadaRepository $temporadaRepo;
    private AuditoriaRepository $auditoriaRepo;
    private Database $db;
    private PDO $pdo;
    private TemporadaService $servicio;

    protected function setUp(): void
    {
        $this->temporadaRepo = $this->createMock(TemporadaRepository::class);
        $this->auditoriaRepo = $this->createMock(AuditoriaRepository::class);
        $this->db = $this->createMock(Database::class);
        $this->pdo = $this->createMock(PDO::class);

        $this->db->method('obtenerPdo')->willReturn($this->pdo);

        $this->servicio = new TemporadaService(
            $this->temporadaRepo,
            $this->auditoriaRepo,
            $this->db
        );
    }

    public function testCrearLanzaConflictoSiNombreYaExisteEnAcademia(): void
    {
        $dto = new CrearTemporadaDTO(
            nombre: 'Temporada 2026',
            anio: 2026,
            periodo: 'anual',
            esActiva: true,
            fechaInicio: '2026-01-15',
            fechaFin: '2026-12-15'
        );

        $this->temporadaRepo->method('buscarPorNombreYAcademia')
            ->with('Temporada 2026', 'tenant-uuid-1')
            ->willReturn(['id' => 'temp-existente']);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        try {
            $this->servicio->crear($dto, 'tenant-uuid-1', 'admin-uuid-1');
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::CONFLICTO_REGISTRO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testCrearDesactivaOtrasTemporadasSiEsActiva(): void
    {
        $dto = new CrearTemporadaDTO(
            nombre: 'Temporada 2026',
            anio: 2026,
            periodo: 'anual',
            esActiva: true,
            fechaInicio: '2026-01-15',
            fechaFin: null
        );

        $this->temporadaRepo->method('buscarPorNombreYAcademia')->willReturn(null);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->temporadaRepo->expects($this->once())->method('desactivarTodas')->with('tenant-uuid-1');

        $this->temporadaRepo->expects($this->once())->method('crear')
            ->with([
                'id_academia' => 'tenant-uuid-1',
                'nombre' => 'Temporada 2026',
                'anio' => 2026,
                'periodo' => 'anual',
                'es_activa' => true,
                'fecha_inicio' => '2026-01-15',
                'fecha_fin' => null
            ])
            ->willReturn([
                'id' => 'temp-uuid-123',
                'nombre' => 'Temporada 2026',
                'es_activa' => true
            ]);

        $this->auditoriaRepo->expects($this->once())->method('registrar');
        $this->pdo->expects($this->once())->method('commit');

        $resultado = $this->servicio->crear($dto, 'tenant-uuid-1', 'admin-uuid-1');

        $this->assertSame('temp-uuid-123', $resultado['id']);
        $this->assertTrue($resultado['es_activa']);
    }

    public function testActualizarLanzaNotFoundSiNoExiste(): void
    {
        $dto = new ActualizarTemporadaDTO(
            nombre: 'Apertura 2026',
            anio: 2026,
            periodo: 'apertura',
            fechaInicio: '2026-02-01',
            fechaFin: '2026-06-30'
        );

        $this->temporadaRepo->method('buscarPorIdYAcademia')
            ->with('temp-inexistente', 'tenant-uuid-1')
            ->willReturn(null);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(404);

        $this->servicio->actualizar('temp-inexistente', $dto, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testActualizarLanzaConflictoSiNombreDuplicado(): void
    {
        $dto = new ActualizarTemporadaDTO(
            nombre: 'Temporada Repetida',
            anio: 2026,
            periodo: 'anual',
            fechaInicio: '2026-01-01',
            fechaFin: '2026-12-31'
        );

        $this->temporadaRepo->method('buscarPorIdYAcademia')
            ->with('temp-1', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'temp-1',
                'nombre' => 'Temporada Original',
                'anio' => 2026,
                'periodo' => 'anual',
                'fecha_inicio' => '2026-01-01',
                'fecha_fin' => '2026-12-31'
            ]);

        $this->temporadaRepo->method('buscarPorNombreYAcademia')
            ->with('Temporada Repetida', 'tenant-uuid-1', 'temp-1')
            ->willReturn(['id' => 'temp-otra']);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        $this->servicio->actualizar('temp-1', $dto, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testActivarDesactivaOtrasYActivaSeleccionada(): void
    {
        $this->temporadaRepo->method('buscarPorIdYAcademia')
            ->with('temp-1', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'temp-1',
                'nombre' => 'Clausura 2026',
                'anio' => 2026,
                'es_activa' => false
            ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->temporadaRepo->expects($this->once())->method('desactivarTodas')->with('tenant-uuid-1');
        $this->temporadaRepo->expects($this->once())->method('activar')
            ->with('temp-1', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'temp-1',
                'nombre' => 'Clausura 2026',
                'es_activa' => true
            ]);
        $this->auditoriaRepo->expects($this->once())->method('registrar');
        $this->pdo->expects($this->once())->method('commit');

        $resultado = $this->servicio->activar('temp-1', 'tenant-uuid-1', 'admin-uuid-1');

        $this->assertTrue($resultado['es_activa']);
    }

    public function testActivarRetornaDirectoSiYaEsActiva(): void
    {
        $this->temporadaRepo->method('buscarPorIdYAcademia')
            ->with('temp-1', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'temp-1',
                'nombre' => 'Apertura 2026',
                'es_activa' => true
            ]);

        $this->pdo->expects($this->never())->method('beginTransaction');
        $this->temporadaRepo->expects($this->never())->method('activar');

        $resultado = $this->servicio->activar('temp-1', 'tenant-uuid-1', 'admin-uuid-1');
        $this->assertTrue($resultado['es_activa']);
    }

    public function testObtenerPorIdLanzaNotFoundSiNoExiste(): void
    {
        $this->temporadaRepo->method('buscarPorIdYAcademia')
            ->with('id-inexistente', 'tenant-uuid-1')
            ->willReturn(null);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(404);

        $this->servicio->obtenerPorId('id-inexistente', 'tenant-uuid-1');
    }
}

<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarCategoriaDTO;
use App\DTOs\CambiarEstadoCategoriaDTO;
use App\DTOs\CrearCategoriaDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\CategoriaRepository;
use App\Services\CategoriaService;
use PDO;
use PHPUnit\Framework\TestCase;

final class CategoriaServiceTest extends TestCase
{
    private CategoriaRepository $categoriaRepo;
    private AuditoriaRepository $auditoriaRepo;
    private Database $db;
    private PDO $pdo;
    private CategoriaService $servicio;

    protected function setUp(): void
    {
        $this->categoriaRepo = $this->createMock(CategoriaRepository::class);
        $this->auditoriaRepo = $this->createMock(AuditoriaRepository::class);
        $this->db = $this->createMock(Database::class);
        $this->pdo = $this->createMock(PDO::class);

        $this->db->method('obtenerPdo')->willReturn($this->pdo);

        $this->servicio = new CategoriaService(
            $this->categoriaRepo,
            $this->auditoriaRepo,
            $this->db
        );
    }

    public function testCrearLanzaConflictoSiNombreYModalidadYaExistenEnAcademia(): void
    {
        $dto = new CrearCategoriaDTO(
            nombre: 'Sub-11',
            modalidad: 'futbol_campo',
            anioBase: 2015,
            estado: 'activo'
        );

        $this->categoriaRepo->method('buscarPorNombreModalidadYAcademia')
            ->with('Sub-11', 'futbol_campo', 'tenant-uuid-1')
            ->willReturn(['id' => 'cat-existente']);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        try {
            $this->servicio->crear($dto, 'tenant-uuid-1', 'admin-uuid-1');
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::CONFLICTO_REGISTRO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testCrearExitosoConAuditoria(): void
    {
        $dto = new CrearCategoriaDTO(
            nombre: 'Sub-9',
            modalidad: 'futbol_sala',
            anioBase: 2017,
            estado: 'activo'
        );

        $this->categoriaRepo->method('buscarPorNombreModalidadYAcademia')->willReturn(null);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->categoriaRepo->expects($this->once())->method('crear')
            ->with([
                'id_academia' => 'tenant-uuid-1',
                'nombre' => 'Sub-9',
                'modalidad' => 'futbol_sala',
                'anio_base' => 2017,
                'estado' => 'activo'
            ])
            ->willReturn([
                'id' => 'cat-123',
                'id_academia' => 'tenant-uuid-1',
                'nombre' => 'Sub-9',
                'modalidad' => 'futbol_sala',
                'anio_base' => 2017,
                'estado' => 'activo'
            ]);

        $this->auditoriaRepo->expects($this->once())->method('registrar');
        $this->pdo->expects($this->once())->method('commit');

        $resultado = $this->servicio->crear($dto, 'tenant-uuid-1', 'admin-uuid-1');

        $this->assertSame('cat-123', $resultado['id']);
        $this->assertSame(0, $resultado['total_equipos']);
    }

    public function testActualizarLanzaNotFoundSiNoExiste(): void
    {
        $dto = new ActualizarCategoriaDTO(
            nombre: 'Sub-13',
            modalidad: 'futbol_campo',
            anioBase: 2013
        );

        $this->categoriaRepo->method('buscarPorIdYAcademia')
            ->with('cat-inexistente', 'tenant-uuid-1')
            ->willReturn(null);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(404);

        $this->servicio->actualizar('cat-inexistente', $dto, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testActualizarLanzaConflictoSiDuplicaNombreYModalidad(): void
    {
        $dto = new ActualizarCategoriaDTO(
            nombre: 'Sub-15',
            modalidad: 'futbol_campo',
            anioBase: 2011
        );

        $this->categoriaRepo->method('buscarPorIdYAcademia')
            ->with('cat-1', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'cat-1',
                'nombre' => 'Sub-14',
                'modalidad' => 'futbol_campo',
                'anio_base' => 2012,
                'total_equipos' => 2
            ]);

        $this->categoriaRepo->method('buscarPorNombreModalidadYAcademia')
            ->with('Sub-15', 'futbol_campo', 'tenant-uuid-1', 'cat-1')
            ->willReturn(['id' => 'cat-otra']);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        $this->servicio->actualizar('cat-1', $dto, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testCambiarEstadoModificaEstadoCorrectamente(): void
    {
        $dto = new CambiarEstadoCategoriaDTO('inactivo');

        $this->categoriaRepo->method('buscarPorIdYAcademia')
            ->with('cat-1', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'cat-1',
                'estado' => 'activo',
                'total_equipos' => 1
            ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->categoriaRepo->expects($this->once())->method('cambiarEstado')
            ->with('cat-1', 'tenant-uuid-1', 'inactivo')
            ->willReturn([
                'id' => 'cat-1',
                'estado' => 'inactivo'
            ]);

        $this->auditoriaRepo->expects($this->once())->method('registrar');
        $this->pdo->expects($this->once())->method('commit');

        $resultado = $this->servicio->cambiarEstado('cat-1', $dto, 'tenant-uuid-1', 'admin-uuid-1');

        $this->assertSame('inactivo', $resultado['estado']);
        $this->assertSame(1, $resultado['total_equipos']);
    }

    public function testCambiarEstadoRetornaDirectoSiEstadoEsMismo(): void
    {
        $dto = new CambiarEstadoCategoriaDTO('activo');

        $this->categoriaRepo->method('buscarPorIdYAcademia')
            ->with('cat-1', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'cat-1',
                'estado' => 'activo',
                'total_equipos' => 0
            ]);

        $this->pdo->expects($this->never())->method('beginTransaction');
        $this->categoriaRepo->expects($this->never())->method('cambiarEstado');

        $resultado = $this->servicio->cambiarEstado('cat-1', $dto, 'tenant-uuid-1', 'admin-uuid-1');
        $this->assertSame('activo', $resultado['estado']);
    }

    public function testObtenerPorIdLanzaNotFoundSiNoExiste(): void
    {
        $this->categoriaRepo->method('buscarPorIdYAcademia')
            ->with('cat-x', 'tenant-uuid-1')
            ->willReturn(null);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(404);

        $this->servicio->obtenerPorId('cat-x', 'tenant-uuid-1');
    }

    public function testCrearCategoriaDTOLanzaExcepcionSiNombreEsSoloNumeros(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        CrearCategoriaDTO::desdePeticion([
            'nombre' => '12345',
            'modalidad' => 'futbol_campo',
        ]);
    }

    public function testCrearCategoriaDTOLanzaExcepcionSiNombreTieneCaracteresEspeciales(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        CrearCategoriaDTO::desdePeticion([
            'nombre' => 'Sub-11@#$%',
            'modalidad' => 'futbol_campo',
        ]);
    }

    public function testCrearCategoriaDTORechazaIncoherenciaEntreNombreSubYAnioBase(): void
    {
        $anioActual = (int)date('Y');
        $anioBase = $anioActual - 11; // Ej. 2015 en 2026 => Sub-12

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        CrearCategoriaDTO::desdePeticion([
            'nombre' => 'Sub-15',
            'modalidad' => 'futbol_campo',
            'anio_base' => $anioBase,
        ]);
    }

    public function testCrearYActualizarCategoriaDTOAceptanNombreSubCoherenteYCategoriasLibres(): void
    {
        $anioActual = (int)date('Y');
        $anioSub12 = $anioActual - 11; // Ej. 2015 en 2026 => Sub-12

        $dto = CrearCategoriaDTO::desdePeticion([
            'nombre' => 'Sub-12 A',
            'modalidad' => 'futbol_campo',
            'anio_base' => $anioSub12,
        ]);
        $this->assertSame('Sub-12 A', $dto->nombre);
        $this->assertSame($anioSub12, $dto->anioBase);

        $libre = ActualizarCategoriaDTO::desdePeticion([
            'nombre' => 'Libre',
            'modalidad' => 'futbol_sala',
            'anio_base' => null,
        ]);
        $this->assertSame('Libre', $libre->nombre);
        $this->assertNull($libre->anioBase);
    }

    public function testActualizarPermiteEditarModalidadDeCategoriaHistoricaPeroBloqueaCambioIncoherente(): void
    {
        $anioActual = (int)date('Y');
        $anioHistorico = $anioActual - 12; // Correspondería a Sub-13 este año, guardada como Sub-12 el año pasado

        $this->categoriaRepo->method('buscarPorIdYAcademia')
            ->with('cat-hist', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'cat-hist',
                'nombre' => 'Sub-12',
                'modalidad' => 'futbol_campo',
                'anio_base' => $anioHistorico,
                'total_equipos' => 1
            ]);
        $this->categoriaRepo->method('buscarPorNombreModalidadYAcademia')->willReturn(null);

        // 1. Cambiar solo modalidad manteniendo nombre y año histórico => permitido
        $dtoSoloModalidad = ActualizarCategoriaDTO::desdePeticion([
            'nombre' => 'Sub-12',
            'modalidad' => 'futbol_sala',
            'anio_base' => $anioHistorico,
        ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->pdo->expects($this->once())->method('commit');
        $this->categoriaRepo->expects($this->once())->method('actualizar')->willReturn([
            'id' => 'cat-hist',
            'nombre' => 'Sub-12',
            'modalidad' => 'futbol_sala',
            'anio_base' => $anioHistorico,
        ]);

        $res = $this->servicio->actualizar('cat-hist', $dtoSoloModalidad, 'tenant-uuid-1', 'admin-uuid-1');
        $this->assertSame('futbol_sala', $res['modalidad']);

        // 2. Cambiar nombre a algo incoherente => HTTP 422
        $dtoIncoherente = ActualizarCategoriaDTO::desdePeticion([
            'nombre' => 'Sub-15',
            'modalidad' => 'futbol_campo',
            'anio_base' => $anioHistorico,
        ]);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        $this->servicio->actualizar('cat-hist', $dtoIncoherente, 'tenant-uuid-1', 'admin-uuid-1');
    }
}

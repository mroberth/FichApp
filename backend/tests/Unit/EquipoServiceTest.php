<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarEquipoDTO;
use App\DTOs\CambiarEstadoEquipoDTO;
use App\DTOs\CrearEquipoDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\CategoriaRepository;
use App\Repositories\EquipoRepository;
use App\Services\EquipoService;
use PDO;
use PHPUnit\Framework\TestCase;

final class EquipoServiceTest extends TestCase
{
    private EquipoRepository $equipoRepo;
    private CategoriaRepository $categoriaRepo;
    private AuditoriaRepository $auditoriaRepo;
    private Database $db;
    private PDO $pdo;
    private EquipoService $servicio;

    protected function setUp(): void
    {
        $this->equipoRepo = $this->createMock(EquipoRepository::class);
        $this->categoriaRepo = $this->createMock(CategoriaRepository::class);
        $this->auditoriaRepo = $this->createMock(AuditoriaRepository::class);
        $this->db = $this->createMock(Database::class);
        $this->pdo = $this->createMock(PDO::class);

        $this->db->method('obtenerPdo')->willReturn($this->pdo);

        $this->servicio = new EquipoService(
            $this->equipoRepo,
            $this->categoriaRepo,
            $this->auditoriaRepo,
            $this->db
        );
    }

    public function testCrearLanzaNotFoundSiCategoriaNoExiste(): void
    {
        $dto = new CrearEquipoDTO(
            idCategoria: '550e8400-e29b-41d4-a716-446655440000',
            nombre: 'Equipo A',
            genero: 'masculino',
            estado: 'activo'
        );

        $this->categoriaRepo->method('buscarPorIdYAcademia')
            ->with($dto->idCategoria, 'tenant-uuid-1')
            ->willReturn(null);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(404);

        $this->servicio->crear($dto, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testCrearLanzaDatosInvalidosSiCategoriaInactiva(): void
    {
        $dto = new CrearEquipoDTO(
            idCategoria: '550e8400-e29b-41d4-a716-446655440000',
            nombre: 'Equipo A',
            genero: 'masculino',
            estado: 'activo'
        );

        $this->categoriaRepo->method('buscarPorIdYAcademia')
            ->with($dto->idCategoria, 'tenant-uuid-1')
            ->willReturn([
                'id' => $dto->idCategoria,
                'nombre' => 'Sub-11',
                'estado' => 'inactivo'
            ]);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        $this->servicio->crear($dto, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testCrearLanzaConflictoSiEquipoDuplicadoEnCategoria(): void
    {
        $dto = new CrearEquipoDTO(
            idCategoria: '550e8400-e29b-41d4-a716-446655440000',
            nombre: 'Equipo A',
            genero: 'masculino',
            estado: 'activo'
        );

        $this->categoriaRepo->method('buscarPorIdYAcademia')
            ->with($dto->idCategoria, 'tenant-uuid-1')
            ->willReturn([
                'id' => $dto->idCategoria,
                'nombre' => 'Sub-11',
                'estado' => 'activo'
            ]);

        $this->equipoRepo->method('buscarPorNombreCategoriaYAcademia')
            ->with('Equipo A', $dto->idCategoria, 'tenant-uuid-1')
            ->willReturn(['id' => 'eq-existente']);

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
        $dto = new CrearEquipoDTO(
            idCategoria: '550e8400-e29b-41d4-a716-446655440000',
            nombre: 'Rojinegro',
            genero: 'masculino',
            estado: 'activo'
        );

        $this->categoriaRepo->method('buscarPorIdYAcademia')
            ->with($dto->idCategoria, 'tenant-uuid-1')
            ->willReturn([
                'id' => $dto->idCategoria,
                'nombre' => 'Sub-13',
                'modalidad' => 'futbol_campo',
                'anio_base' => 2013,
                'estado' => 'activo'
            ]);

        $this->equipoRepo->method('buscarPorNombreCategoriaYAcademia')->willReturn(null);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->equipoRepo->expects($this->once())->method('crear')
            ->with([
                'id_academia' => 'tenant-uuid-1',
                'id_categoria' => $dto->idCategoria,
                'nombre' => 'Rojinegro',
                'genero' => 'masculino',
                'estado' => 'activo'
            ])
            ->willReturn([
                'id' => 'eq-123',
                'id_academia' => 'tenant-uuid-1',
                'id_categoria' => $dto->idCategoria,
                'nombre' => 'Rojinegro',
                'genero' => 'masculino',
                'estado' => 'activo'
            ]);

        $this->auditoriaRepo->expects($this->once())->method('registrar');
        $this->pdo->expects($this->once())->method('commit');

        $resultado = $this->servicio->crear($dto, 'tenant-uuid-1', 'admin-uuid-1');

        $this->assertSame('eq-123', $resultado['id']);
        $this->assertSame('Sub-13', $resultado['categoria_nombre']);
        $this->assertSame('futbol_campo', $resultado['categoria_modalidad']);
    }

    public function testActualizarLanzaNotFoundSiEquipoNoExiste(): void
    {
        $dto = new ActualizarEquipoDTO(
            idCategoria: '550e8400-e29b-41d4-a716-446655440000',
            nombre: 'Equipo B',
            genero: 'femenino'
        );

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->with('eq-inexistente', 'tenant-uuid-1')
            ->willReturn(null);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(404);

        $this->servicio->actualizar('eq-inexistente', $dto, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testActualizarLanzaNotFoundSiCategoriaDestinoNoExiste(): void
    {
        $dto = new ActualizarEquipoDTO(
            idCategoria: '550e8400-e29b-41d4-a716-446655440000',
            nombre: 'Equipo B',
            genero: 'femenino'
        );

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->with('eq-1', 'tenant-uuid-1')
            ->willReturn(['id' => 'eq-1', 'nombre' => 'Equipo A']);

        $this->categoriaRepo->method('buscarPorIdYAcademia')
            ->with($dto->idCategoria, 'tenant-uuid-1')
            ->willReturn(null);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(404);

        $this->servicio->actualizar('eq-1', $dto, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testActualizarLanzaConflictoSiNombreDuplicadoEnCategoria(): void
    {
        $dto = new ActualizarEquipoDTO(
            idCategoria: '550e8400-e29b-41d4-a716-446655440000',
            nombre: 'Equipo B',
            genero: 'femenino'
        );

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->with('eq-1', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'eq-1',
                'id_categoria' => $dto->idCategoria,
                'nombre' => 'Equipo A',
                'genero' => 'masculino'
            ]);

        $this->categoriaRepo->method('buscarPorIdYAcademia')
            ->with($dto->idCategoria, 'tenant-uuid-1')
            ->willReturn(['id' => $dto->idCategoria, 'nombre' => 'Sub-11']);

        $this->equipoRepo->method('buscarPorNombreCategoriaYAcademia')
            ->with('Equipo B', $dto->idCategoria, 'tenant-uuid-1', 'eq-1')
            ->willReturn(['id' => 'eq-otro']);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(409);

        $this->servicio->actualizar('eq-1', $dto, 'tenant-uuid-1', 'admin-uuid-1');
    }

    public function testCambiarEstadoModificaEstadoYAudita(): void
    {
        $dto = new CambiarEstadoEquipoDTO('inactivo');

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->with('eq-1', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'eq-1',
                'estado' => 'activo',
                'categoria_nombre' => 'Sub-11',
                'categoria_modalidad' => 'futbol_campo',
                'categoria_anio_base' => 2015
            ]);

        $this->pdo->expects($this->once())->method('beginTransaction');
        $this->equipoRepo->expects($this->once())->method('cambiarEstado')
            ->with('eq-1', 'tenant-uuid-1', 'inactivo')
            ->willReturn([
                'id' => 'eq-1',
                'estado' => 'inactivo'
            ]);

        $this->auditoriaRepo->expects($this->once())->method('registrar');
        $this->pdo->expects($this->once())->method('commit');

        $resultado = $this->servicio->cambiarEstado('eq-1', $dto, 'tenant-uuid-1', 'admin-uuid-1');

        $this->assertSame('inactivo', $resultado['estado']);
        $this->assertSame('Sub-11', $resultado['categoria_nombre']);
    }

    public function testCambiarEstadoRetornaDirectoSiEstadoMismo(): void
    {
        $dto = new CambiarEstadoEquipoDTO('activo');

        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->with('eq-1', 'tenant-uuid-1')
            ->willReturn([
                'id' => 'eq-1',
                'estado' => 'activo'
            ]);

        $this->pdo->expects($this->never())->method('beginTransaction');
        $this->equipoRepo->expects($this->never())->method('cambiarEstado');

        $resultado = $this->servicio->cambiarEstado('eq-1', $dto, 'tenant-uuid-1', 'admin-uuid-1');
        $this->assertSame('activo', $resultado['estado']);
    }

    public function testObtenerPorIdLanzaNotFoundSiNoExiste(): void
    {
        $this->equipoRepo->method('buscarPorIdYAcademia')
            ->with('eq-inexistente', 'tenant-uuid-1')
            ->willReturn(null);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(404);

        $this->servicio->obtenerPorId('eq-inexistente', 'tenant-uuid-1');
    }

    public function testCrearEquipoDTOLanzaExcepcionSiNombreEsSoloNumeros(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        CrearEquipoDTO::desdePeticion([
            'id_categoria' => '550e8400-e29b-41d4-a716-446655440000',
            'nombre' => '99999',
            'genero' => 'masculino',
        ]);
    }

    public function testCrearEquipoDTOLanzaExcepcionSiNombreTieneCaracteresEspeciales(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        CrearEquipoDTO::desdePeticion([
            'id_categoria' => '550e8400-e29b-41d4-a716-446655440000',
            'nombre' => 'Equipo #1 *Top*',
            'genero' => 'masculino',
        ]);
    }
}

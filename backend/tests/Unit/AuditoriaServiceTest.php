<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ConsultarAuditoriaDTO;
use App\Repositories\AuditoriaRepository;
use App\Services\AuditoriaService;
use PHPUnit\Framework\TestCase;

final class AuditoriaServiceTest extends TestCase
{
    private const TENANT_ID = '11111111-1111-1111-1111-111111111111';
    private const REGISTRO_ID = '22222222-2222-2222-2222-222222222222';
    private const USUARIO_ID = '33333333-3333-3333-3333-333333333333';

    private AuditoriaRepository $repo;
    private AuditoriaService $servicio;

    protected function setUp(): void
    {
        $this->repo = $this->createMock(AuditoriaRepository::class);
        $this->servicio = new AuditoriaService($this->repo);
    }

    public function testListarRegistrosDevuelvePaginacionYRegistros(): void
    {
        $dto = ConsultarAuditoriaDTO::desdeQuery([
            'accion' => 'registrar_pago',
            'tipo_entidad' => 'pago',
            'limite' => '25',
            'offset' => '0'
        ]);

        $this->assertSame('REGISTRAR_PAGO', $dto->accion);
        $this->assertSame('pago', $dto->tipoEntidad);
        $this->assertSame(25, $dto->limite);

        $this->repo->expects($this->once())
            ->method('listarPorAcademia')
            ->with(self::TENANT_ID, 'REGISTRAR_PAGO', 'pago', null, null, null, null, 25, 0)
            ->willReturn([
                [
                    'id' => self::REGISTRO_ID,
                    'accion' => 'REGISTRAR_PAGO',
                    'tipo_entidad' => 'pago',
                    'metadatos' => ['equivalente_usd' => '30.00']
                ]
            ]);

        $this->repo->expects($this->once())
            ->method('contarPorAcademia')
            ->willReturn(1);

        $res = $this->servicio->listarRegistros(self::TENANT_ID, $dto);

        $this->assertSame(1, $res['total']);
        $this->assertCount(1, $res['registros']);
        $this->assertSame('REGISTRAR_PAGO', $res['registros'][0]['accion']);
    }

    public function testObtenerDetalleLanza404SiNoPerteneceAlTenant(): void
    {
        $this->repo->method('buscarPorIdYAcademia')
            ->with(self::REGISTRO_ID, self::TENANT_ID)
            ->willReturn(null);

        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(404);

        try {
            $this->servicio->obtenerDetalle(self::REGISTRO_ID, self::TENANT_ID);
        } catch (ExcepcionApi $e) {
            $this->assertSame(ErrorCodes::RECURSO_NO_ENCONTRADO, $e->obtenerCodigoError());
            throw $e;
        }
    }

    public function testDtoRechazaRangoDeFechasInvertido(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        ConsultarAuditoriaDTO::desdeQuery([
            'fecha_desde' => '2026-12-20',
            'fecha_hasta' => '2026-12-10'
        ]);
    }

    public function testDtoRechazaIdUsuarioNoUuid(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        ConsultarAuditoriaDTO::desdeQuery([
            'id_usuario' => 'no-es-uuid'
        ]);
    }

    public function testObtenerFiltrosDevuelveCatalogoDelTenant(): void
    {
        $this->repo->expects($this->once())
            ->method('listarFiltrosDisponibles')
            ->with(self::TENANT_ID)
            ->willReturn([
                'acciones' => ['CREAR_USUARIO', 'REGISTRAR_PAGO'],
                'tipos_entidad' => ['pago', 'usuario']
            ]);

        $res = $this->servicio->obtenerFiltros(self::TENANT_ID);

        $this->assertSame(['CREAR_USUARIO', 'REGISTRAR_PAGO'], $res['acciones']);
        $this->assertSame(['pago', 'usuario'], $res['tipos_entidad']);
    }
}

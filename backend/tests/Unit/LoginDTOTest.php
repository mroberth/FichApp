<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\ExcepcionApi;
use App\DTOs\LoginDTO;
use PHPUnit\Framework\TestCase;

final class LoginDTOTest extends TestCase
{
    public function testInstanciacionValidaDesdePeticion(): void
    {
        $payload = [
            'nombre_usuario' => ' Admin_Principal ',
            'clave' => 'MiClaveSegura123*'
        ];

        $dto = LoginDTO::desdePeticion($payload);

        $this->assertSame('admin_principal', $dto->nombreUsuario);
        $this->assertSame('MiClaveSegura123*', $dto->clave);
    }

    public function testFaltaUsuarioLanzaExcepcion(): void
    {
        $this->expectException(ExcepcionApi::class);
        LoginDTO::desdePeticion(['clave' => '123456']);
    }

    public function testFaltaClaveLanzaExcepcion(): void
    {
        $this->expectException(ExcepcionApi::class);
        LoginDTO::desdePeticion(['nombre_usuario' => 'admin']);
    }

    public function testCamposVaciosLanzaExcepcion(): void
    {
        $this->expectException(ExcepcionApi::class);
        LoginDTO::desdePeticion(['nombre_usuario' => '   ', 'clave' => '']);
    }

    public function testUsuarioExcedeLimiteLanzaExcepcion(): void
    {
        $this->expectException(ExcepcionApi::class);
        LoginDTO::desdePeticion([
            'nombre_usuario' => 'este_usuario_tiene_mas_de_veinte_caracteres',
            'clave' => '123456'
        ]);
    }
}

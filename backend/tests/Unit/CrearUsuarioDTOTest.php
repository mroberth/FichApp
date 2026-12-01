<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\CrearUsuarioDTO;
use PHPUnit\Framework\TestCase;

final class CrearUsuarioDTOTest extends TestCase
{
    public function testCreacionExitosaDesdePayloadValido(): void
    {
        $payload = [
            'nombre' => 'Carlos',
            'apellido' => 'Mendoza',
            'tipo_cedula' => 'V',
            'cedula' => '12345678',
            'nombre_usuario' => 'carlos.mendoza',
            'clave' => 'Secret1234',
            'rol' => 'entrenador',
            'correo' => 'carlos@obeliscofc.com',
            'telefono' => '+584121234567'
        ];

        $dto = CrearUsuarioDTO::desdePeticion($payload);

        $this->assertSame('Carlos', $dto->nombre);
        $this->assertSame('Mendoza', $dto->apellido);
        $this->assertSame('V', $dto->tipoCedula);
        $this->assertSame('12345678', $dto->cedula);
        $this->assertSame('carlos.mendoza', $dto->nombreUsuario);
        $this->assertSame('Secret1234', $dto->clave);
        $this->assertSame('entrenador', $dto->rol);
        $this->assertSame('carlos@obeliscofc.com', $dto->correo);
        $this->assertSame('+584121234567', $dto->telefono);
    }

    public function testFallaSiClaveEsMenorDeOchoCaracteres(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        CrearUsuarioDTO::desdePeticion([
            'nombre' => 'Carlos',
            'apellido' => 'Mendoza',
            'tipo_cedula' => 'V',
            'cedula' => '12345678',
            'nombre_usuario' => 'carlos.mendoza',
            'clave' => '12345',
            'rol' => 'entrenador'
        ]);
    }

    public function testFallaSiRolNoEsPermitido(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        CrearUsuarioDTO::desdePeticion([
            'nombre' => 'Carlos',
            'apellido' => 'Mendoza',
            'tipo_cedula' => 'V',
            'cedula' => '12345678',
            'nombre_usuario' => 'carlos.mendoza',
            'clave' => 'Secret1234',
            'rol' => 'superadmin' // Prohibido
        ]);
    }

    public function testFallaSiCorreoEsInvalido(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        CrearUsuarioDTO::desdePeticion([
            'nombre' => 'Carlos',
            'apellido' => 'Mendoza',
            'tipo_cedula' => 'V',
            'cedula' => '12345678',
            'nombre_usuario' => 'carlos.mendoza',
            'clave' => 'Secret1234',
            'rol' => 'administrador',
            'correo' => 'correo-invalido'
        ]);
    }

    public function testFallaSiNombreUsuarioTieneCaracteresInvalidos(): void
    {
        $this->expectException(ExcepcionApi::class);
        $this->expectExceptionCode(422);

        CrearUsuarioDTO::desdePeticion([
            'nombre' => 'Carlos',
            'apellido' => 'Mendoza',
            'tipo_cedula' => 'V',
            'cedula' => '12345678',
            'nombre_usuario' => 'carlos mendoza$',
            'clave' => 'Secret1234',
            'rol' => 'entrenador'
        ]);
    }
}

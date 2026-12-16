<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\DecimalMath;
use App\Core\ExcepcionApi;
use PHPUnit\Framework\TestCase;

final class DecimalMathTest extends TestCase
{
    public function testSumaCorrecta(): void
    {
        $resultado = DecimalMath::sumar('10.50', '20.25');
        $this->assertSame('30.75', $resultado);
    }

    public function testRestaCorrecta(): void
    {
        $resultado = DecimalMath::restar('100.00', '45.50');
        $this->assertSame('54.50', $resultado);
    }

    public function testMultiplicacionCorrecta(): void
    {
        $resultado = DecimalMath::multiplicar('12.50', '3');
        $this->assertSame('37.50', $resultado);
    }

    public function testDivisionCorrecta(): void
    {
        $resultado = DecimalMath::dividir('100.00', '4');
        $this->assertSame('25.00', $resultado);
    }

    public function testDivisionPorCeroLanzaExcepcion(): void
    {
        $this->expectException(ExcepcionApi::class);
        DecimalMath::dividir('50.00', '0');
    }

    public function testComparaciones(): void
    {
        $this->assertTrue(DecimalMath::esMayor('10.01', '10.00'));
        $this->assertTrue(DecimalMath::esMenor('5.00', '5.01'));
        $this->assertTrue(DecimalMath::esIgual('25.50', '25.50'));
    }
}

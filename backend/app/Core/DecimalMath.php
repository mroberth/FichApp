<?php

declare(strict_types=1);

namespace App\Core;

final class DecimalMath
{
    public const ESCALA_MONETARIA = 2;
    public const ESCALA_TASA = 8;

    public static function sumar(string $a, string $b, int $escala = self::ESCALA_MONETARIA): string
    {
        return bcadd(self::sanitizar($a), self::sanitizar($b), $escala);
    }

    public static function restar(string $a, string $b, int $escala = self::ESCALA_MONETARIA): string
    {
        return bcsub(self::sanitizar($a), self::sanitizar($b), $escala);
    }

    public static function multiplicar(string $a, string $b, int $escala = self::ESCALA_MONETARIA): string
    {
        return bcmul(self::sanitizar($a), self::sanitizar($b), $escala);
    }

    public static function dividir(string $a, string $b, int $escala = self::ESCALA_MONETARIA): string
    {
        $divisor = self::sanitizar($b);
        if (bccomp($divisor, '0', $escala) === 0) {
            throw new ExcepcionApi(
                'División entre cero no permitida en cálculo aritmético.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return bcdiv(self::sanitizar($a), $divisor, $escala);
    }

    public static function comparar(string $a, string $b, int $escala = self::ESCALA_MONETARIA): int
    {
        return bccomp(self::sanitizar($a), self::sanitizar($b), $escala);
    }

    public static function esMayor(string $a, string $b, int $escala = self::ESCALA_MONETARIA): bool
    {
        return self::comparar($a, $b, $escala) > 0;
    }

    public static function esMayorOIgual(string $a, string $b, int $escala = self::ESCALA_MONETARIA): bool
    {
        return self::comparar($a, $b, $escala) >= 0;
    }

    public static function esMenor(string $a, string $b, int $escala = self::ESCALA_MONETARIA): bool
    {
        return self::comparar($a, $b, $escala) < 0;
    }

    public static function esMenorOIgual(string $a, string $b, int $escala = self::ESCALA_MONETARIA): bool
    {
        return self::comparar($a, $b, $escala) <= 0;
    }

    public static function esIgual(string $a, string $b, int $escala = self::ESCALA_MONETARIA): bool
    {
        return self::comparar($a, $b, $escala) === 0;
    }

    public static function redondear(string $valor, int $escala = self::ESCALA_MONETARIA): string
    {
        return bcround(self::sanitizar($valor), $escala);
    }

    private static function sanitizar(string $valor): string
    {
        $limpio = trim($valor);
        if ($limpio === '') {
            return '0';
        }

        // Si tiene formato con comas en lugar de puntos decimales
        $limpio = str_replace(',', '.', $limpio);

        if (!is_numeric($limpio)) {
            throw new ExcepcionApi(
                "Valor numérico inválido para cálculo contable: {$valor}",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return $limpio;
    }
}

<?php

declare(strict_types=1);

namespace App\Core;

final class ContextoTenant
{
    private static ?string $idAcademia = null;

    public static function establecer(?string $idAcademia): void
    {
        self::$idAcademia = $idAcademia;
    }

    public static function obtener(): ?string
    {
        return self::$idAcademia;
    }

    public static function limpiar(): void
    {
        self::$idAcademia = null;
    }
}

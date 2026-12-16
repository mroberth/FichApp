<?php

declare(strict_types=1);

namespace App\Core;

final class Auth
{
    private static ?array $usuario = null;

    public static function establecerUsuario(array $usuario): void
    {
        self::$usuario = $usuario;
    }

    public static function obtenerUsuario(): ?array
    {
        return self::$usuario;
    }

    public static function id(): ?string
    {
        return self::$usuario['id'] ?? null;
    }

    public static function idAcademia(): ?string
    {
        return self::$usuario['id_academia'] ?? null;
    }

    public static function rol(): ?string
    {
        return self::$usuario['rol'] ?? self::$usuario['rol_codigo'] ?? null;
    }

    public static function esSuperadmin(): bool
    {
        return self::rol() === 'superadmin';
    }

    public static function limpiar(): void
    {
        self::$usuario = null;
    }
}

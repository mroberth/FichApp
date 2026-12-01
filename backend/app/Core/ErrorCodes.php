<?php

declare(strict_types=1);

namespace App\Core;

final class ErrorCodes
{
    // Autenticación y Autorización (401, 403, 429)
    public const CREDENCIALES_INVALIDAS = 'CREDENCIALES_INVALIDAS';
    public const TOKEN_NO_SUMINISTRADO = 'TOKEN_NO_SUMINISTRADO';
    public const TOKEN_INVALIDO_O_EXPIRADO = 'TOKEN_INVALIDO_O_EXPIRADO';
    public const USUARIO_INACTIVO = 'USUARIO_INACTIVO';
    public const CUENTA_BLOQUEADA_TEMPORALMENTE = 'CUENTA_BLOQUEADA_TEMPORALMENTE';
    public const ACCESO_DENEGADO = 'ACCESO_DENEGADO';
    public const TENANT_INVALIDO = 'TENANT_INVALIDO';

    // Validación y Petición (400, 422)
    public const DATOS_INVALIDOS = 'DATOS_INVALIDOS';
    public const FORMATO_PETICION_INVALIDO = 'FORMATO_PETICION_INVALIDO';
    public const RECURSO_NO_ENCONTRADO = 'RECURSO_NO_ENCONTRADO';
    public const CONFLICTO_REGISTRO = 'CONFLICTO_REGISTRO';
    public const LIMITE_PETICIONES_EXCEDIDO = 'LIMITE_PETICIONES_EXCEDIDO';

    // Servidor / Interno (500)
    public const ERROR_INTERNO_SERVIDOR = 'ERROR_INTERNO_SERVIDOR';
    public const ERROR_BASE_DATOS = 'ERROR_BASE_DATOS';
}

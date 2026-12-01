<?php

declare(strict_types=1);

namespace App\Middlewares;

use App\Core\Auth;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final class AdminMiddleware
{
    public function manejar(array &$peticion): void
    {
        $rol = Auth::rol();

        if ($rol !== 'administrador' && $rol !== 'superadmin') {
            throw new ExcepcionApi(
                'Acceso denegado: se requieren permisos de administración para esta operación.',
                ErrorCodes::ACCESO_DENEGADO,
                403
            );
        }
    }
}

<?php

declare(strict_types=1);

namespace App\Middlewares;

use App\Core\Auth;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final class SuperadminMiddleware
{
    public function manejar(array &$peticion): void
    {
        if (!Auth::esSuperadmin()) {
            throw new ExcepcionApi(
                'Acceso denegado: esta operación es exclusiva del superadministrador de la plataforma.',
                ErrorCodes::ACCESO_DENEGADO,
                403
            );
        }
    }
}

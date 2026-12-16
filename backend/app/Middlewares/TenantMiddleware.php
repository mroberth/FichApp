<?php

declare(strict_types=1);

namespace App\Middlewares;

use App\Core\Auth;
use App\Core\ContextoTenant;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final class TenantMiddleware
{
    public function manejar(array &$peticion): void
    {
        $idAcademia = ContextoTenant::obtener();

        if ($idAcademia === null && !Auth::esSuperadmin()) {
            throw new ExcepcionApi(
                'Acceso denegado: se requiere contexto de academia para esta operación.',
                ErrorCodes::ACCESO_DENEGADO,
                403
            );
        }
    }
}

<?php

declare(strict_types=1);

namespace App\Middlewares;

use App\Core\Env;

final class CorsMiddleware
{
    public function manejar(array &$peticion): void
    {
        $origenPermitido = (string) Env::obtener('CORS_ALLOWED_ORIGINS', '*');
        $origenPeticion = $_SERVER['HTTP_ORIGIN'] ?? '*';

        if ($origenPermitido === '*') {
            header('Access-Control-Allow-Origin: *');
        } else {
            $origenes = array_map('trim', explode(',', $origenPermitido));
            if (in_array($origenPeticion, $origenes, true)) {
                header("Access-Control-Allow-Origin: {$origenPeticion}");
                header('Vary: Origin');
            }
        }

        header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
        header('Access-Control-Max-Age: 86400');

        if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
            http_response_code(204);
            exit;
        }
    }
}

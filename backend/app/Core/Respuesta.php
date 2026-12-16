<?php

declare(strict_types=1);

namespace App\Core;

final class Respuesta
{
    public static function exito(mixed $datos = null, int $codigoHttp = 200): void
    {
        http_response_code($codigoHttp);
        header('Content-Type: application/json; charset=UTF-8');

        $cuerpo = [
            'exito' => true,
            'datos' => $datos ?? new \stdClass()
        ];

        echo json_encode($cuerpo, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    public static function error(
        string $mensaje,
        string $codigoError,
        int $codigoHttp = 400,
        ?array $detalles = null
    ): void {
        http_response_code($codigoHttp);
        header('Content-Type: application/json; charset=UTF-8');

        $error = [
            'codigo' => $codigoError,
            'mensaje' => $mensaje
        ];

        if ($detalles !== null) {
            $error['detalles'] = $detalles;
        }

        $cuerpo = [
            'exito' => false,
            'error' => $error
        ];

        echo json_encode($cuerpo, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }
}

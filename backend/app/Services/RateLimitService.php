<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Repositories\RateLimitRepository;

final class RateLimitService
{
    public function __construct(private RateLimitRepository $repo) {}

    public function estaBloqueado(string $clave): bool
    {
        $registro = $this->repo->obtener($clave);
        if (!$registro || empty($registro['bloqueado_hasta'])) {
            return false;
        }

        $bloqueadoHasta = strtotime($registro['bloqueado_hasta']);
        if ($bloqueadoHasta > time()) {
            return true;
        }

        return false;
    }

    public function registrarFallo(string $clave, int $maxIntentos = 5, int $minutosBloqueo = 15): void
    {
        $resultado = $this->repo->registrarIntento($clave, minutosVentana: $minutosBloqueo);

        if ((int)$resultado['intentos'] >= $maxIntentos) {
            $this->repo->bloquear($clave, $minutosBloqueo);
        }
    }

    public function limpiar(string $clave): void
    {
        $this->repo->limpiar($clave);
    }

    public function verificarLimiteHttp(string $ip, string $metodo): void
    {
        $esLectura = strtoupper($metodo) === 'GET';
        $maxPeticiones = $esLectura ? 120 : 30; // 120 por minuto en GET, 30 en WRITE
        $clave = sprintf('http:%s:%s', $esLectura ? 'get' : 'write', $ip);

        $registro = $this->repo->registrarIntento($clave, minutosVentana: 1);

        if ((int)$registro['intentos'] > $maxPeticiones) {
            throw new ExcepcionApi(
                'Has excedido el límite de peticiones permitido. Por favor espera un momento.',
                ErrorCodes::LIMITE_PETICIONES_EXCEDIDO,
                429
            );
        }
    }
}

<?php

declare(strict_types=1);

namespace App\Middlewares;

use App\Core\Database;
use App\Repositories\RateLimitRepository;
use App\Services\RateLimitService;

final class RateLimitMiddleware
{
    private RateLimitService $rateLimitService;

    public function __construct()
    {
        $pdo = Database::obtenerInstancia()->obtenerPdo();
        $repo = new RateLimitRepository($pdo);
        $this->rateLimitService = new RateLimitService($repo);
    }

    public function manejar(array &$peticion): void
    {
        $ip = $peticion['ip'] ?? '127.0.0.1';
        $metodo = $peticion['metodo'] ?? 'GET';

        $this->rateLimitService->verificarLimiteHttp($ip, $metodo);
    }
}

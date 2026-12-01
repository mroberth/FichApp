<?php

declare(strict_types=1);

use App\Core\Env;

return [
    'host' => Env::obtener('DB_HOST', '127.0.0.1'),
    'port' => (int) Env::obtener('DB_PORT', 5432),
    'dbname' => Env::obtener('DB_NAME', 'fichapp_db'),
    'user' => Env::obtener('DB_USER', 'postgres'),
    'password' => Env::obtener('DB_PASSWORD', ''),
    'options' => [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ],
];

<?php

declare(strict_types=1);

namespace App\Core;

use PDO;
use PDOException;

class Database
{
    private static ?self $instancia = null;
    private PDO $pdo;

        protected function __construct(){
        $host = env('DB_HOST', '127.0.0.1');
        $port = (int) env('DB_PORT', '5432');
        $dbname = env('DB_NAME', 'fichapp_db');
        $user = env('DB_USER', 'postgres');
        $password = env('DB_PASSWORD', '');

        $dsn = "pgsql:host={$host};port={$port};dbname={$dbname};";

        $opciones = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];

        try {
            $this->pdo = new PDO($dsn, $user, $password, $opciones);
        } catch (PDOException $e) {
            throw new ExcepcionApi(
                'No se pudo establecer conexión con la base de datos.',
                ErrorCodes::ERROR_BASE_DATOS,
                500,
                env('APP_DEBUG') === 'true' ? ['error_db' => $e->getMessage()] : null
            );
        }
    }

    public static function obtenerInstancia(): self
    {
        if (self::$instancia === null) {
            self::$instancia = new self();
        }

        return self::$instancia;
    }

    public function obtenerPdo(): PDO
    {
        return $this->pdo;
    }

    public function iniciarTransaccion(): bool
    {
        return $this->pdo->beginTransaction();
    }

    public function confirmar(): bool
    {
        return $this->pdo->commit();
    }

    public function revertir(): bool
    {
        return $this->pdo->rollBack();
    }

    public function estaEnTransaccion(): bool
    {
        return $this->pdo->inTransaction();
    }

    public function transaccion(callable $callback): mixed
    {
        $this->iniciarTransaccion();

        try {
            $resultado = $callback($this);
            $this->confirmar();
            return $resultado;
        } catch (\Throwable $e) {
            if ($this->estaEnTransaccion()) {
                $this->revertir();
            }
            throw $e;
        }
    }
}

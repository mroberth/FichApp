<?php

declare(strict_types=1);

namespace App\Core;

use Exception;

final class ExcepcionApi extends Exception
{
    public function __construct(
        string $mensaje,
        private string $codigoError,
        private int $codigoHttp = 400,
        private ?array $detalles = null
    ) {
        parent::__construct($mensaje, $codigoHttp);
    }

    public function obtenerCodigoError(): string
    {
        return $this->codigoError;
    }

    public function obtenerCodigoHttp(): int
    {
        return $this->codigoHttp;
    }

    public function obtenerDetalles(): ?array
    {
        return $this->detalles;
    }
}

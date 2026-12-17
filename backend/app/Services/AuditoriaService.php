<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ConsultarAuditoriaDTO;
use App\Repositories\AuditoriaRepository;

final class AuditoriaService
{
    public function __construct(
        private AuditoriaRepository $auditoriaRepo
    ) {}

    public function listarRegistros(string $idAcademia, ConsultarAuditoriaDTO $dto): array
    {
        $registros = $this->auditoriaRepo->listarPorAcademia(
            $idAcademia,
            $dto->accion,
            $dto->tipoEntidad,
            $dto->idUsuario,
            $dto->fechaDesde,
            $dto->fechaHasta,
            $dto->termino,
            $dto->limite,
            $dto->offset
        );

        $total = $this->auditoriaRepo->contarPorAcademia(
            $idAcademia,
            $dto->accion,
            $dto->tipoEntidad,
            $dto->idUsuario,
            $dto->fechaDesde,
            $dto->fechaHasta,
            $dto->termino
        );

        return [
            'total' => $total,
            'limite' => $dto->limite,
            'offset' => $dto->offset,
            'registros' => $registros
        ];
    }

    public function obtenerDetalle(string $id, string $idAcademia): array
    {
        $registro = $this->auditoriaRepo->buscarPorIdYAcademia($id, $idAcademia);
        if (!$registro) {
            throw new ExcepcionApi(
                'El registro de auditoría solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        return $registro;
    }

    public function obtenerFiltros(string $idAcademia): array
    {
        return $this->auditoriaRepo->listarFiltrosDisponibles($idAcademia);
    }
}

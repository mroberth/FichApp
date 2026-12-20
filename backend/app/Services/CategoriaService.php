<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarCategoriaDTO;
use App\DTOs\CambiarEstadoCategoriaDTO;
use App\DTOs\CrearCategoriaDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\CategoriaRepository;

final class CategoriaService
{
    public function __construct(
        private CategoriaRepository $categoriaRepo,
        private AuditoriaRepository $auditoriaRepo,
        private Database $db
    ) {}

    public function listar(string $idAcademia, ?string $modalidad = null, ?string $estado = null): array
    {
        return $this->categoriaRepo->listarPorAcademia($idAcademia, $modalidad, $estado);
    }

    public function obtenerPorId(string $id, string $idAcademia): array
    {
        $categoria = $this->categoriaRepo->buscarPorIdYAcademia($id, $idAcademia);

        if (!$categoria) {
            throw new ExcepcionApi(
                'La categoría solicitada no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        return $categoria;
    }

    public function crear(CrearCategoriaDTO $dto, string $idAcademia, string $idUsuarioEjecutor): array
    {
        $existente = $this->categoriaRepo->buscarPorNombreModalidadYAcademia(
            $dto->nombre,
            $dto->modalidad,
            $idAcademia
        );

        if ($existente !== null) {
            throw new ExcepcionApi(
                "Ya existe una categoría con el nombre '{$dto->nombre}' para la modalidad '{$dto->modalidad}' en la academia.",
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $nuevaCategoria = $this->categoriaRepo->crear([
                'id_academia' => $idAcademia,
                'nombre' => $dto->nombre,
                'modalidad' => $dto->modalidad,
                'anio_base' => $dto->anioBase,
                'estado' => $dto->estado
            ]);

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idUsuarioEjecutor,
                accion: 'CATEGORIA_CREADA',
                tipoEntidad: 'categoria',
                idEntidad: $nuevaCategoria['id'],
                metadatos: [
                    'nombre' => $dto->nombre,
                    'modalidad' => $dto->modalidad,
                    'anio_base' => $dto->anioBase,
                    'estado' => $dto->estado
                ]
            );

            $pdo->commit();
            $nuevaCategoria['total_equipos'] = 0;
            return $nuevaCategoria;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function actualizar(
        string $id,
        ActualizarCategoriaDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $existente = $this->categoriaRepo->buscarPorIdYAcademia($id, $idAcademia);
        if (!$existente) {
            throw new ExcepcionApi(
                'La categoría a actualizar no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $duplicado = $this->categoriaRepo->buscarPorNombreModalidadYAcademia(
            $dto->nombre,
            $dto->modalidad,
            $idAcademia,
            $id
        );

        if ($duplicado !== null) {
            throw new ExcepcionApi(
                "Ya existe otra categoría con el nombre '{$dto->nombre}' para la modalidad '{$dto->modalidad}' en la academia.",
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $anioBaseExistente = $existente['anio_base'] !== null ? (int)$existente['anio_base'] : null;
        $cambioNombreOAnio = strcasecmp(trim($dto->nombre), trim((string)$existente['nombre'])) !== 0
            || $dto->anioBase !== $anioBaseExistente;

        if ($cambioNombreOAnio) {
            CrearCategoriaDTO::validarCoherenciaSubYAnioBase($dto->nombre, $dto->anioBase);
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $categoriaActualizada = $this->categoriaRepo->actualizar($id, $idAcademia, [
                'nombre' => $dto->nombre,
                'modalidad' => $dto->modalidad,
                'anio_base' => $dto->anioBase
            ]);

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idUsuarioEjecutor,
                accion: 'CATEGORIA_ACTUALIZADA',
                tipoEntidad: 'categoria',
                idEntidad: $id,
                metadatos: [
                    'anterior' => [
                        'nombre' => $existente['nombre'],
                        'modalidad' => $existente['modalidad'],
                        'anio_base' => $existente['anio_base']
                    ],
                    'nuevo' => [
                        'nombre' => $dto->nombre,
                        'modalidad' => $dto->modalidad,
                        'anio_base' => $dto->anioBase
                    ]
                ]
            );

            $pdo->commit();
            $categoriaActualizada['total_equipos'] = $existente['total_equipos'];
            return $categoriaActualizada;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function cambiarEstado(
        string $id,
        CambiarEstadoCategoriaDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $existente = $this->categoriaRepo->buscarPorIdYAcademia($id, $idAcademia);
        if (!$existente) {
            throw new ExcepcionApi(
                'La categoría no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($existente['estado'] === $dto->estado) {
            return $existente;
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $categoriaActualizada = $this->categoriaRepo->cambiarEstado($id, $idAcademia, $dto->estado);

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idUsuarioEjecutor,
                accion: 'CATEGORIA_ESTADO_CAMBIADO',
                tipoEntidad: 'categoria',
                idEntidad: $id,
                metadatos: [
                    'estado_anterior' => $existente['estado'],
                    'nuevo_estado' => $dto->estado
                ]
            );

            $pdo->commit();
            $categoriaActualizada['total_equipos'] = $existente['total_equipos'];
            return $categoriaActualizada;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}

<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarEquipoDTO;
use App\DTOs\CambiarEstadoEquipoDTO;
use App\DTOs\CrearEquipoDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\CategoriaRepository;
use App\Repositories\EquipoRepository;

final class EquipoService
{
    public function __construct(
        private EquipoRepository $equipoRepo,
        private CategoriaRepository $categoriaRepo,
        private AuditoriaRepository $auditoriaRepo,
        private Database $db
    ) {}

    public function listar(
        string $idAcademia,
        ?string $idCategoria = null,
        ?string $genero = null,
        ?string $estado = null
    ): array {
        return $this->equipoRepo->listarPorAcademia($idAcademia, $idCategoria, $genero, $estado);
    }

    public function obtenerPorId(string $id, string $idAcademia): array
    {
        $equipo = $this->equipoRepo->buscarPorIdYAcademia($id, $idAcademia);

        if (!$equipo) {
            throw new ExcepcionApi(
                'El equipo solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        return $equipo;
    }

    public function crear(CrearEquipoDTO $dto, string $idAcademia, string $idUsuarioEjecutor): array
    {
        $categoria = $this->categoriaRepo->buscarPorIdYAcademia($dto->idCategoria, $idAcademia);
        if (!$categoria) {
            throw new ExcepcionApi(
                'La categoría indicada no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($categoria['estado'] !== 'activo') {
            throw new ExcepcionApi(
                'No se pueden crear equipos dentro de una categoría inactiva.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $duplicado = $this->equipoRepo->buscarPorNombreCategoriaYAcademia(
            $dto->nombre,
            $dto->idCategoria,
            $idAcademia
        );

        if ($duplicado !== null) {
            throw new ExcepcionApi(
                "Ya existe un equipo con el nombre '{$dto->nombre}' en esta categoría.",
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $nuevoEquipo = $this->equipoRepo->crear([
                'id_academia' => $idAcademia,
                'id_categoria' => $dto->idCategoria,
                'nombre' => $dto->nombre,
                'genero' => $dto->genero,
                'estado' => $dto->estado
            ]);

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idUsuarioEjecutor,
                accion: 'EQUIPO_CREADO',
                tipoEntidad: 'equipo',
                idEntidad: $nuevoEquipo['id'],
                metadatos: [
                    'nombre' => $dto->nombre,
                    'id_categoria' => $dto->idCategoria,
                    'categoria_nombre' => $categoria['nombre'],
                    'genero' => $dto->genero,
                    'estado' => $dto->estado
                ]
            );

            $pdo->commit();

            $nuevoEquipo['categoria_nombre'] = $categoria['nombre'];
            $nuevoEquipo['categoria_modalidad'] = $categoria['modalidad'];
            $nuevoEquipo['categoria_anio_base'] = $categoria['anio_base'];

            return $nuevoEquipo;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function actualizar(
        string $id,
        ActualizarEquipoDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $existente = $this->equipoRepo->buscarPorIdYAcademia($id, $idAcademia);
        if (!$existente) {
            throw new ExcepcionApi(
                'El equipo a actualizar no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $categoria = $this->categoriaRepo->buscarPorIdYAcademia($dto->idCategoria, $idAcademia);
        if (!$categoria) {
            throw new ExcepcionApi(
                'La categoría especificada no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $duplicado = $this->equipoRepo->buscarPorNombreCategoriaYAcademia(
            $dto->nombre,
            $dto->idCategoria,
            $idAcademia,
            $id
        );

        if ($duplicado !== null) {
            throw new ExcepcionApi(
                "Ya existe otro equipo con el nombre '{$dto->nombre}' en la categoría seleccionada.",
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $equipoActualizado = $this->equipoRepo->actualizar($id, $idAcademia, [
                'id_categoria' => $dto->idCategoria,
                'nombre' => $dto->nombre,
                'genero' => $dto->genero
            ]);

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idUsuarioEjecutor,
                accion: 'EQUIPO_ACTUALIZADO',
                tipoEntidad: 'equipo',
                idEntidad: $id,
                metadatos: [
                    'anterior' => [
                        'nombre' => $existente['nombre'],
                        'id_categoria' => $existente['id_categoria'],
                        'genero' => $existente['genero']
                    ],
                    'nuevo' => [
                        'nombre' => $dto->nombre,
                        'id_categoria' => $dto->idCategoria,
                        'genero' => $dto->genero
                    ]
                ]
            );

            $pdo->commit();

            $equipoActualizado['categoria_nombre'] = $categoria['nombre'];
            $equipoActualizado['categoria_modalidad'] = $categoria['modalidad'];
            $equipoActualizado['categoria_anio_base'] = $categoria['anio_base'];

            return $equipoActualizado;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function cambiarEstado(
        string $id,
        CambiarEstadoEquipoDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $existente = $this->equipoRepo->buscarPorIdYAcademia($id, $idAcademia);
        if (!$existente) {
            throw new ExcepcionApi(
                'El equipo no existe en esta academia.',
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
            $equipoActualizado = $this->equipoRepo->cambiarEstado($id, $idAcademia, $dto->estado);

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idUsuarioEjecutor,
                accion: 'EQUIPO_ESTADO_CAMBIADO',
                tipoEntidad: 'equipo',
                idEntidad: $id,
                metadatos: [
                    'estado_anterior' => $existente['estado'],
                    'nuevo_estado' => $dto->estado
                ]
            );

            $pdo->commit();

            $equipoActualizado['categoria_nombre'] = $existente['categoria_nombre'];
            $equipoActualizado['categoria_modalidad'] = $existente['categoria_modalidad'];
            $equipoActualizado['categoria_anio_base'] = $existente['categoria_anio_base'];

            return $equipoActualizado;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}

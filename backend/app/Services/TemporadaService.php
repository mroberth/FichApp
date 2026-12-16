<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarTemporadaDTO;
use App\DTOs\CrearTemporadaDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\TemporadaRepository;

final class TemporadaService
{
    public function __construct(
        private TemporadaRepository $temporadaRepo,
        private AuditoriaRepository $auditoriaRepo,
        private Database $db
    ) {}

    public function listar(string $idAcademia, ?bool $soloActiva = null): array
    {
        return $this->temporadaRepo->listarPorAcademia($idAcademia, $soloActiva);
    }

    public function obtenerActiva(string $idAcademia): ?array
    {
        return $this->temporadaRepo->buscarActivaPorAcademia($idAcademia);
    }

    public function obtenerPorId(string $id, string $idAcademia): array
    {
        $temporada = $this->temporadaRepo->buscarPorIdYAcademia($id, $idAcademia);

        if (!$temporada) {
            throw new ExcepcionApi(
                'La temporada solicitada no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        return $temporada;
    }

    public function crear(CrearTemporadaDTO $dto, string $idAcademia, string $idUsuarioEjecutor): array
    {
        if ($this->temporadaRepo->buscarPorNombreYAcademia($dto->nombre, $idAcademia) !== null) {
            throw new ExcepcionApi(
                'Ya existe una temporada registrada con este nombre en la academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            if ($dto->esActiva) {
                $this->temporadaRepo->desactivarTodas($idAcademia);
            }

            $nuevaTemporada = $this->temporadaRepo->crear([
                'id_academia' => $idAcademia,
                'nombre' => $dto->nombre,
                'anio' => $dto->anio,
                'periodo' => $dto->periodo,
                'es_activa' => $dto->esActiva,
                'fecha_inicio' => $dto->fechaInicio,
                'fecha_fin' => $dto->fechaFin
            ]);

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idUsuarioEjecutor,
                accion: 'TEMPORADA_CREADA',
                tipoEntidad: 'temporada',
                idEntidad: $nuevaTemporada['id'],
                metadatos: [
                    'nombre' => $dto->nombre,
                    'anio' => $dto->anio,
                    'periodo' => $dto->periodo,
                    'es_activa' => $dto->esActiva,
                    'fecha_inicio' => $dto->fechaInicio,
                    'fecha_fin' => $dto->fechaFin
                ]
            );

            $pdo->commit();
            return $nuevaTemporada;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function actualizar(
        string $id,
        ActualizarTemporadaDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $existente = $this->temporadaRepo->buscarPorIdYAcademia($id, $idAcademia);
        if (!$existente) {
            throw new ExcepcionApi(
                'La temporada a actualizar no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $duplicado = $this->temporadaRepo->buscarPorNombreYAcademia($dto->nombre, $idAcademia, $id);
        if ($duplicado !== null) {
            throw new ExcepcionApi(
                'Ya existe otra temporada con este nombre en la academia.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $temporadaActualizada = $this->temporadaRepo->actualizar($id, $idAcademia, [
                'nombre' => $dto->nombre,
                'anio' => $dto->anio,
                'periodo' => $dto->periodo,
                'fecha_inicio' => $dto->fechaInicio,
                'fecha_fin' => $dto->fechaFin
            ]);

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idUsuarioEjecutor,
                accion: 'TEMPORADA_ACTUALIZADA',
                tipoEntidad: 'temporada',
                idEntidad: $id,
                metadatos: [
                    'anterior' => [
                        'nombre' => $existente['nombre'],
                        'anio' => $existente['anio'],
                        'periodo' => $existente['periodo'],
                        'fecha_inicio' => $existente['fecha_inicio'],
                        'fecha_fin' => $existente['fecha_fin']
                    ],
                    'nuevo' => [
                        'nombre' => $dto->nombre,
                        'anio' => $dto->anio,
                        'periodo' => $dto->periodo,
                        'fecha_inicio' => $dto->fechaInicio,
                        'fecha_fin' => $dto->fechaFin
                    ]
                ]
            );

            $pdo->commit();
            return $temporadaActualizada;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function activar(string $id, string $idAcademia, string $idUsuarioEjecutor): array
    {
        $existente = $this->temporadaRepo->buscarPorIdYAcademia($id, $idAcademia);
        if (!$existente) {
            throw new ExcepcionApi(
                'La temporada a activar no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($existente['es_activa']) {
            return $existente;
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $this->temporadaRepo->desactivarTodas($idAcademia);
            $temporadaActivada = $this->temporadaRepo->activar($id, $idAcademia);

            $this->auditoriaRepo->registrar(
                idAcademia: $idAcademia,
                idUsuario: $idUsuarioEjecutor,
                accion: 'TEMPORADA_ACTIVADA',
                tipoEntidad: 'temporada',
                idEntidad: $id,
                metadatos: [
                    'nombre' => $existente['nombre'],
                    'anio' => $existente['anio']
                ]
            );

            $pdo->commit();
            return $temporadaActivada;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}

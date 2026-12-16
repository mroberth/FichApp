<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Auth;
use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\CrearSesionAsistenciaDTO;
use App\DTOs\GuardarRegistrosAsistenciaDTO;
use App\DTOs\SincronizarAsistenciaLoteDTO;
use App\Repositories\AsignacionEntrenadorRepository;
use App\Repositories\AuditoriaRepository;
use App\Repositories\EquipoRepository;
use App\Repositories\JugadorRepository;
use App\Repositories\RegistroAsistenciaRepository;
use App\Repositories\SesionAsistenciaRepository;
use App\Repositories\TemporadaRepository;

/**
 * Servicio de negocio para Operación en Cancha — Asistencia Offline-First (RF-ASI-01 a RF-ASI-03).
 */
class AsistenciaService
{
    public function __construct(
        private readonly SesionAsistenciaRepository $sesionRepo,
        private readonly RegistroAsistenciaRepository $registroRepo,
        private readonly EquipoRepository $equipoRepo,
        private readonly TemporadaRepository $temporadaRepo,
        private readonly JugadorRepository $jugadorRepo,
        private readonly AsignacionEntrenadorRepository $asignacionEntrenadorRepo,
        private readonly AuditoriaRepository $auditoriaRepo,
    ) {
    }

    public function listarSesiones(array $filtros = []): array
    {
        $idAcademia = ContextoTenant::idAcademia();
        if ($idAcademia === null) {
            throw new ExcepcionApi('Contexto de academia requerido.', ErrorCodes::NO_AUTORIZADO, 403);
        }

        if (empty($filtros['id_temporada'])) {
            $temporadaActiva = $this->temporadaRepo->obtenerActiva($idAcademia);
            if ($temporadaActiva !== null) {
                $filtros['id_temporada'] = $temporadaActiva['id'];
            }
        }

        $idEntrenadorRestringido = Auth::rol() === 'entrenador' ? Auth::idUsuario() : null;

        return $this->sesionRepo->listar($idAcademia, $filtros, $idEntrenadorRestringido);
    }

    public function obtenerDetalleSesion(string $idSesion): array
    {
        $idAcademia = ContextoTenant::idAcademia();
        if ($idAcademia === null) {
            throw new ExcepcionApi('Contexto de academia requerido.', ErrorCodes::NO_AUTORIZADO, 403);
        }

        $sesion = $this->sesionRepo->obtenerPorId($idAcademia, $idSesion);
        if ($sesion === null) {
            throw new ExcepcionApi('Sesión de asistencia no encontrada.', ErrorCodes::NO_ENCONTRADO, 404);
        }

        $this->verificarPermisoEntrenador($idAcademia, $sesion['id_equipo'], $sesion['id_temporada']);

        $registros = $this->registroRepo->listarPorSesion($idAcademia, $idSesion);

        return [
            'sesion' => $sesion,
            'registros' => $registros,
        ];
    }

    public function crearSesion(CrearSesionAsistenciaDTO $dto): array
    {
        $idAcademia = ContextoTenant::idAcademia();
        $idUsuario = Auth::idUsuario();
        if ($idAcademia === null || $idUsuario === null) {
            throw new ExcepcionApi('Contexto autenticado requerido.', ErrorCodes::NO_AUTORIZADO, 403);
        }

        $equipo = $this->equipoRepo->obtenerPorId($idAcademia, $dto->idEquipo);
        if ($equipo === null || ($equipo['estado'] ?? '') !== 'activo') {
            throw new ExcepcionApi('El equipo no existe o no está activo en la academia.', ErrorCodes::NO_ENCONTRADO, 404);
        }

        $idTemporada = $dto->idTemporada;
        if ($idTemporada === null) {
            $temporadaActiva = $this->temporadaRepo->obtenerActiva($idAcademia);
            if ($temporadaActiva === null) {
                throw new ExcepcionApi('No existe una temporada activa en la academia.', ErrorCodes::VALIDACION_FALLIDA, 422);
            }
            $idTemporada = $temporadaActiva['id'];
        } else {
            $temporada = $this->temporadaRepo->obtenerPorId($idAcademia, $idTemporada);
            if ($temporada === null) {
                throw new ExcepcionApi('La temporada especificada no existe en la academia.', ErrorCodes::NO_ENCONTRADO, 404);
            }
        }

        $this->verificarPermisoEntrenador($idAcademia, $dto->idEquipo, $idTemporada);

        $existente = $this->sesionRepo->obtenerPorEquipoYFecha($idAcademia, $dto->idEquipo, $dto->fecha);
        if ($existente !== null) {
            throw new ExcepcionApi(
                'Ya existe una sesión de asistencia registrada para este equipo en la fecha indicada.',
                ErrorCodes::CONFLICTO,
                409
            );
        }

        Database::beginTransaction();
        try {
            $sesion = $this->sesionRepo->crear([
                'id' => $dto->id,
                'id_academia' => $idAcademia,
                'id_equipo' => $dto->idEquipo,
                'id_temporada' => $idTemporada,
                'fecha' => $dto->fecha,
                'hora_inicio' => $dto->horaInicio,
                'lugar' => $dto->lugar,
                'observaciones' => $dto->observaciones,
                'id_usuario_creador' => $idUsuario,
            ]);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'APERTURA_SESION_ASISTENCIA',
                'sesion_asistencia',
                $sesion['id'],
                [
                    'id_equipo' => $dto->idEquipo,
                    'id_temporada' => $idTemporada,
                    'fecha' => $dto->fecha,
                ]
            );

            Database::commit();
            return $sesion;
        } catch (\Throwable $e) {
            Database::rollBack();
            throw $e;
        }
    }

    public function guardarRegistros(string $idSesion, GuardarRegistrosAsistenciaDTO $dto): array
    {
        $idAcademia = ContextoTenant::idAcademia();
        $idUsuario = Auth::idUsuario();
        if ($idAcademia === null || $idUsuario === null) {
            throw new ExcepcionApi('Contexto autenticado requerido.', ErrorCodes::NO_AUTORIZADO, 403);
        }

        $sesion = $this->sesionRepo->obtenerPorId($idAcademia, $idSesion);
        if ($sesion === null) {
            throw new ExcepcionApi('Sesión de asistencia no encontrada.', ErrorCodes::NO_ENCONTRADO, 404);
        }

        $this->verificarPermisoEntrenador($idAcademia, $sesion['id_equipo'], $sesion['id_temporada']);

        Database::beginTransaction();
        try {
            $guardados = [];
            foreach ($dto->registros as $item) {
                $jugador = $this->jugadorRepo->obtenerPorId($idAcademia, $item['id_jugador']);
                if ($jugador === null) {
                    throw new ExcepcionApi(
                        "El jugador {$item['id_jugador']} no pertenece a esta academia.",
                        ErrorCodes::NO_ENCONTRADO,
                        404
                    );
                }

                $guardados[] = $this->registroRepo->upsertRegistro([
                    'id' => $item['id'],
                    'id_academia' => $idAcademia,
                    'id_sesion_asistencia' => $idSesion,
                    'id_jugador' => $item['id_jugador'],
                    'estado_asistencia' => $item['estado_asistencia'],
                    'observaciones' => $item['observaciones'],
                ]);
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'PASE_LISTA_ASISTENCIA',
                'sesion_asistencia',
                $idSesion,
                ['cantidad_registros' => count($guardados)]
            );

            Database::commit();
            return $guardados;
        } catch (\Throwable $e) {
            Database::rollBack();
            throw $e;
        }
    }

    /**
     * Sincronización idempotente en lote Offline-First (RF-ASI-03).
     * Procesa cada sesión en su propia transacción para confirmar UUIDs exitosos sin bloquear el lote.
     */
    public function sincronizarLote(SincronizarAsistenciaLoteDTO $dto): array
    {
        $idAcademia = ContextoTenant::idAcademia();
        $idUsuario = Auth::idUsuario();
        if ($idAcademia === null || $idUsuario === null) {
            throw new ExcepcionApi('Contexto autenticado requerido.', ErrorCodes::NO_AUTORIZADO, 403);
        }

        $sincronizadas = [];
        $errores = [];

        foreach ($dto->sesiones as $sesionData) {
            $idCliente = $sesionData['id'];

            try {
                $equipo = $this->equipoRepo->obtenerPorId($idAcademia, $sesionData['id_equipo']);
                if ($equipo === null) {
                    throw new ExcepcionApi('El equipo no pertenece a la academia.', ErrorCodes::NO_ENCONTRADO, 404);
                }

                $idTemporada = $sesionData['id_temporada'];
                if ($idTemporada === null) {
                    $temporadaActiva = $this->temporadaRepo->obtenerActiva($idAcademia);
                    if ($temporadaActiva === null) {
                        throw new ExcepcionApi('No existe temporada activa.', ErrorCodes::VALIDACION_FALLIDA, 422);
                    }
                    $idTemporada = $temporadaActiva['id'];
                }

                $this->verificarPermisoEntrenador($idAcademia, $sesionData['id_equipo'], $idTemporada);

                Database::beginTransaction();

                $sesionPersistida = $this->sesionRepo->upsertSincronizacion([
                    'id' => $idCliente,
                    'id_academia' => $idAcademia,
                    'id_equipo' => $sesionData['id_equipo'],
                    'id_temporada' => $idTemporada,
                    'fecha' => $sesionData['fecha'],
                    'hora_inicio' => $sesionData['hora_inicio'],
                    'lugar' => $sesionData['lugar'],
                    'observaciones' => $sesionData['observaciones'],
                    'id_usuario_creador' => $idUsuario,
                ]);

                $registrosSincronizados = [];
                foreach ($sesionData['registros'] as $reg) {
                    $jugador = $this->jugadorRepo->obtenerPorId($idAcademia, $reg['id_jugador']);
                    if ($jugador === null) {
                        throw new ExcepcionApi(
                            "El jugador {$reg['id_jugador']} no pertenece a la academia.",
                            ErrorCodes::NO_ENCONTRADO,
                            404
                        );
                    }

                    $regPersistido = $this->registroRepo->upsertRegistro([
                        'id' => $reg['id'],
                        'id_academia' => $idAcademia,
                        'id_sesion_asistencia' => $sesionPersistida['id'],
                        'id_jugador' => $reg['id_jugador'],
                        'estado_asistencia' => $reg['estado_asistencia'],
                        'observaciones' => $reg['observaciones'],
                    ]);
                    $registrosSincronizados[] = $regPersistido['id'];
                }

                $this->auditoriaRepo->registrar(
                    $idAcademia,
                    $idUsuario,
                    'SINCRONIZACION_ASISTENCIA_LOTE',
                    'sesion_asistencia',
                    $sesionPersistida['id'],
                    [
                        'id_cliente' => $idCliente,
                        'cantidad_registros' => count($registrosSincronizados),
                    ]
                );

                Database::commit();

                $sincronizadas[] = [
                    'id_cliente' => $idCliente,
                    'id_servidor' => $sesionPersistida['id'],
                    'sincronizado_en' => $sesionPersistida['sincronizado_en'],
                    'registros_sincronizados' => $registrosSincronizados,
                ];
            } catch (ExcepcionApi $e) {
                if (Database::conexion()->inTransaction()) {
                    Database::rollBack();
                }
                $errores[] = [
                    'id_cliente' => $idCliente,
                    'codigo' => $e->obtenerCodigoError(),
                    'mensaje' => $e->getMessage(),
                ];
            } catch (\Throwable $e) {
                if (Database::conexion()->inTransaction()) {
                    Database::rollBack();
                }
                $errores[] = [
                    'id_cliente' => $idCliente,
                    'codigo' => ErrorCodes::ERROR_INTERNO_SERVIDOR,
                    'mensaje' => 'Error al procesar la sesión en el servidor.',
                ];
            }
        }

        return [
            'total_recibidas' => count($dto->sesiones),
            'total_sincronizadas' => count($sincronizadas),
            'total_errores' => count($errores),
            'sincronizadas' => $sincronizadas,
            'errores' => $errores,
        ];
    }

    private function verificarPermisoEntrenador(string $idAcademia, string $idEquipo, string $idTemporada): void
    {
        if (Auth::rol() !== 'entrenador') {
            return;
        }

        $idUsuario = Auth::idUsuario();
        if ($idUsuario === null || !$this->asignacionEntrenadorRepo->estaAsignado($idAcademia, $idUsuario, $idEquipo, $idTemporada)) {
            throw new ExcepcionApi(
                'No tiene autorización para gestionar la asistencia de este equipo.',
                ErrorCodes::NO_AUTORIZADO,
                403
            );
        }
    }
}

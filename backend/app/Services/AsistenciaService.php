<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\CrearSesionAsistenciaDTO;
use App\DTOs\GuardarRegistrosAsistenciaDTO;
use App\DTOs\SincronizarAsistenciaDTO;
use App\Repositories\AsignacionEntrenadorRepository;
use App\Repositories\AsignacionJugadorRepository;
use App\Repositories\AuditoriaRepository;
use App\Repositories\EquipoRepository;
use App\Repositories\RegistroAsistenciaRepository;
use App\Repositories\SesionAsistenciaRepository;
use App\Repositories\TemporadaRepository;

final class AsistenciaService
{
    public function __construct(
        private SesionAsistenciaRepository $sesionRepo,
        private RegistroAsistenciaRepository $registroRepo,
        private EquipoRepository $equipoRepo,
        private TemporadaRepository $temporadaRepo,
        private AsignacionEntrenadorRepository $asigEntrenadorRepo,
        private AsignacionJugadorRepository $asigJugadorRepo,
        private AuditoriaRepository $auditoriaRepo,
        private Database $db
    ) {}

    public function listarSesiones(
        string $idAcademia,
        string $idUsuario,
        string $rol,
        ?string $idEquipo = null,
        ?string $idTemporada = null,
        ?string $fechaDesde = null,
        ?string $fechaHasta = null
    ): array {
        $temporada = $this->resolverTemporada($idAcademia, $idTemporada, false);
        $idTemporadaFiltro = $temporada['id'] ?? null;

        if ($idEquipo !== null && $idEquipo !== '') {
            $this->obtenerEquipoOError($idEquipo, $idAcademia);
            if ($rol === 'entrenador' && $idTemporadaFiltro !== null) {
                $this->verificarAccesoEntrenadorEquipo($idUsuario, $idEquipo, $idTemporadaFiltro, $idAcademia);
            }
        }

        $idEntrenadorFiltro = $rol === 'entrenador' ? $idUsuario : null;

        $sesiones = $this->sesionRepo->listarPorAcademia(
            $idAcademia,
            $idEquipo,
            $idTemporadaFiltro,
            $fechaDesde,
            $fechaHasta,
            $idEntrenadorFiltro
        );

        $resumen = $this->sesionRepo->obtenerResumenPorAcademia(
            $idAcademia,
            $idEquipo,
            $idTemporadaFiltro,
            $fechaDesde,
            $fechaHasta,
            $idEntrenadorFiltro
        );

        return [
            'temporada' => $temporada !== null ? [
                'id' => $temporada['id'],
                'nombre' => $temporada['nombre'],
                'anio' => (int)$temporada['anio'],
                'periodo' => $temporada['periodo']
            ] : null,
            'resumen' => $resumen,
            'total' => count($sesiones),
            'sesiones' => $sesiones
        ];
    }

    public function obtenerSesionDetalle(
        string $idSesion,
        string $idAcademia,
        string $idUsuario,
        string $rol
    ): array {
        $sesion = $this->sesionRepo->buscarPorIdYAcademia($idSesion, $idAcademia);
        if (!$sesion) {
            throw new ExcepcionApi(
                'La sesión de asistencia solicitada no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($rol === 'entrenador') {
            $this->verificarAccesoEntrenadorEquipo(
                $idUsuario,
                $sesion['id_equipo'],
                $sesion['id_temporada'],
                $idAcademia
            );
        }

        $registros = $this->registroRepo->listarPorSesionYAcademia($idSesion, $idAcademia);
        $conteos = $this->calcularConteosRegistros($registros);

        return [
            'sesion' => $sesion,
            'resumen' => $conteos,
            'registros' => $registros
        ];
    }

    public function crearSesion(
        CrearSesionAsistenciaDTO $dto,
        string $idAcademia,
        string $idUsuario,
        string $rol
    ): array {
        $equipo = $this->obtenerEquipoOError($dto->idEquipo, $idAcademia);
        if ($equipo['estado'] !== 'activo') {
            throw new ExcepcionApi(
                'No se pueden abrir sesiones de práctica para un equipo inactivo.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $temporada = $this->resolverTemporada($idAcademia, $dto->idTemporada, true);
        $idTemporada = $temporada['id'];

        if ($rol === 'entrenador') {
            $this->verificarAccesoEntrenadorEquipo($idUsuario, $dto->idEquipo, $idTemporada, $idAcademia);
        }

        $existente = $this->sesionRepo->buscarPorEquipoFechaYAcademia($dto->idEquipo, $dto->fecha, $idAcademia);
        if ($existente !== null) {
            throw new ExcepcionApi(
                "Ya existe una sesión de asistencia registrada para {$equipo['nombre']} en la fecha {$dto->fecha}.",
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        return $this->ejecutarEnTransaccion(function () use (
            $dto,
            $idAcademia,
            $idTemporada,
            $idUsuario,
            $equipo,
            $temporada
        ): array {
            $creada = $this->sesionRepo->crear([
                'id' => $dto->id,
                'id_academia' => $idAcademia,
                'id_equipo' => $dto->idEquipo,
                'id_temporada' => $idTemporada,
                'fecha' => $dto->fecha,
                'hora_inicio' => $dto->horaInicio,
                'lugar' => $dto->lugar,
                'observaciones' => $dto->observaciones,
                'id_usuario_creador' => $idUsuario
            ]);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'CREAR_SESION_ASISTENCIA',
                'sesion_asistencia',
                $creada['id'],
                [
                    'id_equipo' => $dto->idEquipo,
                    'id_temporada' => $idTemporada,
                    'fecha' => $dto->fecha
                ]
            );

            $creada['equipo_nombre'] = $equipo['nombre'];
            $creada['temporada_nombre'] = $temporada['nombre'];

            return $creada;
        });
    }

    public function guardarRegistros(
        string $idSesion,
        GuardarRegistrosAsistenciaDTO $dto,
        string $idAcademia,
        string $idUsuario,
        string $rol
    ): array {
        $sesion = $this->sesionRepo->buscarPorIdYAcademia($idSesion, $idAcademia);
        if (!$sesion) {
            throw new ExcepcionApi(
                'La sesión de asistencia solicitada no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($rol === 'entrenador') {
            $this->verificarAccesoEntrenadorEquipo(
                $idUsuario,
                $sesion['id_equipo'],
                $sesion['id_temporada'],
                $idAcademia
            );
        }

        $this->validarJugadoresEnPlantel(
            $dto->registros,
            $sesion['id_equipo'],
            $sesion['id_temporada'],
            $idAcademia
        );

        return $this->ejecutarEnTransaccion(function () use (
            $idSesion,
            $dto,
            $idAcademia,
            $idUsuario
        ): array {
            $guardados = [];

            foreach ($dto->registros as $registro) {
                $guardados[] = $this->registroRepo->upsertRegistro([
                    'id' => $registro['id'],
                    'id_academia' => $idAcademia,
                    'id_sesion_asistencia' => $idSesion,
                    'id_jugador' => $registro['id_jugador'],
                    'estado_asistencia' => $registro['estado_asistencia'],
                    'observaciones' => $registro['observaciones']
                ]);
            }

            $sincronizadoEn = $this->sesionRepo->marcarSincronizada($idSesion, $idAcademia);
            $conteos = $this->calcularConteosRegistros($guardados);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'GUARDAR_REGISTROS_ASISTENCIA',
                'sesion_asistencia',
                $idSesion,
                [
                    'total_registros' => count($guardados),
                    'asistio' => $conteos['total_asistio'],
                    'no_asistio' => $conteos['total_no_asistio'],
                    'justificado' => $conteos['total_justificado']
                ]
            );

            return [
                'id_sesion' => $idSesion,
                'sincronizado_en' => $sincronizadoEn,
                'resumen' => $conteos,
                'registros' => $guardados
            ];
        });
    }

    public function sincronizarLote(
        SincronizarAsistenciaDTO $dto,
        string $idAcademia,
        string $idUsuario,
        string $rol
    ): array {
        $sincronizadas = [];
        $errores = [];

        foreach ($dto->sesiones as $sesionPayload) {
            $idCliente = $sesionPayload['id'];

            try {
                $resultado = $this->sincronizarSesionIndividual(
                    $sesionPayload,
                    $idAcademia,
                    $idUsuario,
                    $rol
                );
                $sincronizadas[] = $resultado;
            } catch (ExcepcionApi $e) {
                $errores[] = [
                    'id_cliente' => $idCliente,
                    'id_equipo' => $sesionPayload['id_equipo'],
                    'fecha' => $sesionPayload['fecha'],
                    'codigo' => $e->obtenerCodigoError(),
                    'mensaje' => $e->getMessage()
                ];
            }
        }

        return [
            'total_recibidas' => count($dto->sesiones),
            'total_sincronizadas' => count($sincronizadas),
            'total_errores' => count($errores),
            'sincronizado_en' => date('c'),
            'sesiones' => $sincronizadas,
            'errores' => $errores
        ];
    }

    private function sincronizarSesionIndividual(
        array $sesionPayload,
        string $idAcademia,
        string $idUsuario,
        string $rol
    ): array {
        $equipo = $this->obtenerEquipoOError($sesionPayload['id_equipo'], $idAcademia);
        $temporada = $this->resolverTemporada($idAcademia, $sesionPayload['id_temporada'], true);
        $idTemporada = $temporada['id'];

        if ($rol === 'entrenador') {
            $this->verificarAccesoEntrenadorEquipo(
                $idUsuario,
                $sesionPayload['id_equipo'],
                $idTemporada,
                $idAcademia
            );
        }

        if (count($sesionPayload['registros']) > 0) {
            $this->validarJugadoresEnPlantel(
                $sesionPayload['registros'],
                $sesionPayload['id_equipo'],
                $idTemporada,
                $idAcademia
            );
        }

        return $this->ejecutarEnTransaccion(function () use (
            $sesionPayload,
            $idAcademia,
            $idTemporada,
            $idUsuario,
            $equipo
        ): array {
            $idCliente = $sesionPayload['id'];
            $existentePorId = $this->sesionRepo->buscarPorIdYAcademia($idCliente, $idAcademia);
            $existentePorEquipoFecha = $this->sesionRepo->buscarPorEquipoFechaYAcademia(
                $sesionPayload['id_equipo'],
                $sesionPayload['fecha'],
                $idAcademia
            );

            if ($existentePorId !== null) {
                $sesionGuardada = $this->sesionRepo->upsertPorId([
                    'id' => $idCliente,
                    'id_academia' => $idAcademia,
                    'id_equipo' => $sesionPayload['id_equipo'],
                    'id_temporada' => $idTemporada,
                    'fecha' => $sesionPayload['fecha'],
                    'hora_inicio' => $sesionPayload['hora_inicio'],
                    'lugar' => $sesionPayload['lugar'],
                    'observaciones' => $sesionPayload['observaciones'],
                    'id_usuario_creador' => $idUsuario
                ]);
            } elseif ($existentePorEquipoFecha !== null) {
                $sesionGuardada = $this->sesionRepo->actualizarMetadatos(
                    $existentePorEquipoFecha['id'],
                    $idAcademia,
                    [
                        'hora_inicio' => $sesionPayload['hora_inicio'],
                        'lugar' => $sesionPayload['lugar'],
                        'observaciones' => $sesionPayload['observaciones']
                    ]
                ) ?? $existentePorEquipoFecha;
            } else {
                $sesionGuardada = $this->sesionRepo->upsertPorId([
                    'id' => $idCliente,
                    'id_academia' => $idAcademia,
                    'id_equipo' => $sesionPayload['id_equipo'],
                    'id_temporada' => $idTemporada,
                    'fecha' => $sesionPayload['fecha'],
                    'hora_inicio' => $sesionPayload['hora_inicio'],
                    'lugar' => $sesionPayload['lugar'],
                    'observaciones' => $sesionPayload['observaciones'],
                    'id_usuario_creador' => $idUsuario
                ]);
            }

            $idSesionServidor = $sesionGuardada['id'];
            $registrosGuardados = [];

            foreach ($sesionPayload['registros'] as $registro) {
                $registrosGuardados[] = $this->registroRepo->upsertRegistro([
                    'id' => $registro['id'],
                    'id_academia' => $idAcademia,
                    'id_sesion_asistencia' => $idSesionServidor,
                    'id_jugador' => $registro['id_jugador'],
                    'estado_asistencia' => $registro['estado_asistencia'],
                    'observaciones' => $registro['observaciones']
                ]);
            }

            $sincronizadoEn = $this->sesionRepo->marcarSincronizada($idSesionServidor, $idAcademia)
                ?? ($sesionGuardada['sincronizado_en'] ?? date('c'));

            $conteos = $this->calcularConteosRegistros($registrosGuardados);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'SINCRONIZAR_ASISTENCIA_OFFLINE',
                'sesion_asistencia',
                $idSesionServidor,
                [
                    'id_cliente' => $idCliente,
                    'id_equipo' => $sesionPayload['id_equipo'],
                    'equipo_nombre' => $equipo['nombre'],
                    'fecha' => $sesionPayload['fecha'],
                    'total_registros' => count($registrosGuardados),
                    'asistio' => $conteos['total_asistio'],
                    'no_asistio' => $conteos['total_no_asistio'],
                    'justificado' => $conteos['total_justificado']
                ]
            );

            return [
                'id_cliente' => $idCliente,
                'id_servidor' => $idSesionServidor,
                'id_equipo' => $sesionPayload['id_equipo'],
                'fecha' => $sesionPayload['fecha'],
                'total_registros' => count($registrosGuardados),
                'resumen' => $conteos,
                'sincronizado_en' => $sincronizadoEn
            ];
        });
    }

    private function obtenerEquipoOError(string $idEquipo, string $idAcademia): array
    {
        $equipo = $this->equipoRepo->buscarPorIdYAcademia($idEquipo, $idAcademia);
        if (!$equipo) {
            throw new ExcepcionApi(
                'El equipo indicado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        return $equipo;
    }

    private function resolverTemporada(string $idAcademia, ?string $idTemporada, bool $requerir): ?array
    {
        if ($idTemporada !== null && $idTemporada !== '') {
            $temporada = $this->temporadaRepo->buscarPorIdYAcademia($idTemporada, $idAcademia);
            if (!$temporada) {
                throw new ExcepcionApi(
                    'La temporada indicada no existe en esta academia.',
                    ErrorCodes::RECURSO_NO_ENCONTRADO,
                    404
                );
            }
            return $temporada;
        }

        $activa = $this->temporadaRepo->buscarActivaPorAcademia($idAcademia);
        if ($activa === null && $requerir) {
            throw new ExcepcionApi(
                'No existe una temporada activa configurada en la academia.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return $activa;
    }

    private function verificarAccesoEntrenadorEquipo(
        string $idUsuario,
        string $idEquipo,
        string $idTemporada,
        string $idAcademia
    ): void {
        $asignado = $this->asigEntrenadorRepo->estaEntrenadorAsignadoAEquipo(
            $idUsuario,
            $idEquipo,
            $idTemporada,
            $idAcademia
        );

        if (!$asignado) {
            throw new ExcepcionApi(
                'Acceso denegado: no estás asignado al cuerpo técnico de este equipo.',
                ErrorCodes::ACCESO_DENEGADO,
                403
            );
        }
    }

    private function validarJugadoresEnPlantel(
        array $registros,
        string $idEquipo,
        string $idTemporada,
        string $idAcademia
    ): void {
        $plantel = $this->asigJugadorRepo->listarPorEquipoYTemporada($idEquipo, $idTemporada, $idAcademia);
        $idsPermitidos = [];
        foreach ($plantel as $jugador) {
            $idsPermitidos[$jugador['id_jugador']] = true;
        }

        foreach ($registros as $registro) {
            if (!isset($idsPermitidos[$registro['id_jugador']])) {
                throw new ExcepcionApi(
                    'Uno o más atletas enviados no pertenecen al plantel asignado a este equipo en la temporada.',
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        }
    }

    private function calcularConteosRegistros(array $registros): array
    {
        $total = count($registros);
        $asistio = 0;
        $noAsistio = 0;
        $justificado = 0;

        foreach ($registros as $reg) {
            $estado = $reg['estado_asistencia'] ?? '';
            if ($estado === 'asistio') {
                $asistio++;
            } elseif ($estado === 'no_asistio') {
                $noAsistio++;
            } elseif ($estado === 'justificado') {
                $justificado++;
            }
        }

        return [
            'total_registros' => $total,
            'total_asistio' => $asistio,
            'total_no_asistio' => $noAsistio,
            'total_justificado' => $justificado,
            'porcentaje_asistencia' => $total > 0 ? round(($asistio / $total) * 100, 1) : 0.0
        ];
    }

    private function ejecutarEnTransaccion(callable $operacion): mixed
    {
        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $resultado = $operacion();
            $pdo->commit();
            return $resultado;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}

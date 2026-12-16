<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarAsignacionEntrenadorDTO;
use App\DTOs\ActualizarAsignacionJugadorDTO;
use App\DTOs\AsignarEntrenadorEquipoDTO;
use App\DTOs\AsignarJugadorEquipoDTO;
use App\Repositories\AsignacionEntrenadorRepository;
use App\Repositories\AsignacionJugadorRepository;
use App\Repositories\AuditoriaRepository;
use App\Repositories\EquipoRepository;
use App\Repositories\JugadorRepository;
use App\Repositories\TemporadaRepository;
use App\Repositories\UsuarioRepository;

final class AsignacionPlantelService
{
    public function __construct(
        private AsignacionJugadorRepository $asigJugadorRepo,
        private AsignacionEntrenadorRepository $asigEntrenadorRepo,
        private EquipoRepository $equipoRepo,
        private JugadorRepository $jugadorRepo,
        private TemporadaRepository $temporadaRepo,
        private UsuarioRepository $usuarioRepo,
        private AuditoriaRepository $auditoriaRepo,
        private Database $db
    ) {}

    public function listarJugadoresDeEquipo(
        string $idEquipo,
        string $idAcademia,
        string $idUsuarioAutenticado,
        string $rolAutenticado,
        ?string $idTemporada = null
    ): array {
        $equipo = $this->obtenerEquipoOError($idEquipo, $idAcademia);
        $temporada = $this->resolverTemporada($idAcademia, $idTemporada, false);

        if ($temporada === null) {
            return [
                'equipo' => $this->resumenEquipo($equipo),
                'temporada' => null,
                'total' => 0,
                'jugadores' => []
            ];
        }

        $this->verificarAccesoLecturaEquipo(
            $idEquipo,
            $temporada['id'],
            $idAcademia,
            $idUsuarioAutenticado,
            $rolAutenticado
        );

        $jugadores = $this->asigJugadorRepo->listarPorEquipoYTemporada(
            $idEquipo,
            $temporada['id'],
            $idAcademia
        );

        return [
            'equipo' => $this->resumenEquipo($equipo),
            'temporada' => $this->resumenTemporada($temporada),
            'total' => count($jugadores),
            'jugadores' => $jugadores
        ];
    }

    public function listarEquiposDeJugador(
        string $idJugador,
        string $idAcademia,
        string $idUsuarioAutenticado,
        string $rolAutenticado,
        ?string $idTemporada = null,
        bool $todasTemporadas = false
    ): array {
        $jugador = $this->jugadorRepo->buscarPorIdYAcademia($idJugador, $idAcademia);
        if (!$jugador) {
            throw new ExcepcionApi(
                'El atleta solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $temporada = ($todasTemporadas && $idTemporada === null)
            ? null
            : $this->resolverTemporada($idAcademia, $idTemporada, false);

        $idTemporadaFiltro = $temporada['id'] ?? null;

        if (!$todasTemporadas && $idTemporadaFiltro === null) {
            return [
                'jugador' => $this->resumenJugador($jugador),
                'temporada' => null,
                'total' => 0,
                'asignaciones' => []
            ];
        }

        if ($rolAutenticado === 'entrenador') {
            $autorizado = $this->asigEntrenadorRepo->estaJugadorEnEquipoDeEntrenador(
                $idUsuarioAutenticado,
                $idJugador,
                $idAcademia,
                $idTemporadaFiltro
            );

            if (!$autorizado) {
                throw new ExcepcionApi(
                    'Acceso denegado: el atleta no pertenece a ninguno de tus equipos asignados.',
                    ErrorCodes::ACCESO_DENEGADO,
                    403
                );
            }
        }

        $asignaciones = $this->asigJugadorRepo->listarPorJugador(
            $idJugador,
            $idAcademia,
            $idTemporadaFiltro
        );

        return [
            'jugador' => $this->resumenJugador($jugador),
            'temporada' => $temporada !== null ? $this->resumenTemporada($temporada) : null,
            'total' => count($asignaciones),
            'asignaciones' => $asignaciones
        ];
    }

    public function asignarJugador(
        string $idEquipo,
        AsignarJugadorEquipoDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $equipo = $this->obtenerEquipoOError($idEquipo, $idAcademia);
        if ($equipo['estado'] !== 'activo') {
            throw new ExcepcionApi(
                'No se pueden asignar atletas a un equipo inactivo.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $jugador = $this->jugadorRepo->buscarPorIdYAcademia($dto->idJugador, $idAcademia);
        if (!$jugador) {
            throw new ExcepcionApi(
                'El atleta indicado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($jugador['estado'] !== 'activo') {
            throw new ExcepcionApi(
                'Solo se pueden asignar atletas con estado activo a un plantel.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $temporada = $this->resolverTemporada($idAcademia, $dto->idTemporada, true);
        $idTemporada = $temporada['id'];

        $existenteEnEquipo = $this->asigJugadorRepo->buscarPorJugadorEquipoTemporada(
            $dto->idJugador,
            $idEquipo,
            $idTemporada,
            $idAcademia
        );

        if ($existenteEnEquipo !== null) {
            throw new ExcepcionApi(
                'El atleta ya se encuentra asignado a este equipo en la temporada seleccionada.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $baseParaRefuerzo = null;
        if ($dto->tipoAsignacion === 'base') {
            $baseExistente = $this->asigJugadorRepo->buscarAsignacionBasePorJugadorYTemporada(
                $dto->idJugador,
                $idTemporada,
                $idAcademia
            );

            if ($baseExistente !== null) {
                throw new ExcepcionApi(
                    "El atleta ya tiene asignado un equipo base ({$baseExistente['equipo_nombre']}) en esta temporada. Puede asignarlo como 'refuerzo'.",
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }
        } else {
            $baseParaRefuerzo = $this->asigJugadorRepo->buscarAsignacionBasePorJugadorYTemporada(
                $dto->idJugador,
                $idTemporada,
                $idAcademia
            );
        }

        $this->validarElegibilidadEdadYCategoria(
            $jugador,
            $equipo,
            $temporada,
            $dto->tipoAsignacion,
            $baseParaRefuerzo
        );

        if ($dto->dorsal !== null && $this->asigJugadorRepo->existeDorsalEnEquipoYTemporada(
            $dto->dorsal,
            $idEquipo,
            $idTemporada,
            $idAcademia
        )) {
            throw new ExcepcionApi(
                "El dorsal '{$dto->dorsal}' ya se encuentra asignado a otro atleta en este equipo para la temporada.",
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $asignacion = $this->ejecutarEnTransaccion(function () use (
            $idAcademia,
            $idEquipo,
            $idTemporada,
            $dto,
            $idUsuarioEjecutor
        ): array {
            $creada = $this->asigJugadorRepo->crear([
                'id_academia' => $idAcademia,
                'id_jugador' => $dto->idJugador,
                'id_equipo' => $idEquipo,
                'id_temporada' => $idTemporada,
                'tipo_asignacion' => $dto->tipoAsignacion,
                'dorsal' => $dto->dorsal,
                'posicion' => $dto->posicion
            ]);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'ASIGNAR_JUGADOR_EQUIPO',
                'asignacion_jugador_equipo',
                $creada['id'],
                [
                    'id_jugador' => $dto->idJugador,
                    'id_equipo' => $idEquipo,
                    'id_temporada' => $idTemporada,
                    'tipo_asignacion' => $dto->tipoAsignacion,
                    'dorsal' => $dto->dorsal,
                    'posicion' => $dto->posicion
                ]
            );

            return $creada;
        });

        $asignacion['nombre'] = $jugador['nombre'];
        $asignacion['apellido'] = $jugador['apellido'];
        $asignacion['fecha_nacimiento'] = $jugador['fecha_nacimiento'];
        $asignacion['tipo_cedula'] = $jugador['tipo_cedula'];
        $asignacion['cedula'] = $jugador['cedula'];
        $asignacion['genero'] = $jugador['genero'];
        $asignacion['estado'] = $jugador['estado'];
        $asignacion['equipo_nombre'] = $equipo['nombre'];
        $asignacion['temporada_nombre'] = $temporada['nombre'];

        return $asignacion;
    }

    public function actualizarAsignacionJugador(
        string $idEquipo,
        string $idAsignacion,
        ActualizarAsignacionJugadorDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $equipo = $this->obtenerEquipoOError($idEquipo, $idAcademia);

        $actual = $this->asigJugadorRepo->buscarPorIdYEquipoYAcademia($idAsignacion, $idEquipo, $idAcademia);
        if (!$actual) {
            throw new ExcepcionApi(
                'La asignación del atleta en este equipo no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $nuevoTipo = $dto->tieneTipoAsignacion ? (string)$dto->tipoAsignacion : $actual['tipo_asignacion'];
        $nuevoDorsal = $dto->tieneDorsal ? $dto->dorsal : $actual['dorsal'];
        $nuevaPosicion = $dto->tienePosicion ? $dto->posicion : $actual['posicion'];

        if ($nuevoTipo === 'base') {
            $baseExistente = $this->asigJugadorRepo->buscarAsignacionBasePorJugadorYTemporada(
                $actual['id_jugador'],
                $actual['id_temporada'],
                $idAcademia,
                $idAsignacion
            );

            if ($baseExistente !== null) {
                throw new ExcepcionApi(
                    "El atleta ya posee otro equipo base ({$baseExistente['equipo_nombre']}) en esta temporada.",
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }
        } elseif ($dto->tieneTipoAsignacion && $nuevoTipo !== $actual['tipo_asignacion']) {
            $jugador = $this->jugadorRepo->buscarPorIdYAcademia($actual['id_jugador'], $idAcademia);
            $temporada = $this->temporadaRepo->buscarPorIdYAcademia($actual['id_temporada'], $idAcademia);
            $baseParaRefuerzo = $this->asigJugadorRepo->buscarAsignacionBasePorJugadorYTemporada(
                $actual['id_jugador'],
                $actual['id_temporada'],
                $idAcademia,
                $idAsignacion
            );

            if ($jugador !== null && $temporada !== null) {
                $this->validarElegibilidadEdadYCategoria(
                    $jugador,
                    $equipo,
                    $temporada,
                    $nuevoTipo,
                    $baseParaRefuerzo
                );
            }
        }

        if ($nuevoDorsal !== null && $this->asigJugadorRepo->existeDorsalEnEquipoYTemporada(
            $nuevoDorsal,
            $idEquipo,
            $actual['id_temporada'],
            $idAcademia,
            $idAsignacion
        )) {
            throw new ExcepcionApi(
                "El dorsal '{$nuevoDorsal}' ya se encuentra asignado a otro atleta en este equipo para la temporada.",
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        return $this->ejecutarEnTransaccion(function () use (
            $idAsignacion,
            $idEquipo,
            $idAcademia,
            $nuevoTipo,
            $nuevoDorsal,
            $nuevaPosicion,
            $actual,
            $idUsuarioEjecutor
        ): array {
            $actualizada = $this->asigJugadorRepo->actualizar($idAsignacion, $idEquipo, $idAcademia, [
                'tipo_asignacion' => $nuevoTipo,
                'dorsal' => $nuevoDorsal,
                'posicion' => $nuevaPosicion
            ]);

            if (!$actualizada) {
                throw new ExcepcionApi(
                    'No fue posible actualizar la asignación del atleta.',
                    ErrorCodes::ERROR_BASE_DATOS,
                    500
                );
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'ACTUALIZAR_ASIGNACION_JUGADOR',
                'asignacion_jugador_equipo',
                $idAsignacion,
                [
                    'id_jugador' => $actual['id_jugador'],
                    'id_equipo' => $idEquipo,
                    'id_temporada' => $actual['id_temporada'],
                    'anterior' => [
                        'tipo_asignacion' => $actual['tipo_asignacion'],
                        'dorsal' => $actual['dorsal'],
                        'posicion' => $actual['posicion']
                    ],
                    'nuevo' => [
                        'tipo_asignacion' => $nuevoTipo,
                        'dorsal' => $nuevoDorsal,
                        'posicion' => $nuevaPosicion
                    ]
                ]
            );

            return $actualizada;
        });
    }

    public function retirarJugador(
        string $idEquipo,
        string $idAsignacion,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): void {
        $this->obtenerEquipoOError($idEquipo, $idAcademia);

        $actual = $this->asigJugadorRepo->buscarPorIdYEquipoYAcademia($idAsignacion, $idEquipo, $idAcademia);
        if (!$actual) {
            throw new ExcepcionApi(
                'La asignación del atleta en este equipo no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $this->ejecutarEnTransaccion(function () use (
            $idAsignacion,
            $idEquipo,
            $idAcademia,
            $actual,
            $idUsuarioEjecutor
        ): void {
            $eliminado = $this->asigJugadorRepo->eliminar($idAsignacion, $idEquipo, $idAcademia);
            if (!$eliminado) {
                throw new ExcepcionApi(
                    'No fue posible retirar al atleta del plantel.',
                    ErrorCodes::ERROR_BASE_DATOS,
                    500
                );
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'RETIRAR_JUGADOR_EQUIPO',
                'asignacion_jugador_equipo',
                $idAsignacion,
                [
                    'id_jugador' => $actual['id_jugador'],
                    'id_equipo' => $idEquipo,
                    'id_temporada' => $actual['id_temporada'],
                    'tipo_asignacion' => $actual['tipo_asignacion'],
                    'dorsal' => $actual['dorsal']
                ]
            );
        });
    }

    public function listarCuerpoTecnicoDeEquipo(
        string $idEquipo,
        string $idAcademia,
        string $idUsuarioAutenticado,
        string $rolAutenticado,
        ?string $idTemporada = null
    ): array {
        $equipo = $this->obtenerEquipoOError($idEquipo, $idAcademia);
        $temporada = $this->resolverTemporada($idAcademia, $idTemporada, false);

        if ($temporada === null) {
            return [
                'equipo' => $this->resumenEquipo($equipo),
                'temporada' => null,
                'total' => 0,
                'cuerpo_tecnico' => []
            ];
        }

        $this->verificarAccesoLecturaEquipo(
            $idEquipo,
            $temporada['id'],
            $idAcademia,
            $idUsuarioAutenticado,
            $rolAutenticado
        );

        $cuerpoTecnico = $this->asigEntrenadorRepo->listarPorEquipoYTemporada(
            $idEquipo,
            $temporada['id'],
            $idAcademia
        );

        return [
            'equipo' => $this->resumenEquipo($equipo),
            'temporada' => $this->resumenTemporada($temporada),
            'total' => count($cuerpoTecnico),
            'cuerpo_tecnico' => $cuerpoTecnico
        ];
    }

    public function listarEquiposDeEntrenador(
        string $idUsuarioObjetivo,
        string $idAcademia,
        string $idUsuarioAutenticado,
        string $rolAutenticado,
        ?string $idTemporada = null,
        bool $validarRolEntrenador = true
    ): array {
        if ($rolAutenticado === 'entrenador' && $idUsuarioObjetivo !== $idUsuarioAutenticado) {
            throw new ExcepcionApi(
                'Acceso denegado: no tiene permiso para consultar los equipos de otro entrenador.',
                ErrorCodes::ACCESO_DENEGADO,
                403
            );
        }

        $usuario = $this->usuarioRepo->buscarPorIdYAcademia($idUsuarioObjetivo, $idAcademia);
        if (!$usuario) {
            throw new ExcepcionApi(
                'El usuario indicado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($validarRolEntrenador && $usuario['rol_codigo'] !== 'entrenador') {
            throw new ExcepcionApi(
                'El usuario indicado no tiene rol de entrenador.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $temporada = $this->resolverTemporada($idAcademia, $idTemporada, false);
        if ($temporada === null) {
            return [
                'entrenador' => [
                    'id' => $usuario['id'],
                    'nombre' => $usuario['nombre'],
                    'apellido' => $usuario['apellido'],
                    'nombre_usuario' => $usuario['nombre_usuario'],
                    'rol' => $usuario['rol_codigo']
                ],
                'temporada' => null,
                'total' => 0,
                'equipos' => []
            ];
        }

        $equipos = $this->asigEntrenadorRepo->listarEquiposPorEntrenadorYTemporada(
            $idUsuarioObjetivo,
            $temporada['id'],
            $idAcademia
        );

        return [
            'entrenador' => [
                'id' => $usuario['id'],
                'nombre' => $usuario['nombre'],
                'apellido' => $usuario['apellido'],
                'nombre_usuario' => $usuario['nombre_usuario'],
                'rol' => $usuario['rol_codigo']
            ],
            'temporada' => $this->resumenTemporada($temporada),
            'total' => count($equipos),
            'equipos' => $equipos
        ];
    }

    public function asignarEntrenador(
        string $idEquipo,
        AsignarEntrenadorEquipoDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $equipo = $this->obtenerEquipoOError($idEquipo, $idAcademia);
        if ($equipo['estado'] !== 'activo') {
            throw new ExcepcionApi(
                'No se puede asignar cuerpo técnico a un equipo inactivo.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $usuario = $this->usuarioRepo->buscarPorIdYAcademia($dto->idUsuario, $idAcademia);
        if (!$usuario) {
            throw new ExcepcionApi(
                'El usuario indicado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($usuario['rol_codigo'] !== 'entrenador') {
            throw new ExcepcionApi(
                "El usuario seleccionado debe tener el rol 'entrenador'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($usuario['estado'] !== 'activo') {
            throw new ExcepcionApi(
                'Solo se pueden asignar entrenadores con estado activo.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $temporada = $this->resolverTemporada($idAcademia, $dto->idTemporada, true);
        $idTemporada = $temporada['id'];

        $existente = $this->asigEntrenadorRepo->buscarPorUsuarioEquipoTemporada(
            $dto->idUsuario,
            $idEquipo,
            $idTemporada,
            $idAcademia
        );

        if ($existente !== null) {
            throw new ExcepcionApi(
                'El entrenador ya se encuentra asignado al cuerpo técnico de este equipo en la temporada seleccionada.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $asignacion = $this->ejecutarEnTransaccion(function () use (
            $idAcademia,
            $idEquipo,
            $idTemporada,
            $dto,
            $idUsuarioEjecutor
        ): array {
            $creada = $this->asigEntrenadorRepo->crear([
                'id_academia' => $idAcademia,
                'id_usuario' => $dto->idUsuario,
                'id_equipo' => $idEquipo,
                'id_temporada' => $idTemporada,
                'rol_cuerpo_tecnico' => $dto->rolCuerpoTecnico
            ]);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'ASIGNAR_ENTRENADOR_EQUIPO',
                'asignacion_entrenador_equipo',
                $creada['id'],
                [
                    'id_usuario' => $dto->idUsuario,
                    'id_equipo' => $idEquipo,
                    'id_temporada' => $idTemporada,
                    'rol_cuerpo_tecnico' => $dto->rolCuerpoTecnico
                ]
            );

            return $creada;
        });

        $asignacion['nombre'] = $usuario['nombre'];
        $asignacion['apellido'] = $usuario['apellido'];
        $asignacion['nombre_usuario'] = $usuario['nombre_usuario'];
        $asignacion['rol_codigo'] = $usuario['rol_codigo'];
        $asignacion['estado'] = $usuario['estado'];
        $asignacion['equipo_nombre'] = $equipo['nombre'];
        $asignacion['temporada_nombre'] = $temporada['nombre'];

        return $asignacion;
    }

    public function actualizarRolEntrenador(
        string $idEquipo,
        string $idAsignacion,
        ActualizarAsignacionEntrenadorDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $this->obtenerEquipoOError($idEquipo, $idAcademia);

        $actual = $this->asigEntrenadorRepo->buscarPorIdYEquipoYAcademia($idAsignacion, $idEquipo, $idAcademia);
        if (!$actual) {
            throw new ExcepcionApi(
                'La asignación del entrenador en este equipo no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        if ($actual['rol_cuerpo_tecnico'] === $dto->rolCuerpoTecnico) {
            return $actual;
        }

        return $this->ejecutarEnTransaccion(function () use (
            $idAsignacion,
            $idEquipo,
            $idAcademia,
            $dto,
            $actual,
            $idUsuarioEjecutor
        ): array {
            $actualizada = $this->asigEntrenadorRepo->actualizarRol(
                $idAsignacion,
                $idEquipo,
                $idAcademia,
                $dto->rolCuerpoTecnico
            );

            if (!$actualizada) {
                throw new ExcepcionApi(
                    'No fue posible actualizar el rol del cuerpo técnico.',
                    ErrorCodes::ERROR_BASE_DATOS,
                    500
                );
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'ACTUALIZAR_ASIGNACION_ENTRENADOR',
                'asignacion_entrenador_equipo',
                $idAsignacion,
                [
                    'id_usuario' => $actual['id_usuario'],
                    'id_equipo' => $idEquipo,
                    'id_temporada' => $actual['id_temporada'],
                    'rol_anterior' => $actual['rol_cuerpo_tecnico'],
                    'rol_nuevo' => $dto->rolCuerpoTecnico
                ]
            );

            return $actualizada;
        });
    }

    public function retirarEntrenador(
        string $idEquipo,
        string $idAsignacion,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): void {
        $this->obtenerEquipoOError($idEquipo, $idAcademia);

        $actual = $this->asigEntrenadorRepo->buscarPorIdYEquipoYAcademia($idAsignacion, $idEquipo, $idAcademia);
        if (!$actual) {
            throw new ExcepcionApi(
                'La asignación del entrenador en este equipo no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $this->ejecutarEnTransaccion(function () use (
            $idAsignacion,
            $idEquipo,
            $idAcademia,
            $actual,
            $idUsuarioEjecutor
        ): void {
            $eliminado = $this->asigEntrenadorRepo->eliminar($idAsignacion, $idEquipo, $idAcademia);
            if (!$eliminado) {
                throw new ExcepcionApi(
                    'No fue posible retirar al entrenador del cuerpo técnico.',
                    ErrorCodes::ERROR_BASE_DATOS,
                    500
                );
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'RETIRAR_ENTRENADOR_EQUIPO',
                'asignacion_entrenador_equipo',
                $idAsignacion,
                [
                    'id_usuario' => $actual['id_usuario'],
                    'id_equipo' => $idEquipo,
                    'id_temporada' => $actual['id_temporada'],
                    'rol_cuerpo_tecnico' => $actual['rol_cuerpo_tecnico']
                ]
            );
        });
    }

    private function obtenerEquipoOError(string $idEquipo, string $idAcademia): array
    {
        $equipo = $this->equipoRepo->buscarPorIdYAcademia($idEquipo, $idAcademia);
        if (!$equipo) {
            throw new ExcepcionApi(
                'El equipo solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        return $equipo;
    }

    private function resolverTemporada(string $idAcademia, ?string $idTemporada, bool $requerirTemporada): ?array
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

        $temporadaActiva = $this->temporadaRepo->buscarActivaPorAcademia($idAcademia);
        if ($temporadaActiva === null && $requerirTemporada) {
            throw new ExcepcionApi(
                'No existe una temporada activa en la academia. Debe activar una temporada o especificar id_temporada.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return $temporadaActiva;
    }

    private function verificarAccesoLecturaEquipo(
        string $idEquipo,
        string $idTemporada,
        string $idAcademia,
        string $idUsuarioAutenticado,
        string $rolAutenticado
    ): void {
        if ($rolAutenticado !== 'entrenador') {
            return;
        }

        $asignado = $this->asigEntrenadorRepo->estaEntrenadorAsignadoAEquipo(
            $idUsuarioAutenticado,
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

    private function resumenEquipo(array $equipo): array
    {
        return [
            'id' => $equipo['id'],
            'nombre' => $equipo['nombre'],
            'genero' => $equipo['genero'],
            'estado' => $equipo['estado'],
            'id_categoria' => $equipo['id_categoria'],
            'categoria_nombre' => $equipo['categoria_nombre'] ?? null,
            'categoria_modalidad' => $equipo['categoria_modalidad'] ?? null
        ];
    }

    private function resumenTemporada(array $temporada): array
    {
        return [
            'id' => $temporada['id'],
            'nombre' => $temporada['nombre'],
            'anio' => (int)$temporada['anio'],
            'periodo' => $temporada['periodo'],
            'es_activa' => (bool)$temporada['es_activa']
        ];
    }

    private function resumenJugador(array $jugador): array
    {
        return [
            'id' => $jugador['id'],
            'nombre' => $jugador['nombre'],
            'apellido' => $jugador['apellido'],
            'fecha_nacimiento' => $jugador['fecha_nacimiento'],
            'tipo_cedula' => $jugador['tipo_cedula'],
            'cedula' => $jugador['cedula'],
            'genero' => $jugador['genero'],
            'estado' => $jugador['estado']
        ];
    }

    private function validarElegibilidadEdadYCategoria(
        array $jugador,
        array $equipo,
        array $temporada,
        string $tipoAsignacion,
        ?array $equipoBaseExistente = null
    ): void {
        $fechaNacimiento = (string)($jugador['fecha_nacimiento'] ?? '');
        if (strlen($fechaNacimiento) < 4) {
            return;
        }

        $anioNacimiento = (int)substr($fechaNacimiento, 0, 4);
        $anioTemporada = (int)($temporada['anio'] ?? date('Y'));
        if ($anioNacimiento <= 0 || $anioTemporada <= 0) {
            return;
        }

        $anioBaseDestino = $this->resolverAnioBaseCategoria(
            $equipo['categoria_anio_base'] ?? null,
            $equipo['categoria_nombre'] ?? null,
            $anioTemporada
        );

        if ($anioBaseDestino === null) {
            return;
        }

        $subNatural = ($anioTemporada - $anioNacimiento) + 1;
        $subDestino = ($anioTemporada - $anioBaseDestino) + 1;
        $diferencia = $anioNacimiento - $anioBaseDestino;
        $etiquetaCategoria = (string)($equipo['categoria_nombre'] ?? "Sub-{$subDestino}");

        if ($diferencia < 0) {
            throw new ExcepcionApi(
                "El atleta (nacido en {$anioNacimiento}, categoría natural Sub-{$subNatural}) supera la edad límite de {$etiquetaCategoria} (año base {$anioBaseDestino}). No puede asignarse a una categoría inferior a su edad.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($diferencia > 2) {
            $subMaxPermitida = $subNatural + 2;
            throw new ExcepcionApi(
                "El atleta (nacido en {$anioNacimiento}, categoría natural Sub-{$subNatural}) está {$diferencia} categorías por debajo de {$etiquetaCategoria}. Solo puede competir hasta 2 categorías por encima de su edad natural (máximo Sub-{$subMaxPermitida}).",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($tipoAsignacion === 'refuerzo' && $equipoBaseExistente !== null) {
            $anioBaseEquipoBase = $this->resolverAnioBaseCategoria(
                $equipoBaseExistente['categoria_anio_base'] ?? null,
                $equipoBaseExistente['categoria_nombre'] ?? null,
                $anioTemporada
            );

            if ($anioBaseEquipoBase !== null && $anioBaseDestino > $anioBaseEquipoBase) {
                $catBaseNombre = (string)($equipoBaseExistente['categoria_nombre'] ?? "año base {$anioBaseEquipoBase}");
                throw new ExcepcionApi(
                    "Un atleta con equipo base en {$catBaseNombre} no puede registrarse como refuerzo en una categoría inferior ({$etiquetaCategoria}).",
                    ErrorCodes::DATOS_INVALIDOS,
                    422
                );
            }
        }
    }

    private function resolverAnioBaseCategoria(
        mixed $anioBase,
        ?string $nombreCategoria,
        int $anioTemporada
    ): ?int {
        if ($anioBase !== null && $anioBase !== '') {
            return (int)$anioBase;
        }

        if ($nombreCategoria !== null && preg_match('/\bsub[\s-]*(\d+)/i', $nombreCategoria, $coincidencias)) {
            $subNum = (int)$coincidencias[1];
            if ($subNum > 0) {
                return $anioTemporada - $subNum + 1;
            }
        }

        return null;
    }
}

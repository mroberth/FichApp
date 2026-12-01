<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarJugadorDTO;
use App\DTOs\CambiarEstadoJugadorDTO;
use App\DTOs\CrearJugadorDTO;
use App\DTOs\GuardarFichaMedicaDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\FichaMedicaRepository;
use App\Repositories\JugadorRepository;

final class JugadorService
{
    public function __construct(
        private JugadorRepository $jugadorRepo,
        private FichaMedicaRepository $fichaMedicaRepo,
        private AuditoriaRepository $auditoriaRepo,
        private Database $db
    ) {}

    public function listar(
        string $idAcademia,
        ?string $genero = null,
        ?string $estado = null,
        ?string $termino = null,
        int $limite = 50,
        int $offset = 0
    ): array {
        $total = $this->jugadorRepo->contarPorAcademia($idAcademia, $genero, $estado, $termino);
        $jugadores = $this->jugadorRepo->listarPorAcademia($idAcademia, $genero, $estado, $termino, $limite, $offset);

        return [
            'total' => $total,
            'jugadores' => $jugadores,
            'limite' => $limite,
            'offset' => $offset
        ];
    }

    public function obtenerPorId(string $id, string $idAcademia): array
    {
        $jugador = $this->jugadorRepo->buscarPorIdYAcademia($id, $idAcademia);

        if (!$jugador) {
            throw new ExcepcionApi(
                'El atleta solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        return $jugador;
    }

    public function verificarDisponibilidad(
        string $idAcademia,
        ?string $tipoCedula = null,
        ?string $cedula = null,
        ?string $excluirId = null
    ): array {
        if ($tipoCedula !== null && $cedula !== null && trim($tipoCedula) !== '' && trim($cedula) !== '') {
            $tipo = strtoupper(trim($tipoCedula));
            $numero = trim($cedula);

            if ($this->jugadorRepo->existeCedulaEnAcademia($tipo, $numero, $idAcademia, $excluirId)) {
                return [
                    'disponible' => false,
                    'cedula_disponible' => false,
                    'mensaje' => 'Esta cédula ya pertenece a otro atleta de la academia.'
                ];
            }

            if ($this->jugadorRepo->existeCedulaEnPersonal($tipo, $numero, $idAcademia)) {
                return [
                    'disponible' => false,
                    'cedula_disponible' => false,
                    'mensaje' => 'Esta cédula ya pertenece a un miembro del personal de la academia.'
                ];
            }

            return [
                'disponible' => true,
                'cedula_disponible' => true,
                'mensaje' => 'Cédula disponible'
            ];
        }

        return [
            'disponible' => true,
            'cedula_disponible' => true,
            'mensaje' => 'No se suministró cédula para verificar.'
        ];
    }

    public function crear(
        CrearJugadorDTO $dto,
        ?GuardarFichaMedicaDTO $fichaDto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        // Validación de unicidad de cédula en academia y contra personal del club (RF-DEP-02)
        if ($dto->tipoCedula !== null && $dto->cedula !== null) {
            $existente = $this->jugadorRepo->buscarPorCedulaYAcademia(
                $dto->tipoCedula,
                $dto->cedula,
                $idAcademia
            );

            if ($existente !== null) {
                throw new ExcepcionApi(
                    "Ya existe un atleta registrado con la cédula '{$dto->tipoCedula}-{$dto->cedula}' en la academia.",
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }

            if ($this->jugadorRepo->existeCedulaEnPersonal($dto->tipoCedula, $dto->cedula, $idAcademia)) {
                throw new ExcepcionApi(
                    "La cédula '{$dto->tipoCedula}-{$dto->cedula}' ya pertenece a un miembro del personal de la academia.",
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $nuevoJugador = $this->jugadorRepo->crear([
                'id_academia' => $idAcademia,
                'nombre' => $dto->nombre,
                'apellido' => $dto->apellido,
                'fecha_nacimiento' => $dto->fechaNacimiento,
                'tipo_cedula' => $dto->tipoCedula,
                'cedula' => $dto->cedula,
                'genero' => $dto->genero,
                'estado' => $dto->estado
            ]);

            $fichaCreada = null;
            if ($fichaDto !== null) {
                $fichaCreada = $this->fichaMedicaRepo->upsert([
                    'id_jugador' => $nuevoJugador['id'],
                    'id_academia' => $idAcademia,
                    'grupo_sanguineo' => $fichaDto->grupoSanguineo,
                    'alergias' => $fichaDto->alergias,
                    'condicion_medica' => $fichaDto->condicionMedica,
                    'contacto_emergencia' => $fichaDto->contactoEmergencia,
                    'numero_emergencia' => $fichaDto->numeroEmergencia,
                    'fecha_certificado_medico' => $fichaDto->fechaCertificadoMedico
                ]);
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'CREAR_JUGADOR',
                'jugador',
                $nuevoJugador['id'],
                [
                    'nombre' => $dto->nombre,
                    'apellido' => $dto->apellido,
                    'tipo_cedula' => $dto->tipoCedula,
                    'cedula' => $dto->cedula,
                    'genero' => $dto->genero,
                    'incluye_ficha_medica' => $fichaCreada !== null
                ]
            );

            $pdo->commit();

            $nuevoJugador['tiene_ficha_medica'] = $fichaCreada !== null;
            $nuevoJugador['ficha_medica'] = $fichaCreada;

            return $nuevoJugador;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function actualizar(
        string $id,
        ActualizarJugadorDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $jugador = $this->obtenerPorId($id, $idAcademia);

        if ($dto->tipoCedula !== null && $dto->cedula !== null) {
            $existente = $this->jugadorRepo->buscarPorCedulaYAcademia(
                $dto->tipoCedula,
                $dto->cedula,
                $idAcademia,
                $id
            );

            if ($existente !== null) {
                throw new ExcepcionApi(
                    "Ya existe otro atleta registrado con la cédula '{$dto->tipoCedula}-{$dto->cedula}' en la academia.",
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }

            if ($this->jugadorRepo->existeCedulaEnPersonal($dto->tipoCedula, $dto->cedula, $idAcademia)) {
                throw new ExcepcionApi(
                    "La cédula '{$dto->tipoCedula}-{$dto->cedula}' ya pertenece a un miembro del personal de la academia.",
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $jugadorActualizado = $this->jugadorRepo->actualizar($id, $idAcademia, [
                'nombre' => $dto->nombre,
                'apellido' => $dto->apellido,
                'fecha_nacimiento' => $dto->fechaNacimiento,
                'tipo_cedula' => $dto->tipoCedula,
                'cedula' => $dto->cedula,
                'genero' => $dto->genero
            ]);

            if (!$jugadorActualizado) {
                throw new ExcepcionApi(
                    'No fue posible actualizar el atleta especificado.',
                    ErrorCodes::ERROR_BASE_DATOS,
                    500
                );
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'ACTUALIZAR_JUGADOR',
                'jugador',
                $id,
                [
                    'cambios' => [
                        'nombre_anterior' => $jugador['nombre'],
                        'nombre_nuevo' => $dto->nombre,
                        'apellido_anterior' => $jugador['apellido'],
                        'apellido_nuevo' => $dto->apellido,
                        'cedula_anterior' => $jugador['cedula'],
                        'cedula_nueva' => $dto->cedula
                    ]
                ]
            );

            $pdo->commit();

            return $this->obtenerPorId($id, $idAcademia);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function cambiarEstado(
        string $id,
        CambiarEstadoJugadorDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $jugador = $this->obtenerPorId($id, $idAcademia);

        if ($jugador['estado'] === $dto->estado) {
            return $jugador;
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $actualizado = $this->jugadorRepo->cambiarEstado($id, $idAcademia, $dto->estado);

            if (!$actualizado) {
                throw new ExcepcionApi(
                    'No fue posible cambiar el estado del atleta.',
                    ErrorCodes::ERROR_BASE_DATOS,
                    500
                );
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'CAMBIAR_ESTADO_JUGADOR',
                'jugador',
                $id,
                [
                    'estado_anterior' => $jugador['estado'],
                    'estado_nuevo' => $dto->estado
                ]
            );

            $pdo->commit();

            return $this->obtenerPorId($id, $idAcademia);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function eliminar(string $id, string $idAcademia, string $idUsuarioEjecutor): void
    {
        $jugador = $this->obtenerPorId($id, $idAcademia);

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $eliminado = $this->jugadorRepo->eliminarLogico($id, $idAcademia);

            if (!$eliminado) {
                throw new ExcepcionApi(
                    'No fue posible eliminar al atleta.',
                    ErrorCodes::ERROR_BASE_DATOS,
                    500
                );
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'ELIMINAR_JUGADOR',
                'jugador',
                $id,
                [
                    'nombre' => $jugador['nombre'],
                    'apellido' => $jugador['apellido'],
                    'cedula' => $jugador['cedula']
                ]
            );

            $pdo->commit();
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function guardarFichaMedica(
        string $idJugador,
        GuardarFichaMedicaDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        // Validar que el atleta existe en la academia (RF-DEP-03)
        $this->obtenerPorId($idJugador, $idAcademia);

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $ficha = $this->fichaMedicaRepo->upsert([
                'id_jugador' => $idJugador,
                'id_academia' => $idAcademia,
                'grupo_sanguineo' => $dto->grupoSanguineo,
                'alergias' => $dto->alergias,
                'condicion_medica' => $dto->condicionMedica,
                'contacto_emergencia' => $dto->contactoEmergencia,
                'numero_emergencia' => $dto->numeroEmergencia,
                'fecha_certificado_medico' => $dto->fechaCertificadoMedico
            ]);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'GUARDAR_FICHA_MEDICA',
                'ficha_medica',
                $idJugador,
                [
                    'grupo_sanguineo' => $dto->grupoSanguineo,
                    'contacto_emergencia' => $dto->contactoEmergencia,
                    'numero_emergencia' => $dto->numeroEmergencia
                ]
            );

            $pdo->commit();

            return $ficha;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function obtenerFichaMedica(string $idJugador, string $idAcademia): ?array
    {
        // Validar que el atleta existe en la academia
        $this->obtenerPorId($idJugador, $idAcademia);

        return $this->fichaMedicaRepo->buscarPorJugadorYAcademia($idJugador, $idAcademia);
    }
}

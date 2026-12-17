<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\ActualizarRepresentanteDTO;
use App\DTOs\ActualizarVinculoFamiliarDTO;
use App\DTOs\CambiarEstadoRepresentanteDTO;
use App\DTOs\CrearRepresentanteDTO;
use App\DTOs\VincularRepresentanteDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\JugadorRepresentanteRepository;
use App\Repositories\JugadorRepository;
use App\Repositories\RepresentanteRepository;

final class RepresentanteService
{
    public function __construct(
        private RepresentanteRepository $representanteRepo,
        private JugadorRepresentanteRepository $vinculoRepo,
        private JugadorRepository $jugadorRepo,
        private AuditoriaRepository $auditoriaRepo,
        private Database $db
    ) {}

    public function listar(
        string $idAcademia,
        ?string $estado = null,
        ?string $termino = null,
        int $limite = 50,
        int $offset = 0
    ): array {
        $total = $this->representanteRepo->contarPorAcademia($idAcademia, $estado, $termino);
        $representantes = $this->representanteRepo->listarPorAcademia($idAcademia, $estado, $termino, $limite, $offset);

        return [
            'total' => $total,
            'representantes' => $representantes,
            'limite' => $limite,
            'offset' => $offset
        ];
    }

    public function obtenerPorId(string $id, string $idAcademia): array
    {
        $representante = $this->representanteRepo->buscarPorIdYAcademia($id, $idAcademia);

        if (!$representante) {
            throw new ExcepcionApi(
                'El representante solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $representante['jugadores'] = $this->vinculoRepo->listarJugadoresPorRepresentante($id, $idAcademia);

        return $representante;
    }

    public function verificarDisponibilidad(
        string $idAcademia,
        ?string $tipoCedula = null,
        ?string $cedula = null,
        ?string $correo = null,
        ?string $telefono = null,
        ?string $excluirId = null
    ): array {
        $cedulaDisponible = true;
        $correoDisponible = true;
        $telefonoDisponible = true;
        $existe = false;
        $representante = null;
        $origenConflicto = null;
        $mensajes = [];

        if ($tipoCedula !== null && $cedula !== null && trim($tipoCedula) !== '' && trim($cedula) !== '') {
            $tipo = strtoupper(trim($tipoCedula));
            $numero = trim($cedula);

            $existente = $this->representanteRepo->buscarPorCedulaYAcademia($tipo, $numero, $idAcademia, $excluirId);

            if ($existente !== null) {
                $cedulaDisponible = false;
                $existe = true;
                $origenConflicto = 'representante';
                $representante = [
                    'id' => $existente['id'],
                    'nombre' => $existente['nombre'],
                    'apellido' => $existente['apellido'],
                    'tipo_cedula' => $existente['tipo_cedula'],
                    'cedula' => $existente['cedula'],
                    'telefono' => $existente['telefono'],
                    'estado' => $existente['estado']
                ];
                $mensajes[] = 'Este documento ya pertenece a un representante registrado en la academia. Puede reutilizarlo.';
            } elseif ($this->representanteRepo->existeCedulaEnPersonal($tipo, $numero, $idAcademia)) {
                $cedulaDisponible = false;
                $origenConflicto = 'personal';
                $mensajes[] = 'Esta cédula ya pertenece a un miembro del personal de la academia.';
            } elseif ($this->representanteRepo->existeCedulaEnJugadores($tipo, $numero, $idAcademia)) {
                $cedulaDisponible = false;
                $origenConflicto = 'jugador';
                $mensajes[] = 'Esta cédula ya pertenece a un atleta registrado en la academia.';
            }
        }

        if ($telefono !== null && trim($telefono) !== '') {
            $tel = trim($telefono);
            if ($this->representanteRepo->existeTelefonoEnRepresentantes($tel, $idAcademia, $excluirId)) {
                $telefonoDisponible = false;
                $mensajes[] = 'Este número de teléfono ya pertenece a otro representante de la academia.';
            } elseif ($this->representanteRepo->existeTelefonoEnPersonal($tel, $idAcademia)) {
                $telefonoDisponible = false;
                $mensajes[] = 'Este número de teléfono ya pertenece a un miembro del personal de la academia.';
            }
        }

        if ($correo !== null && trim($correo) !== '') {
            $mail = strtolower(trim($correo));
            if ($this->representanteRepo->existeCorreoEnRepresentantes($mail, $idAcademia, $excluirId)) {
                $correoDisponible = false;
                $mensajes[] = 'Este correo electrónico ya pertenece a otro representante de la academia.';
            } elseif ($this->representanteRepo->existeCorreoEnPersonal($mail, $idAcademia)) {
                $correoDisponible = false;
                $mensajes[] = 'Este correo electrónico ya pertenece a un miembro del personal de la academia.';
            }
        }

        $disponible = $cedulaDisponible && $correoDisponible && $telefonoDisponible;

        return [
            'disponible' => $disponible,
            'cedula_disponible' => $cedulaDisponible,
            'correo_disponible' => $correoDisponible,
            'telefono_disponible' => $telefonoDisponible,
            'existe' => $existe,
            'origen_conflicto' => $origenConflicto,
            'representante' => $representante,
            'mensaje' => $disponible ? 'Datos disponibles' : implode(' ', $mensajes)
        ];
    }

    public function buscarPorDocumento(string $idAcademia, string $tipoCedula, string $cedula): array
    {
        $tipo = strtoupper(trim($tipoCedula));
        $numero = trim($cedula);

        if (!in_array($tipo, ['V', 'E', 'P', 'J'], true) || $numero === '') {
            throw new ExcepcionApi(
                'Debe suministrar un tipo de cédula válido (V, E, P, J) y un número de documento.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $representante = $this->representanteRepo->buscarPorCedulaYAcademia($tipo, $numero, $idAcademia);

        if (!$representante) {
            throw new ExcepcionApi(
                "No se encontró ningún representante con el documento '{$tipo}-{$numero}' en la academia.",
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $representante['jugadores'] = $this->vinculoRepo->listarJugadoresPorRepresentante(
            $representante['id'],
            $idAcademia
        );

        return $representante;
    }

    public function crear(
        CrearRepresentanteDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $this->validarUnicidadDatos(
            $idAcademia,
            $dto->tipoCedula,
            $dto->cedula,
            $dto->telefono,
            $dto->correo
        );

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $nuevoRepresentante = $this->representanteRepo->crear([
                'id_academia' => $idAcademia,
                'nombre' => $dto->nombre,
                'apellido' => $dto->apellido,
                'tipo_cedula' => $dto->tipoCedula,
                'cedula' => $dto->cedula,
                'telefono' => $dto->telefono,
                'correo' => $dto->correo,
                'direccion' => $dto->direccion,
                'estado' => $dto->estado
            ]);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'CREAR_REPRESENTANTE',
                'representante',
                $nuevoRepresentante['id'],
                [
                    'nombre' => $dto->nombre,
                    'apellido' => $dto->apellido,
                    'tipo_cedula' => $dto->tipoCedula,
                    'cedula' => $dto->cedula,
                    'telefono' => $dto->telefono
                ]
            );

            $pdo->commit();

            $nuevoRepresentante['jugadores'] = [];
            return $nuevoRepresentante;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function actualizar(
        string $id,
        ActualizarRepresentanteDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $representante = $this->representanteRepo->buscarPorIdYAcademia($id, $idAcademia);

        if (!$representante) {
            throw new ExcepcionApi(
                'El representante solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $this->validarUnicidadDatos(
            $idAcademia,
            $dto->tipoCedula,
            $dto->cedula,
            $dto->telefono,
            $dto->correo,
            $id
        );

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $actualizado = $this->representanteRepo->actualizar($id, $idAcademia, [
                'nombre' => $dto->nombre,
                'apellido' => $dto->apellido,
                'tipo_cedula' => $dto->tipoCedula,
                'cedula' => $dto->cedula,
                'telefono' => $dto->telefono,
                'correo' => $dto->correo,
                'direccion' => $dto->direccion
            ]);

            if (!$actualizado) {
                throw new ExcepcionApi(
                    'No fue posible actualizar el representante especificado.',
                    ErrorCodes::ERROR_BASE_DATOS,
                    500
                );
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'ACTUALIZAR_REPRESENTANTE',
                'representante',
                $id,
                [
                    'cambios' => [
                        'nombre_anterior' => $representante['nombre'],
                        'nombre_nuevo' => $dto->nombre,
                        'apellido_anterior' => $representante['apellido'],
                        'apellido_nuevo' => $dto->apellido,
                        'cedula_anterior' => $representante['cedula'],
                        'cedula_nueva' => $dto->cedula,
                        'telefono_anterior' => $representante['telefono'],
                        'telefono_nuevo' => $dto->telefono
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
        CambiarEstadoRepresentanteDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $representante = $this->obtenerPorId($id, $idAcademia);

        if ($representante['estado'] === $dto->estado) {
            return $representante;
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $actualizado = $this->representanteRepo->cambiarEstado($id, $idAcademia, $dto->estado);

            if (!$actualizado) {
                throw new ExcepcionApi(
                    'No fue posible cambiar el estado del representante.',
                    ErrorCodes::ERROR_BASE_DATOS,
                    500
                );
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'CAMBIAR_ESTADO_REPRESENTANTE',
                'representante',
                $id,
                [
                    'estado_anterior' => $representante['estado'],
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

    public function listarPorJugador(string $idJugador, string $idAcademia): array
    {
        $jugador = $this->jugadorRepo->buscarPorIdYAcademia($idJugador, $idAcademia);

        if (!$jugador) {
            throw new ExcepcionApi(
                'El atleta solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        return [
            'id_jugador' => $idJugador,
            'representantes' => $this->vinculoRepo->listarRepresentantesPorJugador($idJugador, $idAcademia)
        ];
    }

    public function vincularAJugador(
        string $idJugador,
        VincularRepresentanteDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $jugador = $this->jugadorRepo->buscarPorIdYAcademia($idJugador, $idAcademia);
        if (!$jugador) {
            throw new ExcepcionApi(
                'El atleta solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $representante = $this->representanteRepo->buscarPorIdYAcademia($dto->idRepresentante, $idAcademia);
        if (!$representante) {
            throw new ExcepcionApi(
                'El representante solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $vinculoExistente = $this->vinculoRepo->buscarVinculo($idJugador, $dto->idRepresentante, $idAcademia);
        if ($vinculoExistente !== null) {
            throw new ExcepcionApi(
                'El representante ya se encuentra vinculado a este atleta.',
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        $this->validarParentescoExclusivo($idJugador, $dto->parentesco, $idAcademia);

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            if ($dto->esContactoPrincipal) {
                $this->vinculoRepo->desmarcarContactoPrincipal($idJugador, $idAcademia);
            }

            $vinculo = $this->vinculoRepo->crearVinculo([
                'id_academia' => $idAcademia,
                'id_jugador' => $idJugador,
                'id_representante' => $dto->idRepresentante,
                'parentesco' => $dto->parentesco,
                'es_contacto_principal' => $dto->esContactoPrincipal
            ]);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'VINCULAR_REPRESENTANTE_JUGADOR',
                'jugador_representante',
                $vinculo['id'],
                [
                    'id_jugador' => $idJugador,
                    'id_representante' => $dto->idRepresentante,
                    'parentesco' => $dto->parentesco,
                    'es_contacto_principal' => $dto->esContactoPrincipal
                ]
            );

            $pdo->commit();

            return $vinculo;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function actualizarVinculo(
        string $idJugador,
        string $idRepresentante,
        ActualizarVinculoFamiliarDTO $dto,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): array {
        $vinculoActual = $this->vinculoRepo->buscarVinculo($idJugador, $idRepresentante, $idAcademia);

        if (!$vinculoActual) {
            throw new ExcepcionApi(
                'El vínculo familiar solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $this->validarParentescoExclusivo($idJugador, $dto->parentesco, $idAcademia, $idRepresentante);

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            if ($dto->esContactoPrincipal) {
                $this->vinculoRepo->desmarcarContactoPrincipal($idJugador, $idAcademia, $idRepresentante);
            }

            $vinculoActualizado = $this->vinculoRepo->actualizarVinculo(
                $idJugador,
                $idRepresentante,
                $idAcademia,
                $dto->parentesco,
                $dto->esContactoPrincipal
            );

            if (!$vinculoActualizado) {
                throw new ExcepcionApi(
                    'No fue posible actualizar el vínculo familiar.',
                    ErrorCodes::ERROR_BASE_DATOS,
                    500
                );
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'ACTUALIZAR_VINCULO_FAMILIAR',
                'jugador_representante',
                $vinculoActual['id'],
                [
                    'id_jugador' => $idJugador,
                    'id_representante' => $idRepresentante,
                    'parentesco_anterior' => $vinculoActual['parentesco'],
                    'parentesco_nuevo' => $dto->parentesco,
                    'es_contacto_principal_anterior' => $vinculoActual['es_contacto_principal'],
                    'es_contacto_principal_nuevo' => $dto->esContactoPrincipal
                ]
            );

            $pdo->commit();

            return $vinculoActualizado;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function desvincularDeJugador(
        string $idJugador,
        string $idRepresentante,
        string $idAcademia,
        string $idUsuarioEjecutor
    ): void {
        $vinculoActual = $this->vinculoRepo->buscarVinculo($idJugador, $idRepresentante, $idAcademia);

        if (!$vinculoActual) {
            throw new ExcepcionApi(
                'El vínculo familiar solicitado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $eliminado = $this->vinculoRepo->eliminarVinculo($idJugador, $idRepresentante, $idAcademia);

            if (!$eliminado) {
                throw new ExcepcionApi(
                    'No fue posible desvincular al representante del atleta.',
                    ErrorCodes::ERROR_BASE_DATOS,
                    500
                );
            }

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuarioEjecutor,
                'DESVINCULAR_REPRESENTANTE_JUGADOR',
                'jugador_representante',
                $vinculoActual['id'],
                [
                    'id_jugador' => $idJugador,
                    'id_representante' => $idRepresentante,
                    'parentesco' => $vinculoActual['parentesco']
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

    private function validarParentescoExclusivo(
        string $idJugador,
        string $parentesco,
        string $idAcademia,
        ?string $excluirIdRepresentante = null
    ): void {
        if (!in_array($parentesco, ['madre', 'padre'], true)) {
            return;
        }

        $ocupado = $this->vinculoRepo->buscarPorParentescoYJugador(
            $idJugador,
            $parentesco,
            $idAcademia,
            $excluirIdRepresentante
        );

        if ($ocupado === null) {
            return;
        }

        $nombreCompleto = trim(($ocupado['nombre'] ?? '') . ' ' . ($ocupado['apellido'] ?? ''));
        $detalleNombre = $nombreCompleto !== '' ? " ({$nombreCompleto})" : '';
        $mensaje = $parentesco === 'madre'
            ? "Este atleta ya tiene una madre vinculada{$detalleNombre}. Desvincúlala primero para asignar otra."
            : "Este atleta ya tiene un padre vinculado{$detalleNombre}. Desvincúlalo primero para asignar otro.";

        throw new ExcepcionApi($mensaje, ErrorCodes::CONFLICTO_REGISTRO, 409);
    }

    private function validarUnicidadDatos(
        string $idAcademia,
        string $tipoCedula,
        string $cedula,
        string $telefono,
        ?string $correo,
        ?string $excluirId = null
    ): void {
        $existente = $this->representanteRepo->buscarPorCedulaYAcademia($tipoCedula, $cedula, $idAcademia, $excluirId);
        if ($existente !== null) {
            throw new ExcepcionApi(
                "Ya existe un representante registrado con la cédula '{$tipoCedula}-{$cedula}' en la academia.",
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($this->representanteRepo->existeCedulaEnPersonal($tipoCedula, $cedula, $idAcademia)) {
            throw new ExcepcionApi(
                "La cédula '{$tipoCedula}-{$cedula}' ya pertenece a un miembro del personal de la academia.",
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($this->representanteRepo->existeCedulaEnJugadores($tipoCedula, $cedula, $idAcademia)) {
            throw new ExcepcionApi(
                "La cédula '{$tipoCedula}-{$cedula}' ya pertenece a un atleta registrado en la academia.",
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($this->representanteRepo->existeTelefonoEnRepresentantes($telefono, $idAcademia, $excluirId)) {
            throw new ExcepcionApi(
                "El teléfono '{$telefono}' ya pertenece a otro representante de la academia.",
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($this->representanteRepo->existeTelefonoEnPersonal($telefono, $idAcademia)) {
            throw new ExcepcionApi(
                "El teléfono '{$telefono}' ya pertenece a un miembro del personal de la academia.",
                ErrorCodes::CONFLICTO_REGISTRO,
                409
            );
        }

        if ($correo !== null && $correo !== '') {
            if ($this->representanteRepo->existeCorreoEnRepresentantes($correo, $idAcademia, $excluirId)) {
                throw new ExcepcionApi(
                    "El correo electrónico '{$correo}' ya pertenece a otro representante de la academia.",
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }

            if ($this->representanteRepo->existeCorreoEnPersonal($correo, $idAcademia)) {
                throw new ExcepcionApi(
                    "El correo electrónico '{$correo}' ya pertenece a un miembro del personal de la academia.",
                    ErrorCodes::CONFLICTO_REGISTRO,
                    409
                );
            }
        }
    }
}

<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\DTOs\ActualizarAcademiaDTO;
use App\DTOs\ActualizarUsuarioDTO;
use App\DTOs\CambiarEstadoAcademiaDTO;
use App\DTOs\CambiarEstadoUsuarioDTO;
use App\DTOs\ConsultarAuditoriaDTO;
use App\DTOs\CrearAcademiaDTO;
use App\DTOs\CrearUsuarioDTO;
use App\DTOs\RestablecerClaveAdminDTO;
use App\Repositories\AcademiaRepository;
use App\Repositories\AuditoriaRepository;
use App\Repositories\SesionTokenRepository;
use App\Repositories\UsuarioRepository;
use App\Services\BackofficeService;
use App\Services\NotificacionService;

function resolverBackofficeService(): BackofficeService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    return new BackofficeService(
        new AcademiaRepository($pdo),
        new UsuarioRepository($pdo),
        new SesionTokenRepository($pdo),
        new AuditoriaRepository($pdo),
        $db
    );
}

function exigirUuidParam(string $valor, string $etiqueta): string
{
    $limpio = trim($valor);
    if ($limpio === '' || !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $limpio)) {
        throw new ExcepcionApi(
            "El identificador de {$etiqueta} no tiene formato UUID válido.",
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    return $limpio;
}

function exigirSuperadminId(): string
{
    $id = Auth::id();
    if ($id === null) {
        throw new ExcepcionApi(
            'Sesión de superadministrador no válida.',
            ErrorCodes::ACCESO_DENEGADO,
            403
        );
    }

    return $id;
}

function resumenBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    Respuesta::exito($service->obtenerResumenGlobal(), 200);
}

function listarAcademiasBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $estado = isset($peticion['query']['estado']) ? (string)$peticion['query']['estado'] : null;
    $q = isset($peticion['query']['q']) ? (string)$peticion['query']['q'] : null;

    Respuesta::exito($service->listarAcademias($estado, $q), 200);
}

function verificarDisponibilidadAcademiaBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $nombre = isset($peticion['query']['nombre']) ? (string)$peticion['query']['nombre'] : null;
    $documentoFiscal = isset($peticion['query']['documento_fiscal']) ? (string)$peticion['query']['documento_fiscal'] : null;
    $nombreUsuario = isset($peticion['query']['nombre_usuario']) ? (string)$peticion['query']['nombre_usuario'] : null;
    $excluirId = isset($peticion['query']['excluir_id']) && trim((string)$peticion['query']['excluir_id']) !== ''
        ? exigirUuidParam((string)$peticion['query']['excluir_id'], 'academia')
        : null;

    Respuesta::exito(
        $service->verificarDisponibilidadAcademia($nombre, $documentoFiscal, $nombreUsuario, $excluirId),
        200
    );
}

function obtenerAcademiaBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $id = exigirUuidParam((string)($peticion['params']['id'] ?? ''), 'academia');

    Respuesta::exito($service->obtenerAcademia($id), 200);
}

function crearAcademiaBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $idSuperadmin = exigirSuperadminId();
    $dto = CrearAcademiaDTO::desdePeticion($peticion['body'] ?? []);

    Respuesta::exito($service->crearAcademia($dto, $idSuperadmin), 201);
}

function actualizarAcademiaBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $idSuperadmin = exigirSuperadminId();
    $id = exigirUuidParam((string)($peticion['params']['id'] ?? ''), 'academia');
    $dto = ActualizarAcademiaDTO::desdePeticion($peticion['body'] ?? []);

    Respuesta::exito($service->actualizarAcademia($id, $dto, $idSuperadmin), 200);
}

function cambiarEstadoAcademiaBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $idSuperadmin = exigirSuperadminId();
    $id = exigirUuidParam((string)($peticion['params']['id'] ?? ''), 'academia');
    $dto = CambiarEstadoAcademiaDTO::desdePeticion($peticion['body'] ?? []);

    Respuesta::exito($service->cambiarEstadoAcademia($id, $dto, $idSuperadmin), 200);
}

function listarAdminsAcademiaBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $idAcademia = exigirUuidParam((string)($peticion['params']['id'] ?? ''), 'academia');
    $estado = isset($peticion['query']['estado']) ? (string)$peticion['query']['estado'] : null;

    Respuesta::exito($service->listarAdministradores($idAcademia, $estado), 200);
}

function verificarDisponibilidadAdminBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $idAcademia = exigirUuidParam((string)($peticion['params']['id'] ?? ''), 'academia');
    $query = $peticion['query'] ?? [];
    $excluirId = isset($query['excluir_id']) && trim((string)$query['excluir_id']) !== ''
        ? exigirUuidParam((string)$query['excluir_id'], 'usuario')
        : null;

    Respuesta::exito(
        $service->verificarDisponibilidadAdmin(
            $idAcademia,
            isset($query['nombre_usuario']) ? (string)$query['nombre_usuario'] : null,
            isset($query['tipo_cedula']) ? (string)$query['tipo_cedula'] : null,
            isset($query['cedula']) ? (string)$query['cedula'] : null,
            isset($query['correo']) ? (string)$query['correo'] : null,
            isset($query['telefono']) ? (string)$query['telefono'] : null,
            $excluirId
        ),
        200
    );
}

function crearAdminAcademiaBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $idSuperadmin = exigirSuperadminId();
    $idAcademia = exigirUuidParam((string)($peticion['params']['id'] ?? ''), 'academia');

    $body = $peticion['body'] ?? [];
    $body['rol'] = 'administrador';
    CrearAcademiaDTO::validarComplejidadClave((string)($body['clave'] ?? ''));
    $dto = CrearUsuarioDTO::desdePeticion($body);

    Respuesta::exito($service->crearAdministrador($idAcademia, $dto, $idSuperadmin), 201);
}

function actualizarAdminAcademiaBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $idSuperadmin = exigirSuperadminId();
    $idAcademia = exigirUuidParam((string)($peticion['params']['id'] ?? ''), 'academia');
    $idUsuario = exigirUuidParam((string)($peticion['params']['idUsuario'] ?? ''), 'usuario');

    $body = $peticion['body'] ?? [];
    $body['rol'] = 'administrador';
    $dto = ActualizarUsuarioDTO::desdePeticion($body);

    Respuesta::exito($service->actualizarAdministrador($idAcademia, $idUsuario, $dto, $idSuperadmin), 200);
}

function cambiarEstadoAdminAcademiaBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $idSuperadmin = exigirSuperadminId();
    $idAcademia = exigirUuidParam((string)($peticion['params']['id'] ?? ''), 'academia');
    $idUsuario = exigirUuidParam((string)($peticion['params']['idUsuario'] ?? ''), 'usuario');
    $dto = CambiarEstadoUsuarioDTO::desdePeticion($peticion['body'] ?? []);

    Respuesta::exito($service->cambiarEstadoAdministrador($idAcademia, $idUsuario, $dto, $idSuperadmin), 200);
}

function restablecerClaveAdminBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $idSuperadmin = exigirSuperadminId();
    $idAcademia = exigirUuidParam((string)($peticion['params']['id'] ?? ''), 'academia');
    $idUsuario = exigirUuidParam((string)($peticion['params']['idUsuario'] ?? ''), 'usuario');
    $dto = RestablecerClaveAdminDTO::desdePeticion($peticion['body'] ?? []);

    Respuesta::exito($service->restablecerClaveAdministrador($idAcademia, $idUsuario, $dto, $idSuperadmin), 200);
}

function listarAuditoriaGlobalBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $query = $peticion['query'] ?? [];
    $idAcademia = isset($query['id_academia']) && trim((string)$query['id_academia']) !== ''
        ? exigirUuidParam((string)$query['id_academia'], 'academia')
        : null;
    $dto = ConsultarAuditoriaDTO::desdeQuery($query);

    Respuesta::exito($service->listarAuditoriaGlobal($dto, $idAcademia), 200);
}

function obtenerFiltrosAuditoriaGlobalBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $query = $peticion['query'] ?? [];
    $idAcademia = isset($query['id_academia']) && trim((string)$query['id_academia']) !== ''
        ? exigirUuidParam((string)$query['id_academia'], 'academia')
        : null;

    Respuesta::exito($service->obtenerFiltrosAuditoriaGlobal($idAcademia), 200);
}

function obtenerDetalleAuditoriaGlobalBackoffice(array $peticion, ?BackofficeService $service = null): void
{
    $service ??= resolverBackofficeService();
    $id = exigirUuidParam((string)($peticion['params']['id'] ?? ''), 'auditoría');

    Respuesta::exito($service->obtenerDetalleAuditoriaGlobal($id), 200);
}

function notificacionesBackoffice(array $peticion, ?NotificacionService $service = null): void
{
    if ($service === null) {
        $pdo = Database::obtenerInstancia()->obtenerPdo();
        $service = new NotificacionService(academiaRepo: new AcademiaRepository($pdo));
    }

    Respuesta::exito($service->listarBackoffice(), 200);
}

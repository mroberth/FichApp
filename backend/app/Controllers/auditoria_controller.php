<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\DTOs\ConsultarAuditoriaDTO;
use App\Repositories\AuditoriaRepository;
use App\Services\AuditoriaService;

function resolverAuditoriaService(): AuditoriaService
{
    $db = Database::obtenerInstancia();
    return new AuditoriaService(new AuditoriaRepository($db->obtenerPdo()));
}

function exigirTenantAuditoria(): string
{
    $idAcademia = ContextoTenant::obtener();
    if ($idAcademia === null) {
        throw new ExcepcionApi(
            'Contexto de academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    return $idAcademia;
}

function listarAuditoria(array $peticion, ?AuditoriaService $service = null): void
{
    $service ??= resolverAuditoriaService();
    $idAcademia = exigirTenantAuditoria();
    $dto = ConsultarAuditoriaDTO::desdeQuery($peticion['query'] ?? []);

    Respuesta::exito($service->listarRegistros($idAcademia, $dto), 200);
}

function obtenerFiltrosAuditoria(array $peticion, ?AuditoriaService $service = null): void
{
    $service ??= resolverAuditoriaService();
    $idAcademia = exigirTenantAuditoria();

    Respuesta::exito($service->obtenerFiltros($idAcademia), 200);
}

function obtenerDetalleAuditoria(array $peticion, ?AuditoriaService $service = null): void
{
    $service ??= resolverAuditoriaService();
    $idAcademia = exigirTenantAuditoria();

    $id = trim((string)($peticion['params']['id'] ?? ''));
    if ($id === '' || !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $id)) {
        throw new ExcepcionApi(
            'El identificador de auditoría no tiene formato UUID válido.',
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    Respuesta::exito($service->obtenerDetalle($id, $idAcademia), 200);
}

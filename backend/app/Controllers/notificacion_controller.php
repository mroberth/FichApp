<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\Repositories\AcademiaRepository;
use App\Repositories\CategoriaRepository;
use App\Repositories\NotificacionRepository;
use App\Repositories\ObligacionRepository;
use App\Repositories\ReporteAsistenciaRepository;
use App\Repositories\ReporteDeportivoRepository;
use App\Repositories\TasaCambioRepository;
use App\Repositories\TemporadaRepository;
use App\Services\NotificacionService;

function resolverNotificacionService(): NotificacionService
{
    $pdo = Database::obtenerInstancia()->obtenerPdo();

    return new NotificacionService(
        tasaCambioRepo: new TasaCambioRepository($pdo),
        obligacionRepo: new ObligacionRepository($pdo),
        categoriaRepo: new CategoriaRepository($pdo),
        temporadaRepo: new TemporadaRepository($pdo),
        reporteAsistenciaRepo: new ReporteAsistenciaRepository($pdo),
        reporteDeportivoRepo: new ReporteDeportivoRepository($pdo),
        notificacionRepo: new NotificacionRepository($pdo),
        academiaRepo: new AcademiaRepository($pdo)
    );
}

function listarNotificaciones(array $peticion, ?NotificacionService $service = null): void
{
    $idUsuario = Auth::id();
    $rol = Auth::rol();

    if ($idUsuario === null || $rol === null) {
        throw new ExcepcionApi(
            'Sesión de usuario no válida.',
            ErrorCodes::TOKEN_INVALIDO_O_EXPIRADO,
            401
        );
    }

    $idAcademia = ContextoTenant::obtener();
    $service ??= resolverNotificacionService();

    $resultado = $service->listarParaUsuario($rol, $idAcademia, $idUsuario);
    Respuesta::exito($resultado, 200);
}

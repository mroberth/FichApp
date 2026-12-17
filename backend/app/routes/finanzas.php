<?php

declare(strict_types=1);

use App\Core\Router;
use App\Middlewares\AdminMiddleware;
use App\Middlewares\AuthMiddleware;
use App\Middlewares\TenantMiddleware;

// Módulo Financiero y Cobranzas (RF-FIN-01 a RF-FIN-10) — Acceso exclusivo de Administración
Router::grupo('/api/v1/finanzas', [AuthMiddleware::class, TenantMiddleware::class, AdminMiddleware::class], function () {
    // Resumen Ejecutivo / KPIs
    Router::get('/resumen', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\obtenerResumenFinanciero($peticion);
    });

    // RF-FIN-01: Tasas de Cambio Bimonetarias (USD/VES)
    Router::get('/tasas', function (array $peticion) {
        load_controller('finanzas_config_controller.php');
        \App\Controllers\listarTasasCambio($peticion);
    });

    Router::get('/tasas/vigente', function (array $peticion) {
        load_controller('finanzas_config_controller.php');
        \App\Controllers\obtenerTasaCambioVigente($peticion);
    });

    Router::post('/tasas', function (array $peticion) {
        load_controller('finanzas_config_controller.php');
        \App\Controllers\registrarTasaCambioManual($peticion);
    });

    Router::post('/tasas/sincronizar-bcv', function (array $peticion) {
        load_controller('finanzas_config_controller.php');
        \App\Controllers\sincronizarTasaBcv($peticion);
    });

    // RF-FIN-02: Políticas de Cobranza
    Router::get('/politicas', function (array $peticion) {
        load_controller('finanzas_config_controller.php');
        \App\Controllers\listarPoliticasCobranza($peticion);
    });

    Router::get('/politicas/vigente', function (array $peticion) {
        load_controller('finanzas_config_controller.php');
        \App\Controllers\obtenerPoliticaCobranzaVigente($peticion);
    });

    Router::post('/politicas', function (array $peticion) {
        load_controller('finanzas_config_controller.php');
        \App\Controllers\crearPoliticaCobranza($peticion);
    });

    Router::put('/politicas/{id}', function (array $peticion) {
        load_controller('finanzas_config_controller.php');
        \App\Controllers\actualizarPoliticaCobranza($peticion);
    });

    // RF-FIN-03: Excepciones Arancelarias (Becas / Exoneraciones)
    Router::get('/excepciones', function (array $peticion) {
        load_controller('finanzas_config_controller.php');
        \App\Controllers\listarExcepcionesCobro($peticion);
    });

    Router::post('/excepciones', function (array $peticion) {
        load_controller('finanzas_config_controller.php');
        \App\Controllers\crearExcepcionCobro($peticion);
    });

    Router::patch('/excepciones/{id}/finalizar', function (array $peticion) {
        load_controller('finanzas_config_controller.php');
        \App\Controllers\finalizarExcepcionCobro($peticion);
    });

    // RF-FIN-04: Obligaciones y Ajustes
    Router::get('/obligaciones', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\listarObligaciones($peticion);
    });

    Router::post('/obligaciones', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\crearObligacion($peticion);
    });

    Router::post('/obligaciones/generar-mensualidades', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\generarMensualidadesLote($peticion);
    });

    Router::get('/obligaciones/{id}', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\obtenerObligacionDetalle($peticion);
    });

    Router::post('/obligaciones/{id}/ajustes', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\aplicarAjusteObligacion($peticion);
    });

    // RF-FIN-05, RF-FIN-06, RF-FIN-07, RF-FIN-09: Pagos e Imputaciones
    Router::get('/pagos', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\listarPagos($peticion);
    });

    Router::post('/pagos', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\registrarPago($peticion);
    });

    Router::get('/pagos/{id}', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\obtenerPagoDetalle($peticion);
    });

    Router::post('/pagos/{id}/revertir', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\revertirPago($peticion);
    });

    // RF-FIN-08: Estado de Cuenta Familiar y Libro Mayor de Saldo a Favor
    Router::get('/representantes/{id}/estado-cuenta', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\obtenerEstadoCuentaRepresentante($peticion);
    });

    Router::get('/saldo-favor', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\listarSaldosFavor($peticion);
    });

    Router::post('/saldo-favor/aplicar', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\aplicarSaldoFavor($peticion);
    });

    Router::post('/saldo-favor/movimientos/{id}/revertir', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\revertirConsumoSaldoFavor($peticion);
    });

    Router::get('/saldo-favor/{id}', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\obtenerSaldoFavorRepresentante($peticion);
    });

    // RF-FIN-10: Egresos Operativos
    Router::get('/gastos', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\listarGastos($peticion);
    });

    Router::post('/gastos', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\registrarGasto($peticion);
    });

    Router::get('/gastos/{id}', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\obtenerGastoDetalle($peticion);
    });

    Router::post('/gastos/{id}/anular', function (array $peticion) {
        load_controller('finanzas_operacion_controller.php');
        \App\Controllers\anularGasto($peticion);
    });
});

<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Auth;
use App\Core\ContextoTenant;
use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\Core\Respuesta;
use App\DTOs\CrearExcepcionCobroDTO;
use App\DTOs\CrearTasaCambioDTO;
use App\DTOs\GuardarPoliticaCobranzaDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\ExcepcionCobroRepository;
use App\Repositories\JugadorRepository;
use App\Repositories\PoliticaCobranzaRepository;
use App\Repositories\TasaCambioRepository;
use App\Services\ConfiguracionFinancieraService;

function resolverConfiguracionFinancieraService(): ConfiguracionFinancieraService
{
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    return new ConfiguracionFinancieraService(
        new TasaCambioRepository($pdo),
        new PoliticaCobranzaRepository($pdo),
        new ExcepcionCobroRepository($pdo),
        new JugadorRepository($pdo),
        new AuditoriaRepository($pdo),
        $db
    );
}

function exigirContextoFinanzas(): array
{
    $idAcademia = ContextoTenant::obtener();
    $idUsuario = Auth::id();

    if ($idAcademia === null || $idUsuario === null) {
        throw new ExcepcionApi(
            'Contexto de sesión o academia no válido.',
            ErrorCodes::TENANT_INVALIDO,
            403
        );
    }

    return [$idAcademia, $idUsuario];
}

function validarUuidFinanzas(string $valor, string $etiqueta): string
{
    $limpio = trim($valor);
    if ($limpio === '' || !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $limpio)) {
        throw new ExcepcionApi(
            "El identificador de {$etiqueta} es inválido o no tiene formato UUID.",
            ErrorCodes::DATOS_INVALIDOS,
            422
        );
    }

    return $limpio;
}

function extraerPaginacionFinanzas(array $peticion, int $limiteDefault = 50): array
{
    $limite = isset($peticion['query']['limite']) ? (int)$peticion['query']['limite'] : $limiteDefault;
    $offset = isset($peticion['query']['offset']) ? (int)$peticion['query']['offset'] : 0;

    return [max(1, min(100, $limite)), max(0, $offset)];
}

// =========================================================================
// RF-FIN-01: Tasas de Cambio BCV
// =========================================================================

function listarTasasCambio(array $peticion, ?ConfiguracionFinancieraService $service = null): void
{
    $service ??= resolverConfiguracionFinancieraService();
    [$idAcademia] = exigirContextoFinanzas();
    [$limite, $offset] = extraerPaginacionFinanzas($peticion, 30);

    Respuesta::exito($service->listarTasas($idAcademia, $limite, $offset), 200);
}

function obtenerTasaCambioVigente(array $peticion, ?ConfiguracionFinancieraService $service = null): void
{
    $service ??= resolverConfiguracionFinancieraService();
    [$idAcademia] = exigirContextoFinanzas();

    Respuesta::exito($service->obtenerTasaVigente($idAcademia), 200);
}

function registrarTasaCambioManual(array $peticion, ?ConfiguracionFinancieraService $service = null): void
{
    $service ??= resolverConfiguracionFinancieraService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $dto = CrearTasaCambioDTO::desdePeticion($peticion['body'] ?? []);
    $tasa = $service->registrarTasaManual($dto, $idAcademia, $idUsuario);

    Respuesta::exito($tasa, 201);
}

function sincronizarTasaBcv(array $peticion, ?ConfiguracionFinancieraService $service = null): void
{
    $service ??= resolverConfiguracionFinancieraService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $tasa = $service->sincronizarTasaBcvExterna($idAcademia, $idUsuario);
    $codigoHttp = !empty($tasa['ya_actualizada']) ? 200 : 201;

    Respuesta::exito($tasa, $codigoHttp);
}

// =========================================================================
// RF-FIN-02: Políticas de Cobranza
// =========================================================================

function listarPoliticasCobranza(array $peticion, ?ConfiguracionFinancieraService $service = null): void
{
    $service ??= resolverConfiguracionFinancieraService();
    [$idAcademia] = exigirContextoFinanzas();
    [$limite, $offset] = extraerPaginacionFinanzas($peticion, 50);
    $soloVigentes = filter_var($peticion['query']['solo_vigentes'] ?? false, FILTER_VALIDATE_BOOLEAN);

    Respuesta::exito($service->listarPoliticas($idAcademia, $soloVigentes, $limite, $offset), 200);
}

function obtenerPoliticaCobranzaVigente(array $peticion, ?ConfiguracionFinancieraService $service = null): void
{
    $service ??= resolverConfiguracionFinancieraService();
    [$idAcademia] = exigirContextoFinanzas();

    Respuesta::exito($service->obtenerPoliticaVigente($idAcademia), 200);
}

function crearPoliticaCobranza(array $peticion, ?ConfiguracionFinancieraService $service = null): void
{
    $service ??= resolverConfiguracionFinancieraService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $dto = GuardarPoliticaCobranzaDTO::desdePeticion($peticion['body'] ?? []);
    $politica = $service->crearPolitica($dto, $idAcademia, $idUsuario);

    Respuesta::exito($politica, 201);
}

function actualizarPoliticaCobranza(array $peticion, ?ConfiguracionFinancieraService $service = null): void
{
    $service ??= resolverConfiguracionFinancieraService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $id = validarUuidFinanzas((string)($peticion['params']['id'] ?? ''), 'política de cobranza');
    $dto = GuardarPoliticaCobranzaDTO::desdePeticion($peticion['body'] ?? []);
    $politica = $service->actualizarPolitica($id, $dto, $idAcademia, $idUsuario);

    Respuesta::exito($politica, 200);
}

// =========================================================================
// RF-FIN-03: Excepciones / Becas
// =========================================================================

function listarExcepcionesCobro(array $peticion, ?ConfiguracionFinancieraService $service = null): void
{
    $service ??= resolverConfiguracionFinancieraService();
    [$idAcademia] = exigirContextoFinanzas();
    [$limite, $offset] = extraerPaginacionFinanzas($peticion, 50);

    $idJugador = isset($peticion['query']['id_jugador']) && trim((string)$peticion['query']['id_jugador']) !== ''
        ? validarUuidFinanzas((string)$peticion['query']['id_jugador'], 'jugador')
        : null;
    $tipo = isset($peticion['query']['tipo_excepcion']) && trim((string)$peticion['query']['tipo_excepcion']) !== ''
        ? strtolower(trim((string)$peticion['query']['tipo_excepcion']))
        : null;
    $soloVigentes = filter_var($peticion['query']['solo_vigentes'] ?? false, FILTER_VALIDATE_BOOLEAN);

    Respuesta::exito($service->listarExcepciones($idAcademia, $idJugador, $tipo, $soloVigentes, $limite, $offset), 200);
}

function crearExcepcionCobro(array $peticion, ?ConfiguracionFinancieraService $service = null): void
{
    $service ??= resolverConfiguracionFinancieraService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $dto = CrearExcepcionCobroDTO::desdePeticion($peticion['body'] ?? []);
    $excepcion = $service->crearExcepcion($dto, $idAcademia, $idUsuario);

    Respuesta::exito($excepcion, 201);
}

function finalizarExcepcionCobro(array $peticion, ?ConfiguracionFinancieraService $service = null): void
{
    $service ??= resolverConfiguracionFinancieraService();
    [$idAcademia, $idUsuario] = exigirContextoFinanzas();

    $id = validarUuidFinanzas((string)($peticion['params']['id'] ?? ''), 'excepción de cobro');
    $vigenteHasta = isset($peticion['body']['vigente_hasta'])
        ? trim((string)$peticion['body']['vigente_hasta'])
        : null;

    $excepcion = $service->finalizarExcepcion($id, $vigenteHasta, $idAcademia, $idUsuario);

    Respuesta::exito($excepcion, 200);
}

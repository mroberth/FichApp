<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\DecimalMath;
use App\Core\Env;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\CrearExcepcionCobroDTO;
use App\DTOs\CrearTasaCambioDTO;
use App\DTOs\GuardarPoliticaCobranzaDTO;
use App\Repositories\AuditoriaRepository;
use App\Repositories\ExcepcionCobroRepository;
use App\Repositories\JugadorRepository;
use App\Repositories\PoliticaCobranzaRepository;
use App\Repositories\TasaCambioRepository;
use Closure;

final class ConfiguracionFinancieraService
{
    public function __construct(
        private TasaCambioRepository $tasaRepo,
        private PoliticaCobranzaRepository $politicaRepo,
        private ExcepcionCobroRepository $excepcionRepo,
        private JugadorRepository $jugadorRepo,
        private AuditoriaRepository $auditoriaRepo,
        private Database $db,
        private ?Closure $httpClient = null
    ) {}

    // =========================================================================
    // RF-FIN-01: Tasas de Cambio Bimonetarias (USD/VES)
    // =========================================================================

    public function listarTasas(string $idAcademia, int $limite = 30, int $offset = 0): array
    {
        $limite = max(1, min(100, $limite));
        $offset = max(0, $offset);

        return [
            'tasa_vigente' => $this->tasaRepo->obtenerVigente($idAcademia),
            'total' => $this->tasaRepo->contarPorAcademia($idAcademia),
            'tasas' => $this->tasaRepo->listarPorAcademia($idAcademia, $limite, $offset)
        ];
    }

    public function obtenerTasaVigente(string $idAcademia): array
    {
        $tasa = $this->tasaRepo->obtenerVigente($idAcademia);
        if (!$tasa) {
            throw new ExcepcionApi(
                'No existe una tasa de cambio USD/VES registrada para esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        return $tasa;
    }

    public function registrarTasaManual(
        CrearTasaCambioDTO $dto,
        string $idAcademia,
        string $idUsuario
    ): array {
        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $tasa = $this->tasaRepo->crear([
                'id_academia' => $idAcademia,
                'moneda_base' => $dto->monedaBase,
                'moneda_cotizada' => $dto->monedaCotizada,
                'valor_tasa' => $dto->valorTasa,
                'vigente_desde' => $dto->vigenteDesde,
                'fuente' => $dto->fuente,
                'id_usuario_registro' => $idUsuario
            ]);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'REGISTRAR_TASA_CAMBIO',
                'tasa_cambio',
                $tasa['id'],
                [
                    'valor_tasa' => $tasa['valor_tasa'],
                    'fuente' => $tasa['fuente'],
                    'vigente_desde' => $tasa['vigente_desde']
                ]
            );

            $pdo->commit();
            return $tasa;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function sincronizarTasaBcvExterna(string $idAcademia, string $idUsuario): array
    {
        $tasaHoy = $this->tasaRepo->buscarSincronizadaHoy($idAcademia);
        if ($tasaHoy !== null) {
            return array_merge($tasaHoy, [
                'ya_actualizada' => true,
                'mensaje' => 'La tasa BCV ya fue sincronizada el día de hoy.'
            ]);
        }

        $url = trim((string)Env::obtener('BCV_API_URL', ''));
        if ($url === '') {
            throw new ExcepcionApi(
                'La variable de entorno BCV_API_URL no está configurada en el servidor.',
                ErrorCodes::ERROR_INTERNO_SERVIDOR,
                500
            );
        }

        $timeout = max(3, min(30, (int)Env::obtener('BCV_API_TIMEOUT', '10')));
        $respuestaRaw = $this->ejecutarPeticionExterna($url, $timeout);

        $json = json_decode($respuestaRaw, true);
        if (!is_array($json)) {
            throw new ExcepcionApi(
                'La API externa de tasa BCV devolvió una respuesta inválida.',
                ErrorCodes::DATOS_INVALIDOS,
                502
            );
        }

        $valorExtraido = $this->extraerValorTasaDeJson($json);
        if ($valorExtraido === null) {
            throw new ExcepcionApi(
                'No se encontró un valor numérico de tasa USD/VES en la respuesta de la API externa.',
                ErrorCodes::DATOS_INVALIDOS,
                502
            );
        }

        $fechaActualizacion = $json['fechaActualizacion']
            ?? $json['fecha']
            ?? $json['updated_at']
            ?? date('c');

        $dto = CrearTasaCambioDTO::desdePeticion([
            'moneda_base' => 'USD',
            'moneda_cotizada' => 'VES',
            'valor_tasa' => $valorExtraido,
            'vigente_desde' => is_string($fechaActualizacion) ? $fechaActualizacion : date('c'),
            'fuente' => 'BCV_API'
        ]);

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $tasa = $this->tasaRepo->crear([
                'id_academia' => $idAcademia,
                'moneda_base' => $dto->monedaBase,
                'moneda_cotizada' => $dto->monedaCotizada,
                'valor_tasa' => $dto->valorTasa,
                'vigente_desde' => $dto->vigenteDesde,
                'fuente' => $dto->fuente,
                'id_usuario_registro' => $idUsuario
            ]);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'SINCRONIZAR_TASA_BCV',
                'tasa_cambio',
                $tasa['id'],
                [
                    'valor_tasa' => $tasa['valor_tasa'],
                    'fuente' => $tasa['fuente'],
                    'url_origen' => $url
                ]
            );

            $pdo->commit();
            return array_merge($tasa, ['ya_actualizada' => false]);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    // =========================================================================
    // RF-FIN-02: Políticas de Cobranza
    // =========================================================================

    public function listarPoliticas(
        string $idAcademia,
        bool $soloVigentes = false,
        int $limite = 50,
        int $offset = 0
    ): array {
        $limite = max(1, min(100, $limite));
        $offset = max(0, $offset);

        return [
            'politica_vigente' => $this->politicaRepo->obtenerVigente($idAcademia),
            'total' => $this->politicaRepo->contarPorAcademia($idAcademia, $soloVigentes),
            'politicas' => $this->politicaRepo->listarPorAcademia($idAcademia, $soloVigentes, $limite, $offset)
        ];
    }

    public function obtenerPoliticaVigente(string $idAcademia): array
    {
        $politica = $this->politicaRepo->obtenerVigente($idAcademia);
        if (!$politica) {
            throw new ExcepcionApi(
                'No existe una política de cobranza vigente configurada para esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        return $politica;
    }

    public function crearPolitica(
        GuardarPoliticaCobranzaDTO $dto,
        string $idAcademia,
        string $idUsuario
    ): array {
        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            if ($dto->cerrarAnterior) {
                $this->politicaRepo->cerrarVigenciasAbiertasAnteriores($idAcademia, $dto->vigenteDesde);
            }

            $politica = $this->politicaRepo->crear([
                'id_academia' => $idAcademia,
                'nombre' => $dto->nombre,
                'monto_ordinario_usd' => $dto->montoOrdinarioUsd,
                'aplica_pronto_pago' => $dto->aplicaProntoPago,
                'monto_pronto_pago_usd' => $dto->montoProntoPagoUsd,
                'dia_limite_pronto_pago' => $dto->diaLimiteProntoPago,
                'dia_vencimiento_ordinario' => $dto->diaVencimientoOrdinario,
                'vigente_desde' => $dto->vigenteDesde,
                'vigente_hasta' => $dto->vigenteHasta,
                'id_usuario_creador' => $idUsuario
            ]);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'CREAR_POLITICA_COBRANZA',
                'politica_cobranza',
                $politica['id'],
                [
                    'nombre' => $politica['nombre'],
                    'monto_ordinario_usd' => $politica['monto_ordinario_usd'],
                    'aplica_pronto_pago' => $politica['aplica_pronto_pago'],
                    'monto_pronto_pago_usd' => $politica['monto_pronto_pago_usd']
                ]
            );

            $pdo->commit();
            return $politica;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function actualizarPolitica(
        string $id,
        GuardarPoliticaCobranzaDTO $dto,
        string $idAcademia,
        string $idUsuario
    ): array {
        $existente = $this->politicaRepo->buscarPorIdYAcademia($id, $idAcademia);
        if (!$existente) {
            throw new ExcepcionApi(
                'La política de cobranza solicitada no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $actualizada = $this->politicaRepo->actualizar($id, $idAcademia, [
                'nombre' => $dto->nombre,
                'monto_ordinario_usd' => $dto->montoOrdinarioUsd,
                'aplica_pronto_pago' => $dto->aplicaProntoPago,
                'monto_pronto_pago_usd' => $dto->montoProntoPagoUsd,
                'dia_limite_pronto_pago' => $dto->diaLimiteProntoPago,
                'dia_vencimiento_ordinario' => $dto->diaVencimientoOrdinario,
                'vigente_desde' => $dto->vigenteDesde,
                'vigente_hasta' => $dto->vigenteHasta
            ]);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'ACTUALIZAR_POLITICA_COBRANZA',
                'politica_cobranza',
                $id,
                [
                    'anterior' => [
                        'monto_ordinario_usd' => $existente['monto_ordinario_usd'],
                        'aplica_pronto_pago' => $existente['aplica_pronto_pago'],
                        'monto_pronto_pago_usd' => $existente['monto_pronto_pago_usd']
                    ],
                    'nuevo' => [
                        'monto_ordinario_usd' => $actualizada['monto_ordinario_usd'],
                        'aplica_pronto_pago' => $actualizada['aplica_pronto_pago'],
                        'monto_pronto_pago_usd' => $actualizada['monto_pronto_pago_usd']
                    ]
                ]
            );

            $pdo->commit();
            return $actualizada;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    // =========================================================================
    // RF-FIN-03: Excepciones Arancelarias (Becas / Exoneraciones)
    // =========================================================================

    public function listarExcepciones(
        string $idAcademia,
        ?string $idJugador = null,
        ?string $tipoExcepcion = null,
        bool $soloVigentes = false,
        int $limite = 50,
        int $offset = 0
    ): array {
        $limite = max(1, min(100, $limite));
        $offset = max(0, $offset);

        return [
            'total' => $this->excepcionRepo->contarPorAcademia($idAcademia, $idJugador, $tipoExcepcion, $soloVigentes),
            'excepciones' => $this->excepcionRepo->listarPorAcademia($idAcademia, $idJugador, $tipoExcepcion, $soloVigentes, $limite, $offset)
        ];
    }

    public function crearExcepcion(
        CrearExcepcionCobroDTO $dto,
        string $idAcademia,
        string $idUsuario
    ): array {
        $jugador = $this->jugadorRepo->buscarPorIdYAcademia($dto->idJugador, $idAcademia);
        if (!$jugador) {
            throw new ExcepcionApi(
                'El atleta seleccionado no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $this->excepcionRepo->cerrarVigenciasAbiertasJugador($dto->idJugador, $idAcademia, $dto->vigenteDesde);

            $excepcion = $this->excepcionRepo->crear([
                'id_academia' => $idAcademia,
                'id_jugador' => $dto->idJugador,
                'tipo_excepcion' => $dto->tipoExcepcion,
                'monto_mensual_usd' => $dto->montoMensualUsd,
                'permite_pronto_pago' => $dto->permiteProntoPago,
                'monto_pronto_pago_usd' => $dto->montoProntoPagoUsd,
                'vigente_desde' => $dto->vigenteDesde,
                'vigente_hasta' => $dto->vigenteHasta,
                'motivo' => $dto->motivo,
                'id_usuario_aprobador' => $idUsuario
            ]);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'CREAR_EXCEPCION_COBRO',
                'excepcion_cobro_jugador',
                $excepcion['id'],
                [
                    'id_jugador' => $dto->idJugador,
                    'tipo_excepcion' => $dto->tipoExcepcion,
                    'monto_mensual_usd' => $dto->montoMensualUsd,
                    'motivo' => $dto->motivo
                ]
            );

            $pdo->commit();
            $excepcion['jugador_nombre'] = $jugador['nombre'];
            $excepcion['jugador_apellido'] = $jugador['apellido'];
            return $excepcion;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function finalizarExcepcion(
        string $id,
        ?string $vigenteHasta,
        string $idAcademia,
        string $idUsuario
    ): array {
        $existente = $this->excepcionRepo->buscarPorIdYAcademia($id, $idAcademia);
        if (!$existente) {
            throw new ExcepcionApi(
                'La beca o excepción solicitada no existe en esta academia.',
                ErrorCodes::RECURSO_NO_ENCONTRADO,
                404
            );
        }

        $fechaFin = $vigenteHasta !== null && $vigenteHasta !== '' ? $vigenteHasta : date('Y-m-d');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $fechaFin)) {
            throw new ExcepcionApi(
                'La fecha vigente_hasta debe tener formato YYYY-MM-DD.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        if ($fechaFin < $existente['vigente_desde']) {
            $fechaFin = $existente['vigente_desde'];
        }

        $pdo = $this->db->obtenerPdo();
        $pdo->beginTransaction();

        try {
            $actualizada = $this->excepcionRepo->finalizarVigencia($id, $idAcademia, $fechaFin);

            $this->auditoriaRepo->registrar(
                $idAcademia,
                $idUsuario,
                'FINALIZAR_EXCEPCION_COBRO',
                'excepcion_cobro_jugador',
                $id,
                [
                    'id_jugador' => $existente['id_jugador'],
                    'vigente_hasta' => $fechaFin
                ]
            );

            $pdo->commit();
            return $actualizada;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    // =========================================================================
    // Helpers de consulta externa BCV
    // =========================================================================

    private function ejecutarPeticionExterna(string $url, int $timeout): string
    {
        if ($this->httpClient !== null) {
            return (string)($this->httpClient)($url, $timeout);
        }

        if (function_exists('curl_init')) {
            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_TIMEOUT => $timeout,
                CURLOPT_CONNECTTIMEOUT => min(5, $timeout),
                CURLOPT_HTTPHEADER => [
                    'Accept: application/json',
                    'User-Agent: FichApp-Backend/1.0'
                ]
            ]);

            $body = curl_exec($ch);
            $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $error = curl_error($ch);
            curl_close($ch);

            if ($body === false || $httpCode < 200 || $httpCode >= 300) {
                throw new ExcepcionApi(
                    'No se pudo consultar la API externa de tasa BCV: ' . ($error !== '' ? $error : "HTTP {$httpCode}"),
                    ErrorCodes::ERROR_INTERNO_SERVIDOR,
                    502
                );
            }

            return (string)$body;
        }

        $contexto = stream_context_create([
            'http' => [
                'method' => 'GET',
                'timeout' => $timeout,
                'header' => "Accept: application/json\r\nUser-Agent: FichApp-Backend/1.0\r\n"
            ]
        ]);

        $body = @file_get_contents($url, false, $contexto);
        if ($body === false) {
            throw new ExcepcionApi(
                'No se pudo consultar la API externa de tasa BCV.',
                ErrorCodes::ERROR_INTERNO_SERVIDOR,
                502
            );
        }

        return $body;
    }

    private function extraerValorTasaDeJson(array $json): ?string
    {
        $candidatos = [
            $json['promedio'] ?? null,
            $json['valor_tasa'] ?? null,
            $json['tasa'] ?? null,
            $json['venta'] ?? null,
            $json['price'] ?? null,
            $json['monitors']['bcv']['price'] ?? null,
            $json['data']['promedio'] ?? null,
            $json['data']['valor_tasa'] ?? null
        ];

        foreach ($candidatos as $candidato) {
            if ($candidato === null || $candidato === '') {
                continue;
            }

            if (is_int($candidato) || is_float($candidato)) {
                $cadena = sprintf('%.8F', $candidato);
                if (DecimalMath::esMayor($cadena, '0', DecimalMath::ESCALA_TASA)) {
                    return $cadena;
                }
            } elseif (is_string($candidato)) {
                $limpia = str_replace(',', '.', trim($candidato));
                if (is_numeric($limpia) && DecimalMath::esMayor($limpia, '0', DecimalMath::ESCALA_TASA)) {
                    return DecimalMath::redondear($limpia, DecimalMath::ESCALA_TASA);
                }
            }
        }

        return null;
    }
}

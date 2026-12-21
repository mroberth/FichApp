<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\DecimalMath;
use App\DTOs\ConsultarReporteAsistenciaDTO;
use App\DTOs\ConsultarReporteDeportivoDTO;
use App\Repositories\AcademiaRepository;
use App\Repositories\CategoriaRepository;
use App\Repositories\NotificacionRepository;
use App\Repositories\ObligacionRepository;
use App\Repositories\ReporteAsistenciaRepository;
use App\Repositories\ReporteDeportivoRepository;
use App\Repositories\TasaCambioRepository;
use App\Repositories\TemporadaRepository;
use DateTimeImmutable;
use DateTimeZone;

final class NotificacionService
{
    public const ZONA_HORARIA_DEFAULT = 'America/Caracas';
    public const DIAS_SIN_SESION_ALERTA = 7;

    private const PRIORIDAD_NIVEL = [
        'peligro' => 1,
        'advertencia' => 2,
        'info' => 3,
    ];

    public function __construct(
        private ?TasaCambioRepository $tasaCambioRepo = null,
        private ?ObligacionRepository $obligacionRepo = null,
        private ?CategoriaRepository $categoriaRepo = null,
        private ?TemporadaRepository $temporadaRepo = null,
        private ?ReporteAsistenciaRepository $reporteAsistenciaRepo = null,
        private ?ReporteDeportivoRepository $reporteDeportivoRepo = null,
        private ?NotificacionRepository $notificacionRepo = null,
        private ?AcademiaRepository $academiaRepo = null
    ) {}

    public function listarParaUsuario(
        string $rol,
        ?string $idAcademia,
        string $idUsuario,
        ?DateTimeImmutable $ahora = null
    ): array {
        $momento = ($ahora ?? new DateTimeImmutable('now'))
            ->setTimezone(new DateTimeZone(self::ZONA_HORARIA_DEFAULT));

        if ($rol === 'superadmin') {
            return $this->listarBackoffice($momento);
        }

        if ($idAcademia === null || $idAcademia === '') {
            return $this->construirRespuesta($rol, [], $momento);
        }

        $items = $rol === 'administrador'
            ? $this->construirAlertasAdministrador($idAcademia, $momento)
            : $this->construirAlertasEntrenador($idAcademia, $idUsuario, $momento);

        return $this->construirRespuesta($rol, $items, $momento);
    }

    public function listarBackoffice(?DateTimeImmutable $ahora = null): array
    {
        $momento = ($ahora ?? new DateTimeImmutable('now'))
            ->setTimezone(new DateTimeZone(self::ZONA_HORARIA_DEFAULT));
        $fechaHoy = $momento->format('Y-m-d');
        $items = [];

        if ($this->academiaRepo !== null) {
            $metricas = $this->academiaRepo->obtenerMetricasGlobales();
            $totales = $metricas['totales'] ?? [];

            $sinAdmin = (int)($totales['academias_sin_admin_activo'] ?? 0);
            $suspendidas = (int)($totales['academias_suspendidas'] ?? 0);
            $inactivas = (int)($totales['academias_inactivas'] ?? 0);
            $activas = (int)($totales['academias_activas'] ?? 0);

            if ($sinAdmin > 0) {
                $items[] = $this->crearItem(
                    id: "academias_sin_admin:{$fechaHoy}",
                    nivel: 'peligro',
                    dominio: 'backoffice',
                    titulo: $sinAdmin === 1
                        ? 'Academia activa sin administrador'
                        : 'Academias activas sin administrador',
                    descripcion: $sinAdmin === 1
                        ? 'Hay 1 academia activa sin un administrador habilitado para operar.'
                        : "Hay {$sinAdmin} academias activas sin administradores habilitados para operar.",
                    ruta: '/(app)/academias',
                    contador: $sinAdmin
                );
            }

            if ($suspendidas > 0) {
                $items[] = $this->crearItem(
                    id: "academias_suspendidas:{$fechaHoy}",
                    nivel: 'advertencia',
                    dominio: 'backoffice',
                    titulo: $suspendidas === 1
                        ? 'Academia suspendida'
                        : 'Academias suspendidas',
                    descripcion: $suspendidas === 1
                        ? 'Hay 1 academia con acceso suspendido en la plataforma.'
                        : "Hay {$suspendidas} academias con acceso suspendido en la plataforma.",
                    ruta: '/(app)/academias',
                    contador: $suspendidas,
                    parametros: ['estado' => 'suspendido']
                );
            }

            if ($inactivas > 0) {
                $items[] = $this->crearItem(
                    id: "academias_inactivas:{$fechaHoy}",
                    nivel: 'info',
                    dominio: 'backoffice',
                    titulo: $inactivas === 1
                        ? 'Academia inactiva'
                        : 'Academias inactivas',
                    descripcion: $inactivas === 1
                        ? 'Hay 1 academia marcada como inactiva.'
                        : "Hay {$inactivas} academias marcadas como inactivas.",
                    ruta: '/(app)/academias',
                    contador: $inactivas,
                    parametros: ['estado' => 'inactivo']
                );
            }

            if ($activas === 0 && $sinAdmin === 0 && $suspendidas === 0) {
                $items[] = $this->crearItem(
                    id: "sin_academias_activas:{$fechaHoy}",
                    nivel: 'info',
                    dominio: 'backoffice',
                    titulo: 'Sin academias activas',
                    descripcion: 'Aún no hay academias activas registradas en la plataforma.',
                    ruta: '/(app)/academias'
                );
            }
        }

        return $this->construirRespuesta('superadmin', $items, $momento);
    }

    private function construirAlertasAdministrador(string $idAcademia, DateTimeImmutable $momento): array
    {
        $fechaHoy = $momento->format('Y-m-d');
        $inicioMes = $momento->format('Y-m-01');
        $hace30Dias = $momento->modify('-30 days')->format('Y-m-d');
        $anioActual = (int)$momento->format('Y');
        $items = [];

        // 1. Tasa oficial BCV vigente y sincronización del día
        if ($this->tasaCambioRepo !== null) {
            $tasaVigente = $this->tasaCambioRepo->obtenerVigente($idAcademia);
            $sincronizadaHoy = $this->tasaCambioRepo->buscarSincronizadaHoy($idAcademia);

            if ($tasaVigente === null) {
                $items[] = $this->crearItem(
                    id: "tasa_bcv_sin_registro:{$fechaHoy}",
                    nivel: 'peligro',
                    dominio: 'finanzas',
                    titulo: 'Sin tasa oficial BCV registrada',
                    descripcion: 'Registra o sincroniza la tasa USD/VES para calcular cobros en bolívares.',
                    ruta: '/(app)/finanzas-config',
                    parametros: ['tab' => 'tasas']
                );
            } elseif ($sincronizadaHoy === null && !$this->esMismaFechaCaracas($tasaVigente['creado_en'] ?? ($tasaVigente['vigente_desde'] ?? null), $fechaHoy)) {
                $valorTasa = DecimalMath::redondear((string)($tasaVigente['valor_tasa'] ?? '0'), 2);
                $items[] = $this->crearItem(
                    id: "tasa_bcv_pendiente:{$fechaHoy}",
                    nivel: 'advertencia',
                    dominio: 'finanzas',
                    titulo: 'Tasa BCV sin actualizar hoy',
                    descripcion: "La tasa vigente ({$valorTasa} Bs./USD) no ha sido sincronizada hoy.",
                    ruta: '/(app)/finanzas-config',
                    parametros: ['tab' => 'tasas']
                );
            }
        }

        // 2. Obligaciones vencidas y monto total en mora (bcmath / DecimalMath)
        if ($this->obligacionRepo !== null) {
            $cartera = $this->obligacionRepo->obtenerResumenCartera($idAcademia, $inicioMes, $fechaHoy);
            $vencidas = (int)($cartera['obligaciones_vencidas'] ?? 0);
            $totalVencido = DecimalMath::redondear((string)($cartera['total_vencido_usd'] ?? '0.00'), 2);
            $morosos = (int)($cartera['atletas_morosos'] ?? 0);

            if ($vencidas > 0 || DecimalMath::esMayor($totalVencido, '0.00', 2)) {
                $textoAtletas = $morosos > 0
                    ? " en {$morosos} " . ($morosos === 1 ? 'atleta' : 'atletas')
                    : '';
                $items[] = $this->crearItem(
                    id: "obligaciones_vencidas:{$fechaHoy}",
                    nivel: 'peligro',
                    dominio: 'finanzas',
                    titulo: $vencidas === 1 ? 'Obligación vencida en mora' : 'Obligaciones vencidas en mora',
                    descripcion: "Hay {$vencidas} " . ($vencidas === 1 ? 'obligación vencida' : 'obligaciones vencidas')
                        . " por \${$totalVencido} USD{$textoAtletas}.",
                    ruta: '/(app)/obligaciones',
                    contador: $vencidas,
                    parametros: ['estado' => 'vencida']
                );
            }
        }

        // 3. Transición anual de categorías pendiente (Sub-XX ↔ año base)
        if ($this->categoriaRepo !== null) {
            $categorias = $this->categoriaRepo->listarPorAcademia($idAcademia, null, 'activo');
            $desfasadas = 0;

            foreach ($categorias as $categoria) {
                $anioBase = isset($categoria['anio_base']) && $categoria['anio_base'] !== null
                    ? (int)$categoria['anio_base']
                    : null;
                $nombre = (string)($categoria['nombre'] ?? '');

                if ($anioBase === null) {
                    continue;
                }

                if (preg_match('/\bsub[\s\-]*(\d+)\b/i', $nombre, $coincidencia) === 1) {
                    $subNombre = (int)$coincidencia[1];
                    $subEsperada = $anioActual - $anioBase + 1;
                    if ($subNombre !== $subEsperada) {
                        $desfasadas++;
                    }
                }
            }

            if ($desfasadas > 0) {
                $items[] = $this->crearItem(
                    id: "transicion_categorias:{$anioActual}",
                    nivel: 'advertencia',
                    dominio: 'estructura',
                    titulo: 'Transición anual de categorías pendiente',
                    descripcion: $desfasadas === 1
                        ? "Hay 1 categoría cuyo nombre no coincide con su año base en {$anioActual}."
                        : "Hay {$desfasadas} categorías cuyo nombre no coincide con su año base en {$anioActual}.",
                    ruta: '/(app)/estructura',
                    contador: $desfasadas,
                    parametros: ['tab' => 'categorias']
                );
            }
        }

        // 4. Temporada activa no configurada
        if ($this->temporadaRepo !== null) {
            $temporadaActiva = $this->temporadaRepo->buscarActivaPorAcademia($idAcademia);
            if ($temporadaActiva === null) {
                $items[] = $this->crearItem(
                    id: "temporada_activa_ausente:{$fechaHoy}",
                    nivel: 'info',
                    dominio: 'estructura',
                    titulo: 'Sin temporada activa',
                    descripcion: 'Activa una temporada vigente para habilitar planteles y pases de lista.',
                    ruta: '/(app)/estructura',
                    parametros: ['tab' => 'temporadas']
                );
            }
        }

        // 5. Vigencia de certificados médicos de atletas activos
        if ($this->reporteDeportivoRepo !== null) {
            $filtrosDeportivos = ConsultarReporteDeportivoDTO::desdeQuery(['estado_atleta' => 'activo']);
            $resumenMedico = $this->reporteDeportivoRepo->obtenerResumenAtletas($idAcademia, $filtrosDeportivos, null);
            $this->agregarAlertasMedicas($items, $resumenMedico, $fechaHoy, '/(app)/atletas');
        }

        // 6. Alertas de ausencias recurrentes (últimos 30 días)
        if ($this->reporteAsistenciaRepo !== null) {
            $filtrosAsistencia = ConsultarReporteAsistenciaDTO::desdeQuery([
                'fecha_desde' => $hace30Dias,
                'fecha_hasta' => $fechaHoy,
            ]);
            $atletas = $this->reporteAsistenciaRepo->obtenerPorAtleta($idAcademia, $filtrosAsistencia, 40);
            $totalAlertas = 0;

            foreach ($atletas as $fila) {
                $totalReg = (int)($fila['total_registros'] ?? 0);
                $totalAsistio = (int)($fila['total_asistio'] ?? 0);
                $totalFaltas = (int)($fila['total_no_asistio'] ?? 0);

                $esAlerta = $totalFaltas >= ReporteAsistenciaService::UMBRAL_FALTAS_ALERTA;
                if (!$esAlerta && $totalReg >= 2) {
                    $asistenciaPct = DecimalMath::redondear(
                        DecimalMath::multiplicar(
                            DecimalMath::dividir((string)$totalAsistio, (string)$totalReg, 4),
                            '100',
                            4
                        ),
                        1
                    );
                    $esAlerta = DecimalMath::esMenor(
                        $asistenciaPct,
                        ReporteAsistenciaService::UMBRAL_ASISTENCIA_BAJA_PCT,
                        1
                    );
                }

                if ($esAlerta) {
                    $totalAlertas++;
                }
            }

            if ($totalAlertas > 0) {
                $items[] = $this->crearItem(
                    id: "ausencias_recurrentes:{$fechaHoy}",
                    nivel: 'advertencia',
                    dominio: 'asistencia',
                    titulo: $totalAlertas === 1
                        ? 'Atleta con ausencias recurrentes'
                        : 'Atletas con ausencias recurrentes',
                    descripcion: $totalAlertas === 1
                        ? '1 atleta presenta ausencias recurrentes en los últimos 30 días.'
                        : "{$totalAlertas} atletas presentan ausencias recurrentes en los últimos 30 días.",
                    ruta: '/(app)/reportes',
                    contador: $totalAlertas,
                    parametros: ['tab' => 'asistencia']
                );
            }
        }

        return $items;
    }

    private function construirAlertasEntrenador(
        string $idAcademia,
        string $idUsuario,
        DateTimeImmutable $momento
    ): array {
        $fechaHoy = $momento->format('Y-m-d');
        $items = [];

        if ($this->notificacionRepo === null) {
            return $items;
        }

        $temporadaActiva = $this->temporadaRepo?->buscarActivaPorAcademia($idAcademia);
        $idTemporada = $temporadaActiva !== null ? (string)$temporadaActiva['id'] : null;

        // 1. Equipos asignados sin sesiones registradas recientemente
        $equipos = $this->notificacionRepo->obtenerEquiposEntrenadorConUltimaSesion(
            $idAcademia,
            $idUsuario,
            $idTemporada
        );
        $fechaLimite = $momento->modify('-' . self::DIAS_SIN_SESION_ALERTA . ' days')->format('Y-m-d');

        foreach ($equipos as $equipo) {
            $ultimaFecha = $equipo['ultima_sesion_fecha'] ?? null;
            $sinSesionReciente = $ultimaFecha === null || $ultimaFecha < $fechaLimite;

            if ($sinSesionReciente) {
                $idEquipo = (string)$equipo['id_equipo'];
                $nombreEquipo = (string)$equipo['equipo_nombre'];
                $descripcion = $ultimaFecha === null
                    ? "{$nombreEquipo} aún no tiene sesiones de asistencia registradas."
                    : "{$nombreEquipo} no registra sesiones desde hace más de " . self::DIAS_SIN_SESION_ALERTA . ' días.';

                $items[] = $this->crearItem(
                    id: "equipo_sin_sesion:{$idEquipo}:{$fechaHoy}",
                    nivel: 'advertencia',
                    dominio: 'asistencia',
                    titulo: "Pase de lista pendiente · {$nombreEquipo}",
                    descripcion: $descripcion,
                    ruta: '/(app)/asistencia',
                    parametros: ['id_equipo' => $idEquipo]
                );
            }
        }

        // 2. Alertas médicas de sus planteles asignados (estrictamente aislado)
        $resumenMedico = $this->notificacionRepo->obtenerResumenMedicoPlantelesEntrenador(
            $idAcademia,
            $idUsuario,
            $idTemporada
        );
        $this->agregarAlertasMedicas($items, $resumenMedico, $fechaHoy, '/(app)/deportivo');

        return $items;
    }

    private function agregarAlertasMedicas(
        array &$items,
        array $resumenMedico,
        string $fechaHoy,
        string $ruta
    ): void {
        $vencidos = (int)($resumenMedico['med_vencido'] ?? 0);
        $sinFicha = (int)($resumenMedico['med_sin_ficha'] ?? 0);
        $sinCertificado = (int)($resumenMedico['med_sin_certificado'] ?? 0);
        $incompletas = $sinFicha + $sinCertificado;
        $porVencer = (int)($resumenMedico['med_por_vencer'] ?? 0);

        if ($vencidos > 0) {
            $items[] = $this->crearItem(
                id: "certificados_medicos_vencidos:{$fechaHoy}",
                nivel: 'peligro',
                dominio: 'deportivo',
                titulo: $vencidos === 1 ? 'Certificado médico vencido' : 'Certificados médicos vencidos',
                descripcion: $vencidos === 1
                    ? '1 atleta activo tiene su certificado médico vencido (más de 12 meses).'
                    : "{$vencidos} atletas activos tienen su certificado médico vencido (más de 12 meses).",
                ruta: $ruta,
                contador: $vencidos
            );
        }

        if ($incompletas > 0) {
            $items[] = $this->crearItem(
                id: "fichas_medicas_incompletas:{$fechaHoy}",
                nivel: 'advertencia',
                dominio: 'deportivo',
                titulo: $incompletas === 1 ? 'Ficha médica incompleta' : 'Fichas médicas incompletas',
                descripcion: "{$incompletas} " . ($incompletas === 1 ? 'atleta no tiene' : 'atletas no tienen')
                    . ' ficha médica o fecha de certificado registrada.',
                ruta: $ruta,
                contador: $incompletas
            );
        }

        if ($porVencer > 0) {
            $items[] = $this->crearItem(
                id: "certificados_medicos_por_vencer:{$fechaHoy}",
                nivel: 'info',
                dominio: 'deportivo',
                titulo: $porVencer === 1
                    ? 'Certificado médico por vencer'
                    : 'Certificados médicos por vencer',
                descripcion: $porVencer === 1
                    ? '1 certificado médico vence en los próximos 30 días.'
                    : "{$porVencer} certificados médicos vencen en los próximos 30 días.",
                ruta: $ruta,
                contador: $porVencer
            );
        }
    }

    private function crearItem(
        string $id,
        string $nivel,
        string $dominio,
        string $titulo,
        string $descripcion,
        string $ruta,
        ?int $contador = null,
        ?array $parametros = null
    ): array {
        $item = [
            'id' => $id,
            'nivel' => $nivel,
            'dominio' => $dominio,
            'titulo' => $titulo,
            'descripcion' => $descripcion,
            'ruta' => $ruta,
        ];

        if ($contador !== null) {
            $item['contador'] = $contador;
        }

        if ($parametros !== null && $parametros !== []) {
            $item['parametros'] = $parametros;
        }

        return $item;
    }

    private function construirRespuesta(string $rol, array $items, DateTimeImmutable $momento): array
    {
        $ordenados = array_values($items);
        $indices = array_flip(array_column($ordenados, 'id'));

        usort($ordenados, static function (array $a, array $b) use ($indices): int {
            $prioA = self::PRIORIDAD_NIVEL[$a['nivel']] ?? 99;
            $prioB = self::PRIORIDAD_NIVEL[$b['nivel']] ?? 99;

            if ($prioA !== $prioB) {
                return $prioA <=> $prioB;
            }

            return ($indices[$a['id']] ?? 0) <=> ($indices[$b['id']] ?? 0);
        });

        $resumen = [
            'peligro' => 0,
            'advertencia' => 0,
            'info' => 0,
        ];

        foreach ($ordenados as $item) {
            if (isset($resumen[$item['nivel']])) {
                $resumen[$item['nivel']]++;
            }
        }

        return [
            'generado_en' => $momento->format('c'),
            'rol' => $rol,
            'total' => count($ordenados),
            'resumen' => $resumen,
            'items' => $ordenados,
        ];
    }

    private function esMismaFechaCaracas(?string $valorTimestamp, string $fechaHoy): bool
    {
        if ($valorTimestamp === null || trim($valorTimestamp) === '') {
            return false;
        }

        try {
            $dt = new DateTimeImmutable($valorTimestamp);
            return $dt->setTimezone(new DateTimeZone(self::ZONA_HORARIA_DEFAULT))->format('Y-m-d') === $fechaHoy;
        } catch (\Exception) {
            return false;
        }
    }
}

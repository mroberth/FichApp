<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\DecimalMath;
use App\DTOs\ConsultarReporteAsistenciaDTO;
use App\Repositories\ReporteAsistenciaRepository;
use App\Repositories\ReporteFinancieroRepository;

final class ReporteAsistenciaService
{
    public const UMBRAL_FALTAS_ALERTA = 2;
    public const UMBRAL_ASISTENCIA_BAJA_PCT = '75.0';

    public function __construct(
        private ReporteAsistenciaRepository $asistenciaRepo,
        private ReporteFinancieroRepository $academiaRepo
    ) {}

    public function generarReporteAsistencia(
        string $idAcademia,
        ConsultarReporteAsistenciaDTO $filtros
    ): array {
        $academia = $this->academiaRepo->obtenerDatosAcademia($idAcademia);
        $resumen = $this->asistenciaRepo->obtenerResumenGeneral($idAcademia, $filtros);
        $porEquipoRaw = $this->asistenciaRepo->obtenerPorEquipo($idAcademia, $filtros);
        $porEntrenadorRaw = $this->asistenciaRepo->obtenerPorEntrenador($idAcademia, $filtros);
        $porAtletaRaw = $this->asistenciaRepo->obtenerPorAtleta($idAcademia, $filtros, 40);
        $tendenciaRaw = $this->asistenciaRepo->obtenerTendencia($idAcademia, $filtros);

        $totalReg = (int)$resumen['total_registros'];
        $totalAsistio = (int)$resumen['total_asistio'];
        $totalNoAsistio = (int)$resumen['total_no_asistio'];
        $totalJustificado = (int)$resumen['total_justificado'];

        $porEquipo = array_map(function (array $fila): array {
            return array_merge($fila, $this->calcularTasas(
                $fila['total_asistio'],
                $fila['total_no_asistio'],
                $fila['total_justificado'],
                $fila['total_registros']
            ));
        }, $porEquipoRaw);

        $porEntrenador = array_map(function (array $fila): array {
            return array_merge($fila, $this->calcularTasas(
                $fila['total_asistio'],
                $fila['total_no_asistio'],
                $fila['total_justificado'],
                $fila['total_registros']
            ));
        }, $porEntrenadorRaw);

        $porAtleta = array_map(function (array $fila): array {
            $tasas = $this->calcularTasas(
                $fila['total_asistio'],
                $fila['total_no_asistio'],
                $fila['total_justificado'],
                $fila['total_registros']
            );
            $alerta = $fila['total_no_asistio'] >= self::UMBRAL_FALTAS_ALERTA
                || ($fila['total_registros'] >= 2 && DecimalMath::esMenor($tasas['asistencia_pct'], self::UMBRAL_ASISTENCIA_BAJA_PCT, 1));

            return array_merge($fila, $tasas, ['alerta_ausencias' => $alerta]);
        }, $porAtletaRaw);

        $alertasAusencias = array_values(array_filter(
            $porAtleta,
            static fn(array $a): bool => $a['alerta_ausencias']
        ));

        $tendencia = array_map(function (array $fila): array {
            return array_merge($fila, $this->calcularTasas(
                $fila['total_asistio'],
                $fila['total_no_asistio'],
                $fila['total_justificado'],
                $fila['total_registros']
            ));
        }, $tendenciaRaw);

        $tasasGenerales = $this->calcularTasas($totalAsistio, $totalNoAsistio, $totalJustificado, $totalReg);

        return [
            'generado_en' => date('c'),
            'academia' => $academia,
            'filtros' => [
                'fecha_desde' => $filtros->fechaDesde,
                'fecha_hasta' => $filtros->fechaHasta,
                'id_temporada' => $filtros->idTemporada,
                'id_categoria' => $filtros->idCategoria,
                'id_equipo' => $filtros->idEquipo,
                'id_entrenador' => $filtros->idEntrenador,
                'estado' => $filtros->estado,
                'agrupacion' => $filtros->agrupacion,
            ],
            'indicadores' => array_merge($resumen, $tasasGenerales, [
                'total_alertas_ausencias' => count($alertasAusencias),
            ]),
            'tendencia' => $tendencia,
            'por_equipo' => $porEquipo,
            'por_entrenador' => $porEntrenador,
            'por_atleta' => $porAtleta,
            'alertas_ausencias' => array_slice($alertasAusencias, 0, 15),
        ];
    }

    /**
     * @return array{asistencia_pct: string, falta_pct: string, justificado_pct: string}
     */
    private function calcularTasas(int $asistio, int $noAsistio, int $justificado, int $total): array
    {
        if ($total <= 0) {
            return [
                'asistencia_pct' => '0.0',
                'falta_pct' => '0.0',
                'justificado_pct' => '0.0',
            ];
        }

        return [
            'asistencia_pct' => $this->porcentaje($asistio, $total),
            'falta_pct' => $this->porcentaje($noAsistio, $total),
            'justificado_pct' => $this->porcentaje($justificado, $total),
        ];
    }

    private function porcentaje(int $parte, int $total): string
    {
        if ($total <= 0) {
            return '0.0';
        }

        return DecimalMath::redondear(
            DecimalMath::multiplicar(
                DecimalMath::dividir((string)$parte, (string)$total, 4),
                '100',
                4
            ),
            1
        );
    }
}

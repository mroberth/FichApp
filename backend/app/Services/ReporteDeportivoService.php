<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\DecimalMath;
use App\DTOs\ConsultarReporteDeportivoDTO;
use App\Repositories\ReporteDeportivoRepository;
use App\Repositories\ReporteFinancieroRepository;

final class ReporteDeportivoService
{
    public function __construct(
        private ReporteDeportivoRepository $deportivoRepo,
        private ReporteFinancieroRepository $academiaRepo
    ) {}

    public function generarReporteDeportivo(
        string $idAcademia,
        ConsultarReporteDeportivoDTO $filtros
    ): array {
        $academia = $this->academiaRepo->obtenerDatosAcademia($idAcademia);
        $temporadaRef = $this->deportivoRepo->obtenerTemporadaReferencia($idAcademia, $filtros->idTemporada);
        $idTemporadaRef = $temporadaRef['id'] ?? $filtros->idTemporada;

        $resumen = $this->deportivoRepo->obtenerResumenAtletas($idAcademia, $filtros, $idTemporadaRef);
        $porCategoriaRaw = $this->deportivoRepo->obtenerDistribucionPorCategoria($idAcademia, $filtros, $idTemporadaRef);
        $porModalidadRaw = $this->deportivoRepo->obtenerDistribucionPorModalidad($idAcademia, $filtros, $idTemporadaRef);
        $ocupacionRaw = $this->deportivoRepo->obtenerOcupacionPlanteles($idAcademia, $filtros, $idTemporadaRef);
        $alertasMedicas = $this->deportivoRepo->obtenerAlertasMedicas($idAcademia, $filtros, $idTemporadaRef, 25);

        $totalAtletas = (int)$resumen['total_atletas'];
        $totalBaseGlobal = 0;
        $totalRefuerzosGlobal = 0;

        foreach ($ocupacionRaw as $equipo) {
            $totalBaseGlobal += (int)$equipo['total_base'];
            $totalRefuerzosGlobal += (int)$equipo['total_refuerzos'];
        }

        $totalAsignaciones = $totalBaseGlobal + $totalRefuerzosGlobal;

        $porCategoria = array_map(function (array $fila) use ($totalAtletas): array {
            return array_merge($fila, [
                'porcentaje' => $this->porcentaje($fila['total_atletas'], $totalAtletas),
            ]);
        }, $porCategoriaRaw);

        $porModalidad = array_map(function (array $fila) use ($totalAtletas): array {
            return array_merge($fila, [
                'porcentaje' => $this->porcentaje($fila['total_atletas'], $totalAtletas),
            ]);
        }, $porModalidadRaw);

        $ocupacionPlanteles = array_map(function (array $fila): array {
            $totalEq = (int)$fila['total_base'] + (int)$fila['total_refuerzos'];
            return array_merge($fila, [
                'base_pct' => $this->porcentaje($fila['total_base'], $totalEq),
                'refuerzo_pct' => $this->porcentaje($fila['total_refuerzos'], $totalEq),
            ]);
        }, $ocupacionRaw);

        $cumplimientoMedicoPct = $this->porcentaje((int)$resumen['med_vigente'], $totalAtletas);
        $alertasMedicasTotal = (int)$resumen['med_sin_ficha']
            + (int)$resumen['med_sin_certificado']
            + (int)$resumen['med_vencido']
            + (int)$resumen['med_por_vencer'];

        return [
            'generado_en' => date('c'),
            'academia' => $academia,
            'temporada_referencia' => $temporadaRef,
            'filtros' => [
                'id_temporada' => $filtros->idTemporada,
                'id_categoria' => $filtros->idCategoria,
                'modalidad' => $filtros->modalidad,
                'id_equipo' => $filtros->idEquipo,
                'estado_atleta' => $filtros->estadoAtleta,
                'estado_medico' => $filtros->estadoMedico,
            ],
            'indicadores' => [
                'total_atletas' => $totalAtletas,
                'activos' => (int)$resumen['activos'],
                'inactivos' => (int)$resumen['inactivos'],
                'retirados' => (int)$resumen['retirados'],
                'asignados_plantel' => (int)$resumen['asignados_plantel'],
                'sin_plantel' => (int)$resumen['sin_plantel'],
                'total_equipos_ocupados' => count($ocupacionRaw),
                'total_base' => $totalBaseGlobal,
                'total_refuerzos' => $totalRefuerzosGlobal,
                'total_asignaciones' => $totalAsignaciones,
                'cumplimiento_medico_pct' => $cumplimientoMedicoPct,
                'total_alertas_medicas' => $alertasMedicasTotal,
            ],
            'por_genero' => [
                'masculino' => [
                    'cantidad' => (int)$resumen['masculinos'],
                    'porcentaje' => $this->porcentaje((int)$resumen['masculinos'], $totalAtletas),
                ],
                'femenino' => [
                    'cantidad' => (int)$resumen['femeninos'],
                    'porcentaje' => $this->porcentaje((int)$resumen['femeninos'], $totalAtletas),
                ],
            ],
            'por_estado' => [
                'activo' => [
                    'cantidad' => (int)$resumen['activos'],
                    'porcentaje' => $this->porcentaje((int)$resumen['activos'], $totalAtletas),
                ],
                'inactivo' => [
                    'cantidad' => (int)$resumen['inactivos'],
                    'porcentaje' => $this->porcentaje((int)$resumen['inactivos'], $totalAtletas),
                ],
                'retirado' => [
                    'cantidad' => (int)$resumen['retirados'],
                    'porcentaje' => $this->porcentaje((int)$resumen['retirados'], $totalAtletas),
                ],
            ],
            'por_categoria' => $porCategoria,
            'por_modalidad' => $porModalidad,
            'ocupacion_planteles' => $ocupacionPlanteles,
            'cumplimiento_medico' => [
                'vigente' => (int)$resumen['med_vigente'],
                'por_vencer' => (int)$resumen['med_por_vencer'],
                'vencido' => (int)$resumen['med_vencido'],
                'sin_certificado' => (int)$resumen['med_sin_certificado'],
                'sin_ficha' => (int)$resumen['med_sin_ficha'],
                'cumplimiento_pct' => $cumplimientoMedicoPct,
            ],
            'alertas_medicas' => $alertasMedicas,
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

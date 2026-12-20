import { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportesService } from '../services/reportesService';

export const OPCIONES_MODALIDAD_REPORTE = [
  { valor: '', etiqueta: 'Todas las modalidades' },
  { valor: 'futbol_campo', etiqueta: 'Fútbol campo' },
  { valor: 'futbol_sala', etiqueta: 'Fútbol sala' },
];

export const OPCIONES_ESTADO_ATLETA_REPORTE = [
  { valor: '', etiqueta: 'Todos los estados' },
  { valor: 'activo', etiqueta: 'Activo' },
  { valor: 'inactivo', etiqueta: 'Inactivo' },
  { valor: 'retirado', etiqueta: 'Retirado' },
];

export const OPCIONES_ESTADO_MEDICO_REPORTE = [
  { valor: '', etiqueta: 'Todos los estados médicos' },
  { valor: 'vigente', etiqueta: 'Vigente' },
  { valor: 'por_vencer', etiqueta: 'Por vencer (30 días)' },
  { valor: 'vencido', etiqueta: 'Vencido (+1 año)' },
  { valor: 'sin_certificado', etiqueta: 'Sin certificado' },
  { valor: 'sin_ficha', etiqueta: 'Sin ficha médica' },
];

export function useReporteDeportivo() {
  const [idTemporada, setIdTemporada] = useState('');
  const [idCategoria, setIdCategoria] = useState('');
  const [modalidad, setModalidad] = useState('');
  const [idEquipo, setIdEquipo] = useState('');
  const [estadoAtleta, setEstadoAtleta] = useState('');
  const [estadoMedico, setEstadoMedico] = useState('');

  const limpiarFiltros = useCallback(() => {
    setIdTemporada('');
    setIdCategoria('');
    setModalidad('');
    setIdEquipo('');
    setEstadoAtleta('');
    setEstadoMedico('');
  }, []);

  const query = useQuery({
    queryKey: [
      'reportes',
      'deportivo',
      idTemporada,
      idCategoria,
      modalidad,
      idEquipo,
      estadoAtleta,
      estadoMedico,
    ],
    queryFn: () =>
      reportesService.obtenerReporteDeportivo({
        idTemporada: idTemporada || undefined,
        idCategoria: idCategoria || undefined,
        modalidad: modalidad || undefined,
        idEquipo: idEquipo || undefined,
        estadoAtleta: estadoAtleta || undefined,
        estadoMedico: estadoMedico || undefined,
      }),
    staleTime: 60 * 1000,
  });

  return {
    reporte: query.data || null,
    cargando: query.isLoading,
    refrescando: query.isRefetching && !query.isLoading,
    error: query.error || null,
    recargar: query.refetch,
    idTemporada,
    setIdTemporada,
    idCategoria,
    setIdCategoria,
    modalidad,
    setModalidad,
    idEquipo,
    setIdEquipo,
    estadoAtleta,
    setEstadoAtleta,
    estadoMedico,
    setEstadoMedico,
    limpiarFiltros,
    filtrosActivosCount: [
      idTemporada,
      idCategoria,
      modalidad,
      idEquipo,
      estadoAtleta,
      estadoMedico,
    ].filter(Boolean).length,
  };
}

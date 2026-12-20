import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportesService } from '../services/reportesService';
import { calcularRangoPreset } from './useReporteFinanzas';

export const OPCIONES_ESTADO_ASISTENCIA = [
  { valor: '', etiqueta: 'Todos los estados' },
  { valor: 'asistio', etiqueta: 'Presente' },
  { valor: 'no_asistio', etiqueta: 'Falta' },
  { valor: 'justificado', etiqueta: 'Justificado' },
];

export function useReporteAsistencia() {
  const rangoInicial = useMemo(() => calcularRangoPreset('este_mes'), []);
  const [preset, setPreset] = useState('este_mes');
  const [fechaDesde, setFechaDesde] = useState(rangoInicial.fechaDesde);
  const [fechaHasta, setFechaHasta] = useState(rangoInicial.fechaHasta);
  const [idTemporada, setIdTemporada] = useState('');
  const [idCategoria, setIdCategoria] = useState('');
  const [idEquipo, setIdEquipo] = useState('');
  const [idEntrenador, setIdEntrenador] = useState('');
  const [estado, setEstado] = useState('');
  const [agrupacion, setAgrupacion] = useState('semanal');

  const seleccionarPreset = useCallback((nuevoPreset) => {
    setPreset(nuevoPreset);
    if (nuevoPreset !== 'personalizado') {
      const rango = calcularRangoPreset(nuevoPreset);
      setFechaDesde(rango.fechaDesde);
      setFechaHasta(rango.fechaHasta);
    }
  }, []);

  const actualizarRangoPersonalizado = useCallback((desde, hasta) => {
    setPreset('personalizado');
    if (desde) {
      setFechaDesde(desde);
    }
    if (hasta) {
      setFechaHasta(hasta);
    }
  }, []);

  const limpiarFiltros = useCallback(() => {
    const rango = calcularRangoPreset('este_mes');
    setPreset('este_mes');
    setFechaDesde(rango.fechaDesde);
    setFechaHasta(rango.fechaHasta);
    setIdTemporada('');
    setIdCategoria('');
    setIdEquipo('');
    setIdEntrenador('');
    setEstado('');
  }, []);

  const rangoValido = Boolean(fechaDesde && fechaHasta && fechaDesde <= fechaHasta);

  const query = useQuery({
    queryKey: [
      'reportes',
      'asistencia',
      fechaDesde,
      fechaHasta,
      idTemporada,
      idCategoria,
      idEquipo,
      idEntrenador,
      estado,
      agrupacion,
    ],
    queryFn: () =>
      reportesService.obtenerReporteAsistencia({
        fechaDesde,
        fechaHasta,
        idTemporada: idTemporada || undefined,
        idCategoria: idCategoria || undefined,
        idEquipo: idEquipo || undefined,
        idEntrenador: idEntrenador || undefined,
        estado: estado || undefined,
        agrupacion,
      }),
    enabled: rangoValido,
    staleTime: 60 * 1000,
  });

  return {
    reporte: query.data || null,
    cargando: query.isLoading,
    refrescando: query.isRefetching && !query.isLoading,
    error: query.error || null,
    recargar: query.refetch,
    preset,
    seleccionarPreset,
    fechaDesde,
    fechaHasta,
    actualizarRangoPersonalizado,
    idTemporada,
    setIdTemporada,
    idCategoria,
    setIdCategoria,
    idEquipo,
    setIdEquipo,
    idEntrenador,
    setIdEntrenador,
    estado,
    setEstado,
    agrupacion,
    setAgrupacion,
    limpiarFiltros,
    rangoValido,
    filtrosActivosCount: [idTemporada, idCategoria, idEquipo, idEntrenador, estado].filter(Boolean).length,
  };
}

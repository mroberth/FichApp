import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportesService } from '../services/reportesService';

function pad2(numero) {
  return String(numero).padStart(2, '0');
}

export function formatearFechaIsoLocal(fecha) {
  return `${fecha.getFullYear()}-${pad2(fecha.getMonth() + 1)}-${pad2(fecha.getDate())}`;
}

export function calcularRangoPreset(preset) {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = hoy.getMonth();

  switch (preset) {
    case 'mes_anterior': {
      const inicio = new Date(anio, mes - 1, 1);
      const fin = new Date(anio, mes, 0);
      return {
        fechaDesde: formatearFechaIsoLocal(inicio),
        fechaHasta: formatearFechaIsoLocal(fin),
      };
    }
    case 'ultimos_90': {
      const inicio = new Date(hoy);
      inicio.setDate(hoy.getDate() - 89);
      return {
        fechaDesde: formatearFechaIsoLocal(inicio),
        fechaHasta: formatearFechaIsoLocal(hoy),
      };
    }
    case 'anio_actual': {
      return {
        fechaDesde: `${anio}-01-01`,
        fechaHasta: formatearFechaIsoLocal(hoy),
      };
    }
    case 'este_mes':
    default: {
      const inicio = new Date(anio, mes, 1);
      const fin = new Date(anio, mes + 1, 0);
      return {
        fechaDesde: formatearFechaIsoLocal(inicio),
        fechaHasta: formatearFechaIsoLocal(fin),
      };
    }
  }
}

export const PRESETS_PERIODO = [
  { valor: 'este_mes', etiqueta: 'Este mes' },
  { valor: 'mes_anterior', etiqueta: 'Mes anterior' },
  { valor: 'ultimos_90', etiqueta: '90 días' },
  { valor: 'anio_actual', etiqueta: 'Este año' },
  { valor: 'personalizado', etiqueta: 'Rango' },
];

export function useReporteFinanzas({ meses = 6 } = {}) {
  const rangoInicial = useMemo(() => calcularRangoPreset('este_mes'), []);
  const [preset, setPreset] = useState('este_mes');
  const [fechaDesde, setFechaDesde] = useState(rangoInicial.fechaDesde);
  const [fechaHasta, setFechaHasta] = useState(rangoInicial.fechaHasta);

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

  const rangoValido = Boolean(fechaDesde && fechaHasta && fechaDesde <= fechaHasta);

  const query = useQuery({
    queryKey: ['reportes', 'finanzas', fechaDesde, fechaHasta, meses],
    queryFn: () => reportesService.obtenerReporteFinanzas({ fechaDesde, fechaHasta, meses }),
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
    rangoValido,
  };
}

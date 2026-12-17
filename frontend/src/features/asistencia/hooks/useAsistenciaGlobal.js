import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { estructuraService } from '../../deportivo/services/estructuraService';
import { asistenciaService } from '../services/asistenciaService';

export function useAsistenciaGlobal() {
  const [idEquipoFiltro, setIdEquipoFiltro] = useState('');
  const [busqueda, setBusqueda] = useState('');

  const equiposQuery = useQuery({
    queryKey: ['asistencia-global', 'equipos'],
    queryFn: () => estructuraService.listarEquipos(),
  });

  const sesionesQuery = useQuery({
    queryKey: ['asistencia-global', 'sesiones', idEquipoFiltro],
    queryFn: () =>
      asistenciaService.listarSesiones({
        idEquipo: idEquipoFiltro || undefined,
      }),
  });

  const sesionesFiltradas = useMemo(() => {
    const lista = sesionesQuery.data?.sesiones || [];
    const termino = busqueda.trim().toLowerCase();
    if (!termino) {
      return lista;
    }

    return lista.filter((s) => {
      const texto = [
        s.equipo_nombre,
        s.categoria_nombre,
        s.fecha,
        s.lugar,
        s.creador_nombre,
        s.creador_apellido,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return texto.includes(termino);
    });
  }, [sesionesQuery.data?.sesiones, busqueda]);

  const recargar = async () => {
    await Promise.all([equiposQuery.refetch(), sesionesQuery.refetch()]);
  };

  return {
    equipos: equiposQuery.data || [],
    sesiones: sesionesFiltradas,
    resumen: sesionesQuery.data?.resumen || {
      total_sesiones: 0,
      total_registros: 0,
      total_asistio: 0,
      total_no_asistio: 0,
      total_justificado: 0,
      porcentaje_asistencia: 0,
    },
    temporada: sesionesQuery.data?.temporada || null,
    idEquipoFiltro,
    setIdEquipoFiltro,
    busqueda,
    setBusqueda,
    cargando: sesionesQuery.isLoading,
    refrescando: sesionesQuery.isRefetching,
    error: sesionesQuery.error,
    recargar,
  };
}

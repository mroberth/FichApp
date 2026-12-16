import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/context/AuthContext';
import { esTemporadaActiva, estructuraService } from '../services/estructuraService';

export function useDeportivoHub() {
  const { usuario } = useAuth();
  const [busquedaPlantel, setBusquedaPlantel] = useState('');
  const [filtroModalidad, setFiltroModalidad] = useState('todas');

  const rol = usuario?.rol || '';
  const esAdmin = rol === 'administrador' || rol === 'superadmin';
  const esSuperadminGlobal = rol === 'superadmin' && !usuario?.id_academia;
  const idAcademia = usuario?.id_academia || 'global';
  const habilitarAdmin = Boolean(usuario && esAdmin && !esSuperadminGlobal);
  const habilitarEntrenador = Boolean(usuario && !esAdmin && usuario?.id_academia);

  const temporadasQuery = useQuery({
    queryKey: ['temporadas', idAcademia],
    queryFn: () => estructuraService.listarTemporadas(),
    enabled: habilitarAdmin,
    staleTime: 60 * 1000,
  });

  const categoriasQuery = useQuery({
    queryKey: ['categorias', idAcademia],
    queryFn: () => estructuraService.listarCategorias(),
    enabled: habilitarAdmin,
    staleTime: 60 * 1000,
  });

  const equiposQuery = useQuery({
    queryKey: ['equipos', idAcademia],
    queryFn: () => estructuraService.listarEquipos(),
    enabled: habilitarAdmin,
    staleTime: 60 * 1000,
  });

  const misEquiposQuery = useQuery({
    queryKey: ['mis-equipos', idAcademia, usuario?.id || 'anon'],
    queryFn: () => estructuraService.obtenerMisEquipos(),
    enabled: habilitarEntrenador,
    staleTime: 60 * 1000,
  });

  const resumenAdmin = useMemo(() => {
    const temporadas = temporadasQuery.data || [];
    const categorias = categoriasQuery.data || [];
    const equipos = equiposQuery.data || [];

    const temporadaActiva = temporadas.find((t) => esTemporadaActiva(t)) || null;
    const categoriasActivas = categorias.filter((c) => c?.estado === 'activo').length;
    const equiposActivos = equipos.filter((e) => e?.estado === 'activo').length;

    return {
      temporadaActiva,
      totalTemporadas: temporadas.length,
      categoriasActivas,
      totalCategorias: categorias.length,
      equiposActivos,
      totalEquipos: equipos.length,
    };
  }, [temporadasQuery.data, categoriasQuery.data, equiposQuery.data]);

  const equiposEntrenador = misEquiposQuery.data?.equipos || [];
  const temporadaEntrenador = misEquiposQuery.data?.temporada || null;

  const equiposEntrenadorFiltrados = useMemo(() => {
    const termino = busquedaPlantel.trim().toLowerCase();

    return equiposEntrenador.filter((equipo) => {
      if (filtroModalidad !== 'todas' && equipo?.categoria_modalidad !== filtroModalidad) {
        return false;
      }
      if (!termino) {
        return true;
      }
      const campos = [
        equipo?.nombre || '',
        equipo?.categoria_nombre || '',
        equipo?.genero || '',
        equipo?.rol_cuerpo_tecnico || '',
      ];
      return campos.some((c) => c.toLowerCase().includes(termino));
    });
  }, [equiposEntrenador, busquedaPlantel, filtroModalidad]);

  const totalAtletasEntrenador = useMemo(
    () =>
      equiposEntrenador.reduce(
        (acumulado, equipo) => acumulado + Number(equipo?.total_jugadores ?? 0),
        0
      ),
    [equiposEntrenador]
  );

  const cargando = esAdmin
    ? temporadasQuery.isLoading || categoriasQuery.isLoading || equiposQuery.isLoading
    : misEquiposQuery.isLoading;

  const refrescando = esAdmin
    ? (temporadasQuery.isRefetching || categoriasQuery.isRefetching || equiposQuery.isRefetching) &&
      !cargando
    : misEquiposQuery.isRefetching && !misEquiposQuery.isLoading;

  const error = esAdmin
    ? temporadasQuery.error || categoriasQuery.error || equiposQuery.error
    : misEquiposQuery.error;

  const recargar = async () => {
    if (esAdmin) {
      await Promise.all([
        temporadasQuery.refetch(),
        categoriasQuery.refetch(),
        equiposQuery.refetch(),
      ]);
      return;
    }
    await misEquiposQuery.refetch();
  };

  return {
    usuario,
    esAdmin,
    esSuperadminGlobal,
    resumenAdmin,
    temporadaEntrenador,
    equiposEntrenador,
    equiposEntrenadorFiltrados,
    totalAtletasEntrenador,
    busquedaPlantel,
    setBusquedaPlantel,
    filtroModalidad,
    setFiltroModalidad,
    cargando,
    refrescando,
    error,
    recargar,
  };
}

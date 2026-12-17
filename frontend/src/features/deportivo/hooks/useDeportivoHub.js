import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/context/AuthContext';
import { atletaService } from '../../atletas/services/atletaService';
import { representanteService } from '../../representantes/services/representanteService';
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

  const atletasQuery = useQuery({
    queryKey: ['atletas', idAcademia],
    queryFn: () => atletaService.listarTodos(),
    enabled: habilitarAdmin,
    staleTime: 60 * 1000,
  });

  const representantesQuery = useQuery({
    queryKey: ['representantes', idAcademia],
    queryFn: () => representanteService.listar({ limite: 100, offset: 0 }),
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
    const atletas = atletasQuery.data?.jugadores || [];
    const representantes = representantesQuery.data?.representantes || [];

    const temporadaActiva = temporadas.find((t) => esTemporadaActiva(t)) || null;
    const categoriasActivas = categorias.filter((c) => c?.estado === 'activo').length;
    const equiposActivos = equipos.filter((e) => e?.estado === 'activo').length;
    const atletasActivos = atletas.filter((a) => a?.estado === 'activo').length;
    const representantesActivos = representantes.filter((r) => r?.estado === 'activo').length;

    let siguientePaso = null;
    if (!temporadaActiva) {
      siguientePaso = {
        titulo: 'Activa una temporada vigente',
        descripcion: 'Paso inicial para conformar planteles y llevar asistencia.',
        tab: 'temporadas',
      };
    } else if (categoriasActivas === 0) {
      siguientePaso = {
        titulo: 'Crea tu primera categoría',
        descripcion: 'Define las divisiones de fútbol campo o sala de tu academia.',
        tab: 'categorias',
      };
    } else if (equiposActivos === 0) {
      siguientePaso = {
        titulo: 'Crea tu primer equipo',
        descripcion: 'Registra al menos un equipo para asignar atletas y cuerpo técnico.',
        tab: 'equipos',
      };
    }

    return {
      temporadaActiva,
      totalTemporadas: temporadas.length,
      categoriasActivas,
      totalCategorias: categorias.length,
      equiposActivos,
      totalEquipos: equipos.length,
      atletasActivos,
      totalAtletas: atletasQuery.data?.total ?? atletas.length,
      representantesActivos,
      totalRepresentantes: representantesQuery.data?.total ?? representantes.length,
      siguientePaso,
    };
  }, [
    temporadasQuery.data,
    categoriasQuery.data,
    equiposQuery.data,
    atletasQuery.data,
    representantesQuery.data,
  ]);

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
    ? temporadasQuery.isLoading ||
      categoriasQuery.isLoading ||
      equiposQuery.isLoading ||
      atletasQuery.isLoading ||
      representantesQuery.isLoading
    : misEquiposQuery.isLoading;

  const refrescando = esAdmin
    ? (temporadasQuery.isRefetching ||
        categoriasQuery.isRefetching ||
        equiposQuery.isRefetching ||
        atletasQuery.isRefetching ||
        representantesQuery.isRefetching) &&
      !cargando
    : misEquiposQuery.isRefetching && !misEquiposQuery.isLoading;

  const error = esAdmin
    ? temporadasQuery.error ||
      categoriasQuery.error ||
      equiposQuery.error ||
      atletasQuery.error ||
      representantesQuery.error
    : misEquiposQuery.error;

  const recargar = async () => {
    if (esAdmin) {
      await Promise.all([
        temporadasQuery.refetch(),
        categoriasQuery.refetch(),
        equiposQuery.refetch(),
        atletasQuery.refetch(),
        representantesQuery.refetch(),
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

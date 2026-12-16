import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/context/AuthContext';
import { esTemporadaActiva, estructuraService } from '../services/estructuraService';

export function useEstructuraClub() {
  const { usuario } = useAuth();
  const queryClient = useQueryClient();

  const rol = usuario?.rol || '';
  const esAdmin = rol === 'administrador' || rol === 'superadmin';
  const idAcademia = usuario?.id_academia || 'global';
  const habilitado = Boolean(usuario?.id_academia && esAdmin);

  const [busquedaTemporada, setBusquedaTemporada] = useState('');
  const [filtroPeriodo, setFiltroPeriodo] = useState('todos');
  const [filtroEstadoTemporada, setFiltroEstadoTemporada] = useState('todas');

  const [busquedaCategoria, setBusquedaCategoria] = useState('');
  const [filtroModalidad, setFiltroModalidad] = useState('todas');
  const [filtroEstadoCategoria, setFiltroEstadoCategoria] = useState('todos');

  const [busquedaEquipo, setBusquedaEquipo] = useState('');
  const [filtroGenero, setFiltroGenero] = useState('todos');
  const [filtroEstadoEquipo, setFiltroEstadoEquipo] = useState('todos');

  const temporadasQuery = useQuery({
    queryKey: ['temporadas', idAcademia],
    queryFn: () => estructuraService.listarTemporadas(),
    enabled: habilitado,
    staleTime: 60 * 1000,
  });

  const categoriasQuery = useQuery({
    queryKey: ['categorias', idAcademia],
    queryFn: () => estructuraService.listarCategorias(),
    enabled: habilitado,
    staleTime: 60 * 1000,
  });

  const equiposQuery = useQuery({
    queryKey: ['equipos', idAcademia],
    queryFn: () => estructuraService.listarEquipos(),
    enabled: habilitado,
    staleTime: 60 * 1000,
  });

  const invalidarClaves = async (claves) => {
    await Promise.all(claves.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
  };

  const mutCrearTemporada = useMutation({
    mutationFn: estructuraService.crearTemporada,
    onSuccess: () => invalidarClaves([['temporadas'], ['dashboard']]),
  });

  const mutActualizarTemporada = useMutation({
    mutationFn: ({ id, payload }) => estructuraService.actualizarTemporada(id, payload),
    onSuccess: () => invalidarClaves([['temporadas'], ['dashboard']]),
  });

  const mutActivarTemporada = useMutation({
    mutationFn: (id) => estructuraService.activarTemporada(id),
    onSuccess: () => invalidarClaves([['temporadas'], ['dashboard']]),
  });

  const mutCrearCategoria = useMutation({
    mutationFn: estructuraService.crearCategoria,
    onSuccess: () => invalidarClaves([['categorias'], ['dashboard']]),
  });

  const mutActualizarCategoria = useMutation({
    mutationFn: ({ id, payload }) => estructuraService.actualizarCategoria(id, payload),
    onSuccess: () => invalidarClaves([['categorias'], ['equipos'], ['dashboard']]),
  });

  const mutEstadoCategoria = useMutation({
    mutationFn: ({ id, estado }) => estructuraService.cambiarEstadoCategoria(id, estado),
    onSuccess: () => invalidarClaves([['categorias'], ['equipos'], ['dashboard']]),
  });

  const mutCrearEquipo = useMutation({
    mutationFn: estructuraService.crearEquipo,
    onSuccess: () => invalidarClaves([['equipos'], ['categorias'], ['dashboard']]),
  });

  const mutActualizarEquipo = useMutation({
    mutationFn: ({ id, payload }) => estructuraService.actualizarEquipo(id, payload),
    onSuccess: () => invalidarClaves([['equipos'], ['categorias'], ['dashboard']]),
  });

  const mutEstadoEquipo = useMutation({
    mutationFn: ({ id, estado }) => estructuraService.cambiarEstadoEquipo(id, estado),
    onSuccess: () => invalidarClaves([['equipos'], ['categorias'], ['dashboard']]),
  });

  const temporadas = temporadasQuery.data || [];
  const categorias = categoriasQuery.data || [];
  const equipos = equiposQuery.data || [];

  const categoriasActivas = useMemo(
    () => categorias.filter((item) => item?.estado === 'activo'),
    [categorias]
  );

  const temporadasFiltradas = useMemo(() => {
    const termino = busquedaTemporada.trim().toLowerCase();

    return temporadas.filter((item) => {
      const activa = esTemporadaActiva(item);
      if (filtroPeriodo !== 'todos' && item.periodo !== filtroPeriodo) {
        return false;
      }
      if (filtroEstadoTemporada === 'activa' && !activa) {
        return false;
      }
      if (filtroEstadoTemporada === 'inactivas' && activa) {
        return false;
      }
      if (!termino) {
        return true;
      }
      const campos = [item.nombre || '', String(item.anio || ''), item.periodo || ''];
      return campos.some((c) => c.toLowerCase().includes(termino));
    });
  }, [temporadas, busquedaTemporada, filtroPeriodo, filtroEstadoTemporada]);

  const categoriasFiltradas = useMemo(() => {
    const termino = busquedaCategoria.trim().toLowerCase();

    return categorias.filter((item) => {
      if (filtroModalidad !== 'todas' && item.modalidad !== filtroModalidad) {
        return false;
      }
      if (filtroEstadoCategoria !== 'todos' && item.estado !== filtroEstadoCategoria) {
        return false;
      }
      if (!termino) {
        return true;
      }
      const campos = [
        item.nombre || '',
        item.modalidad || '',
        item.anio_base ? String(item.anio_base) : '',
      ];
      return campos.some((c) => c.toLowerCase().includes(termino));
    });
  }, [categorias, busquedaCategoria, filtroModalidad, filtroEstadoCategoria]);

  const equiposFiltrados = useMemo(() => {
    const termino = busquedaEquipo.trim().toLowerCase();

    return equipos.filter((item) => {
      if (filtroGenero !== 'todos' && item.genero !== filtroGenero) {
        return false;
      }
      if (filtroEstadoEquipo !== 'todos' && item.estado !== filtroEstadoEquipo) {
        return false;
      }
      if (!termino) {
        return true;
      }
      const campos = [
        item.nombre || '',
        item.categoria_nombre || '',
        item.genero || '',
        item.categoria_anio_base ? String(item.categoria_anio_base) : '',
      ];
      return campos.some((c) => c.toLowerCase().includes(termino));
    });
  }, [equipos, busquedaEquipo, filtroGenero, filtroEstadoEquipo]);

  return {
    esAdmin,
    temporadas,
    temporadasFiltradas,
    categorias,
    categoriasActivas,
    categoriasFiltradas,
    equipos,
    equiposFiltrados,

    busquedaTemporada,
    setBusquedaTemporada,
    filtroPeriodo,
    setFiltroPeriodo,
    filtroEstadoTemporada,
    setFiltroEstadoTemporada,

    busquedaCategoria,
    setBusquedaCategoria,
    filtroModalidad,
    setFiltroModalidad,
    filtroEstadoCategoria,
    setFiltroEstadoCategoria,

    busquedaEquipo,
    setBusquedaEquipo,
    filtroGenero,
    setFiltroGenero,
    filtroEstadoEquipo,
    setFiltroEstadoEquipo,

    cargandoTemporadas: temporadasQuery.isLoading,
    refrescandoTemporadas: temporadasQuery.isRefetching && !temporadasQuery.isLoading,
    errorTemporadas: temporadasQuery.error,
    recargarTemporadas: () => temporadasQuery.refetch(),

    cargandoCategorias: categoriasQuery.isLoading,
    refrescandoCategorias: categoriasQuery.isRefetching && !categoriasQuery.isLoading,
    errorCategorias: categoriasQuery.error,
    recargarCategorias: () => categoriasQuery.refetch(),

    cargandoEquipos: equiposQuery.isLoading,
    refrescandoEquipos: equiposQuery.isRefetching && !equiposQuery.isLoading,
    errorEquipos: equiposQuery.error,
    recargarEquipos: () => equiposQuery.refetch(),

    crearTemporada: mutCrearTemporada.mutateAsync,
    actualizarTemporada: mutActualizarTemporada.mutateAsync,
    activarTemporada: mutActivarTemporada.mutateAsync,
    guardandoTemporada: mutCrearTemporada.isPending || mutActualizarTemporada.isPending,
    activandoTemporada: mutActivarTemporada.isPending,

    crearCategoria: mutCrearCategoria.mutateAsync,
    actualizarCategoria: mutActualizarCategoria.mutateAsync,
    cambiarEstadoCategoria: mutEstadoCategoria.mutateAsync,
    guardandoCategoria: mutCrearCategoria.isPending || mutActualizarCategoria.isPending,
    cambiandoEstadoCategoria: mutEstadoCategoria.isPending,

    crearEquipo: mutCrearEquipo.mutateAsync,
    actualizarEquipo: mutActualizarEquipo.mutateAsync,
    cambiarEstadoEquipo: mutEstadoEquipo.mutateAsync,
    guardandoEquipo: mutCrearEquipo.isPending || mutActualizarEquipo.isPending,
    cambiandoEstadoEquipo: mutEstadoEquipo.isPending,
  };
}

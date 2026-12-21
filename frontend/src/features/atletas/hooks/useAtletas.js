import { useMemo, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deduplicarPorId,
  obtenerSiguienteOffset,
  PAGINACION_LIMITE_DEFAULT,
  recargarDesdePrimeraPagina,
} from '../../../shared/utils/paginacion';
import { useAuth } from '../../auth/context/AuthContext';
import { atletaService } from '../services/atletaService';

export function useAtletas() {
  const { usuario } = useAuth();
  const queryClient = useQueryClient();

  const rol = usuario?.rol || '';
  const esAdmin = rol === 'administrador' || rol === 'superadmin';
  const idAcademia = usuario?.id_academia || 'global';

  const [busqueda, setBusqueda] = useState('');
  const [filtroGenero, setFiltroGenero] = useState('todos');
  const [filtroEstado, setFiltroEstado] = useState('todos');

  const generoApi = filtroGenero !== 'todos' ? filtroGenero : undefined;
  const estadoApi = filtroEstado !== 'todos' ? filtroEstado : undefined;
  const queryKeyAtletas = useMemo(
    () => ['atletas', idAcademia, generoApi || 'todos', estadoApi || 'todos'],
    [idAcademia, generoApi, estadoApi]
  );

  const consulta = useInfiniteQuery({
    queryKey: queryKeyAtletas,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      atletaService.listar({
        limite: PAGINACION_LIMITE_DEFAULT,
        offset: pageParam,
        genero: generoApi,
        estado: estadoApi,
      }),
    getNextPageParam: (ultimaPagina, todasLasPaginas) =>
      obtenerSiguienteOffset(ultimaPagina, todasLasPaginas, 'jugadores'),
    enabled: Boolean(usuario?.id_academia && esAdmin),
    staleTime: 60 * 1000,
  });

  const invalidarRelacionados = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['atletas'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const mutCrear = useMutation({
    mutationFn: atletaService.crear,
    onSuccess: invalidarRelacionados,
  });

  const mutActualizar = useMutation({
    mutationFn: ({ id, payload }) => atletaService.actualizar(id, payload),
    onSuccess: invalidarRelacionados,
  });

  const mutEstado = useMutation({
    mutationFn: ({ id, estado }) => atletaService.cambiarEstado(id, estado),
    onSuccess: invalidarRelacionados,
  });

  const mutFichaMedica = useMutation({
    mutationFn: ({ idJugador, payload }) => atletaService.guardarFichaMedica(idJugador, payload),
    onSuccess: async (fichaGuardada, variables) => {
      if (variables?.idJugador) {
        queryClient.setQueryData(['ficha-medica', idAcademia, variables.idJugador], fichaGuardada);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['atletas'] }),
        queryClient.invalidateQueries({
          queryKey: ['ficha-medica', idAcademia, variables?.idJugador],
        }),
      ]);
    },
  });

  const atletas = useMemo(
    () => deduplicarPorId(consulta.data?.pages, 'jugadores'),
    [consulta.data?.pages]
  );
  const totalAtletas = Number(consulta.data?.pages?.[0]?.total ?? atletas.length);

  const atletasFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return atletas.filter((item) => {
      if (filtroGenero !== 'todos' && item.genero !== filtroGenero) {
        return false;
      }
      if (filtroEstado !== 'todos' && item.estado !== filtroEstado) {
        return false;
      }
      if (!termino) {
        return true;
      }

      const documento =
        item.tipo_cedula && item.cedula ? `${item.tipo_cedula}-${item.cedula}` : '';
      const campos = [
        `${item.nombre || ''} ${item.apellido || ''}`,
        documento,
        item.cedula || '',
        item.grupo_sanguineo || '',
      ];

      return campos.some((c) => c.toLowerCase().includes(termino));
    });
  }, [atletas, busqueda, filtroGenero, filtroEstado]);

  return {
    esAdmin,
    atletas,
    totalAtletas,
    atletasFiltrados,
    busqueda,
    setBusqueda,
    filtroGenero,
    setFiltroGenero,
    filtroEstado,
    setFiltroEstado,
    cargando: consulta.isLoading,
    refrescando: consulta.isRefetching && !consulta.isLoading && !consulta.isFetchingNextPage,
    cargandoMas: consulta.isFetchingNextPage,
    tieneMas: Boolean(consulta.hasNextPage),
    cargarMas: () => {
      if (consulta.hasNextPage && !consulta.isFetchingNextPage) {
        consulta.fetchNextPage();
      }
    },
    error: consulta.error,
    recargar: () => recargarDesdePrimeraPagina(queryClient, queryKeyAtletas, consulta.refetch),
    crearAtleta: mutCrear.mutateAsync,
    actualizarAtleta: mutActualizar.mutateAsync,
    cambiarEstadoAtleta: mutEstado.mutateAsync,
    guardarFichaMedica: mutFichaMedica.mutateAsync,
    guardando: mutCrear.isPending || mutActualizar.isPending,
    cambiandoEstado: mutEstado.isPending,
    guardandoFicha: mutFichaMedica.isPending,
  };
}

export function useFichaMedica(idJugador, habilitado = false) {
  const { usuario } = useAuth();
  const idAcademia = usuario?.id_academia || 'global';

  const consulta = useQuery({
    queryKey: ['ficha-medica', idAcademia, idJugador],
    queryFn: () => atletaService.obtenerFichaMedica(idJugador),
    enabled: Boolean(habilitado && idJugador && usuario?.id_academia),
    staleTime: 60 * 1000,
  });

  return {
    ficha: consulta.data ?? null,
    cargando: consulta.isLoading,
    error: consulta.error,
    recargar: () => consulta.refetch(),
  };
}

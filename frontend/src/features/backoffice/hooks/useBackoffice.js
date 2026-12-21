import { useMemo } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deduplicarPorId,
  obtenerSiguienteOffset,
  PAGINACION_LIMITE_DEFAULT,
  recargarDesdePrimeraPagina,
} from '../../../shared/utils/paginacion';
import { backofficeService } from '../services/backofficeService';

export const BACKOFFICE_KEYS = {
  raiz: ['backoffice'],
  resumen: ['backoffice', 'resumen'],
  academias: ['backoffice', 'academias'],
  academiaDetalle: (id) => ['backoffice', 'academia', id],
  auditoria: (filtros) => ['backoffice', 'auditoria', filtros],
  auditoriaFiltros: (idAcademia) => ['backoffice', 'auditoria-filtros', idAcademia || 'todas'],
};

export function useBackofficeResumen() {
  const query = useQuery({
    queryKey: BACKOFFICE_KEYS.resumen,
    queryFn: () => backofficeService.obtenerResumen(),
    staleTime: 60 * 1000,
  });

  return {
    totales: query.data?.totales || null,
    academiasRecientes: query.data?.academias_recientes || [],
    cargando: query.isLoading,
    refrescando: query.isRefetching && !query.isLoading,
    error: query.error,
    recargar: () => query.refetch(),
  };
}

export function useAcademiasBackoffice() {
  const queryClient = useQueryClient();

  const listaQuery = useQuery({
    queryKey: BACKOFFICE_KEYS.academias,
    queryFn: () => backofficeService.listarAcademias(),
    staleTime: 60 * 1000,
  });

  const invalidarTodo = () => {
    queryClient.invalidateQueries({ queryKey: BACKOFFICE_KEYS.raiz });
  };

  const crearMutation = useMutation({
    mutationFn: (payload) => backofficeService.crearAcademia(payload),
    onSuccess: invalidarTodo,
  });

  const actualizarMutation = useMutation({
    mutationFn: ({ id, payload }) => backofficeService.actualizarAcademia(id, payload),
    onSuccess: invalidarTodo,
  });

  const cambiarEstadoMutation = useMutation({
    mutationFn: ({ id, payload }) => backofficeService.cambiarEstadoAcademia(id, payload),
    onSuccess: invalidarTodo,
  });

  return {
    academias: listaQuery.data || [],
    cargando: listaQuery.isLoading,
    refrescando: listaQuery.isRefetching && !listaQuery.isLoading,
    error: listaQuery.error,
    recargar: () => listaQuery.refetch(),
    crearAcademia: crearMutation.mutateAsync,
    creando: crearMutation.isPending,
    actualizarAcademia: actualizarMutation.mutateAsync,
    actualizando: actualizarMutation.isPending,
    cambiarEstadoAcademia: cambiarEstadoMutation.mutateAsync,
    cambiandoEstado: cambiarEstadoMutation.isPending,
  };
}

export function useAcademiaDetalleBackoffice(idAcademia) {
  const queryClient = useQueryClient();

  const detalleQuery = useQuery({
    queryKey: BACKOFFICE_KEYS.academiaDetalle(idAcademia),
    queryFn: () => backofficeService.obtenerAcademia(idAcademia),
    enabled: Boolean(idAcademia),
    staleTime: 30 * 1000,
  });

  const invalidar = () => {
    queryClient.invalidateQueries({ queryKey: BACKOFFICE_KEYS.raiz });
  };

  const actualizarAcademiaMutation = useMutation({
    mutationFn: (payload) => backofficeService.actualizarAcademia(idAcademia, payload),
    onSuccess: invalidar,
  });

  const cambiarEstadoAcademiaMutation = useMutation({
    mutationFn: (payload) => backofficeService.cambiarEstadoAcademia(idAcademia, payload),
    onSuccess: invalidar,
  });

  const crearAdminMutation = useMutation({
    mutationFn: (payload) => backofficeService.crearAdministrador(idAcademia, payload),
    onSuccess: invalidar,
  });

  const actualizarAdminMutation = useMutation({
    mutationFn: ({ idUsuario, payload }) =>
      backofficeService.actualizarAdministrador(idAcademia, idUsuario, payload),
    onSuccess: invalidar,
  });

  const cambiarEstadoAdminMutation = useMutation({
    mutationFn: ({ idUsuario, estado }) =>
      backofficeService.cambiarEstadoAdministrador(idAcademia, idUsuario, estado),
    onSuccess: invalidar,
  });

  const restablecerClaveMutation = useMutation({
    mutationFn: ({ idUsuario, payload }) =>
      backofficeService.restablecerClaveAdministrador(idAcademia, idUsuario, payload),
    onSuccess: invalidar,
  });

  return {
    academia: detalleQuery.data || null,
    administradores: detalleQuery.data?.administradores || [],
    cargando: detalleQuery.isLoading,
    refrescando: detalleQuery.isRefetching && !detalleQuery.isLoading,
    error: detalleQuery.error,
    recargar: () => detalleQuery.refetch(),
    actualizarAcademia: actualizarAcademiaMutation.mutateAsync,
    actualizandoAcademia: actualizarAcademiaMutation.isPending,
    cambiarEstadoAcademia: cambiarEstadoAcademiaMutation.mutateAsync,
    cambiandoEstadoAcademia: cambiarEstadoAcademiaMutation.isPending,
    crearAdministrador: crearAdminMutation.mutateAsync,
    creandoAdmin: crearAdminMutation.isPending,
    actualizarAdministrador: actualizarAdminMutation.mutateAsync,
    actualizandoAdmin: actualizarAdminMutation.isPending,
    cambiarEstadoAdministrador: cambiarEstadoAdminMutation.mutateAsync,
    cambiandoEstadoAdmin: cambiarEstadoAdminMutation.isPending,
    restablecerClaveAdministrador: restablecerClaveMutation.mutateAsync,
    restableciendoClave: restablecerClaveMutation.isPending,
  };
}

export function useAuditoriaGlobal(filtros = {}) {
  const queryClient = useQueryClient();
  const limite = Number(filtros.limite ?? PAGINACION_LIMITE_DEFAULT);
  const { limite: _omitido, offset: _offsetOmitido, ...filtrosBase } = filtros;
  const queryKeyLista = useMemo(
    () => BACKOFFICE_KEYS.auditoria({ ...filtrosBase, limite }),
    [filtrosBase.idAcademia, filtrosBase.accion, filtrosBase.tipoEntidad, filtrosBase.idUsuario, filtrosBase.fechaDesde, filtrosBase.fechaHasta, filtrosBase.q, limite]
  );

  const listaQuery = useInfiniteQuery({
    queryKey: queryKeyLista,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      backofficeService.listarAuditoriaGlobal({
        ...filtrosBase,
        limite,
        offset: pageParam,
      }),
    getNextPageParam: (ultimaPagina, todasLasPaginas) =>
      obtenerSiguienteOffset(ultimaPagina, todasLasPaginas, 'registros'),
    staleTime: 30 * 1000,
  });

  const filtrosQuery = useQuery({
    queryKey: BACKOFFICE_KEYS.auditoriaFiltros(filtrosBase.idAcademia),
    queryFn: () =>
      backofficeService.obtenerFiltrosAuditoriaGlobal({ idAcademia: filtrosBase.idAcademia }),
    staleTime: 60 * 1000,
  });

  const academiasQuery = useQuery({
    queryKey: BACKOFFICE_KEYS.academias,
    queryFn: () => backofficeService.listarAcademias(),
    staleTime: 60 * 1000,
  });

  const registros = useMemo(
    () => deduplicarPorId(listaQuery.data?.pages, 'registros'),
    [listaQuery.data?.pages]
  );
  const total = Number(listaQuery.data?.pages?.[0]?.total ?? 0);

  return {
    registros,
    total,
    entidadesDisponibles: filtrosQuery.data?.tipos_entidad || [],
    academias: academiasQuery.data || [],
    cargando: listaQuery.isLoading,
    refrescando: listaQuery.isRefetching && !listaQuery.isLoading && !listaQuery.isFetchingNextPage,
    cargandoMas: listaQuery.isFetchingNextPage,
    tieneMas: Boolean(listaQuery.hasNextPage),
    cargarMas: () => {
      if (listaQuery.hasNextPage && !listaQuery.isFetchingNextPage) {
        listaQuery.fetchNextPage();
      }
    },
    error: listaQuery.error,
    recargar: () =>
      Promise.all([
        recargarDesdePrimeraPagina(queryClient, queryKeyLista, listaQuery.refetch),
        filtrosQuery.refetch(),
      ]),
  };
}

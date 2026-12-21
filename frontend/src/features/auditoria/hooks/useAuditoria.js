import { useMemo } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deduplicarPorId,
  obtenerSiguienteOffset,
  PAGINACION_LIMITE_DEFAULT,
  recargarDesdePrimeraPagina,
} from '../../../shared/utils/paginacion';
import { auditoriaService } from '../services/auditoriaService';

export const AUDITORIA_KEYS = {
  raiz: ['auditoria'],
  lista: (filtros) => ['auditoria', 'lista', filtros],
  filtros: ['auditoria', 'filtros'],
};

export function useAuditoria(filtros = {}) {
  const queryClient = useQueryClient();
  const limite = Number(filtros.limite ?? PAGINACION_LIMITE_DEFAULT);
  const { limite: _omitido, offset: _offsetOmitido, ...filtrosBase } = filtros;
  const queryKeyLista = useMemo(
    () => AUDITORIA_KEYS.lista({ ...filtrosBase, limite }),
    [filtrosBase.accion, filtrosBase.tipoEntidad, filtrosBase.idUsuario, filtrosBase.fechaDesde, filtrosBase.fechaHasta, filtrosBase.q, limite]
  );

  const listaQuery = useInfiniteQuery({
    queryKey: queryKeyLista,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      auditoriaService.listar({
        ...filtrosBase,
        limite,
        offset: pageParam,
      }),
    getNextPageParam: (ultimaPagina, todasLasPaginas) =>
      obtenerSiguienteOffset(ultimaPagina, todasLasPaginas, 'registros'),
    staleTime: 30 * 1000,
  });

  const filtrosQuery = useQuery({
    queryKey: AUDITORIA_KEYS.filtros,
    queryFn: () => auditoriaService.obtenerFiltros(),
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
    accionesDisponibles: filtrosQuery.data?.acciones || [],
    entidadesDisponibles: filtrosQuery.data?.tipos_entidad || [],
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

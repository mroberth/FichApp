import { useQuery } from '@tanstack/react-query';
import { auditoriaService } from '../services/auditoriaService';

export const AUDITORIA_KEYS = {
  raiz: ['auditoria'],
  lista: (filtros) => ['auditoria', 'lista', filtros],
  filtros: ['auditoria', 'filtros'],
};

export function useAuditoria(filtros = {}) {
  const listaQuery = useQuery({
    queryKey: AUDITORIA_KEYS.lista(filtros),
    queryFn: () => auditoriaService.listar(filtros),
    staleTime: 30 * 1000,
  });

  const filtrosQuery = useQuery({
    queryKey: AUDITORIA_KEYS.filtros,
    queryFn: () => auditoriaService.obtenerFiltros(),
    staleTime: 60 * 1000,
  });

  return {
    registros: listaQuery.data?.registros || [],
    total: listaQuery.data?.total ?? 0,
    accionesDisponibles: filtrosQuery.data?.acciones || [],
    entidadesDisponibles: filtrosQuery.data?.tipos_entidad || [],
    cargando: listaQuery.isLoading,
    refrescando: listaQuery.isRefetching && !listaQuery.isLoading,
    error: listaQuery.error,
    recargar: () => Promise.all([listaQuery.refetch(), filtrosQuery.refetch()]),
  };
}

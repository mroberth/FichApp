import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/context/AuthContext';
import { dashboardService } from '../services/dashboardService';

export function useDashboard() {
  const { usuario } = useAuth();

  const rol = usuario?.rol || '';
  const esAdmin = rol === 'administrador' || rol === 'superadmin';
  const esSuperadminGlobal = rol === 'superadmin' && !usuario?.id_academia;

  const consulta = useQuery({
    queryKey: [
      'dashboard',
      esAdmin ? 'admin' : 'entrenador',
      usuario?.id_academia || 'global',
      usuario?.id || 'anon',
    ],
    queryFn: () =>
      esAdmin
        ? dashboardService.obtenerResumenAdmin()
        : dashboardService.obtenerResumenEntrenador(),
    enabled: Boolean(usuario && !esSuperadminGlobal),
    staleTime: 60 * 1000,
  });

  return {
    usuario,
    esAdmin,
    esSuperadminGlobal,
    datos: consulta.data || null,
    cargando: consulta.isLoading,
    refrescando: consulta.isRefetching && !consulta.isLoading,
    error: consulta.error,
    recargar: () => consulta.refetch(),
  };
}

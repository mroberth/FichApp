import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/context/AuthContext';
import { atletaService } from '../../atletas/services/atletaService';
import { representanteService } from '../services/representanteService';

export function useRepresentantes() {
  const { usuario } = useAuth();
  const queryClient = useQueryClient();

  const rol = usuario?.rol || '';
  const esAdmin = rol === 'administrador' || rol === 'superadmin';
  const idAcademia = usuario?.id_academia || 'global';

  const [busqueda, setBusqueda] = useState('');
  const [filtroVinculos, setFiltroVinculos] = useState('todos');
  const [filtroEstado, setFiltroEstado] = useState('todos');

  const consulta = useQuery({
    queryKey: ['representantes', idAcademia],
    queryFn: () => representanteService.listar({ limite: 100, offset: 0 }),
    enabled: Boolean(usuario?.id_academia && esAdmin),
    staleTime: 60 * 1000,
  });

  const invalidarRepresentantes = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['representantes'] }),
      queryClient.invalidateQueries({ queryKey: ['representante-detalle'] }),
      queryClient.invalidateQueries({ queryKey: ['jugador-representantes'] }),
    ]);
  };

  const mutCrear = useMutation({
    mutationFn: representanteService.crear,
    onSuccess: invalidarRepresentantes,
  });

  const mutActualizar = useMutation({
    mutationFn: ({ id, payload }) => representanteService.actualizar(id, payload),
    onSuccess: invalidarRepresentantes,
  });

  const mutEstado = useMutation({
    mutationFn: ({ id, estado }) => representanteService.cambiarEstado(id, estado),
    onSuccess: invalidarRepresentantes,
  });

  const mutVincular = useMutation({
    mutationFn: ({ idJugador, payload }) =>
      representanteService.vincularAJugador(idJugador, payload),
    onSuccess: invalidarRepresentantes,
  });

  const mutActualizarVinculo = useMutation({
    mutationFn: ({ idJugador, idRepresentante, payload }) =>
      representanteService.actualizarVinculo(idJugador, idRepresentante, payload),
    onSuccess: invalidarRepresentantes,
  });

  const mutDesvincular = useMutation({
    mutationFn: ({ idJugador, idRepresentante }) =>
      representanteService.desvincularDeJugador(idJugador, idRepresentante),
    onSuccess: invalidarRepresentantes,
  });

  const representantes = consulta.data?.representantes || [];
  const totalRepresentantes = consulta.data?.total ?? representantes.length;

  const representantesFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return representantes.filter((item) => {
      const totalJug = Number(item.total_jugadores ?? 0);
      if (filtroVinculos === 'con_atletas' && totalJug === 0) {
        return false;
      }
      if (filtroVinculos === 'sin_atletas' && totalJug > 0) {
        return false;
      }
      if (filtroEstado !== 'todos' && item.estado !== filtroEstado) {
        return false;
      }
      if (!termino) {
        return true;
      }

      const campos = [
        `${item.nombre || ''} ${item.apellido || ''}`,
        `${item.tipo_cedula || ''}-${item.cedula || ''}`,
        item.cedula || '',
        item.telefono || '',
        item.correo || '',
      ];

      return campos.some((c) => c.toLowerCase().includes(termino));
    });
  }, [representantes, busqueda, filtroVinculos, filtroEstado]);

  return {
    esAdmin,
    representantes,
    totalRepresentantes,
    representantesFiltrados,
    busqueda,
    setBusqueda,
    filtroVinculos,
    setFiltroVinculos,
    filtroEstado,
    setFiltroEstado,
    cargando: consulta.isLoading,
    refrescando: consulta.isRefetching && !consulta.isLoading,
    error: consulta.error,
    recargar: () => consulta.refetch(),
    crearRepresentante: mutCrear.mutateAsync,
    actualizarRepresentante: mutActualizar.mutateAsync,
    cambiarEstadoRepresentante: mutEstado.mutateAsync,
    vincularAtleta: mutVincular.mutateAsync,
    actualizarVinculo: mutActualizarVinculo.mutateAsync,
    desvincularAtleta: mutDesvincular.mutateAsync,
    guardando: mutCrear.isPending || mutActualizar.isPending,
    cambiandoEstado: mutEstado.isPending,
    guardandoVinculo: mutVincular.isPending || mutActualizarVinculo.isPending,
    desvinculando: mutDesvincular.isPending,
  };
}

export function useRepresentanteDetalle(idRepresentante, habilitado = false) {
  const { usuario } = useAuth();
  const idAcademia = usuario?.id_academia || 'global';
  const activo = Boolean(habilitado && idRepresentante && usuario?.id_academia);

  const detalleQuery = useQuery({
    queryKey: ['representante-detalle', idAcademia, idRepresentante],
    queryFn: () => representanteService.obtenerPorId(idRepresentante),
    enabled: activo,
    staleTime: 60 * 1000,
  });

  const atletasQuery = useQuery({
    queryKey: ['atletas', idAcademia],
    queryFn: () => atletaService.listarTodos(),
    enabled: activo,
    staleTime: 60 * 1000,
  });

  return {
    detalle: detalleQuery.data || null,
    vinculos: detalleQuery.data?.jugadores || [],
    atletasDisponibles: atletasQuery.data?.jugadores || [],
    cargando: detalleQuery.isLoading || atletasQuery.isLoading,
    error: detalleQuery.error || atletasQuery.error,
    recargar: async () => {
      await Promise.all([detalleQuery.refetch(), atletasQuery.refetch()]);
    },
  };
}

export function useRepresentantesDeJugador(idJugador, habilitado = false) {
  const { usuario } = useAuth();
  const idAcademia = usuario?.id_academia || 'global';

  const consulta = useQuery({
    queryKey: ['jugador-representantes', idAcademia, idJugador],
    queryFn: () => representanteService.listarPorJugador(idJugador),
    enabled: Boolean(habilitado && idJugador && usuario?.id_academia),
    staleTime: 60 * 1000,
  });

  return {
    representantesDelJugador: consulta.data || [],
    cargando: consulta.isLoading,
  };
}

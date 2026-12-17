import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/context/AuthContext';
import { atletaService } from '../../atletas/services/atletaService';
import { esTemporadaActiva, estructuraService } from '../../deportivo/services/estructuraService';
import { usuarioService } from '../../usuarios/services/usuarioService';
import { plantelService } from '../services/plantelService';

export function usePlanteles({ idEquipoInicial = '' } = {}) {
  const { usuario } = useAuth();
  const queryClient = useQueryClient();

  const rol = usuario?.rol || '';
  const esAdmin = rol === 'administrador' || rol === 'superadmin';
  const esSuperadminGlobal = rol === 'superadmin' && !usuario?.id_academia;
  const idAcademia = usuario?.id_academia || 'global';
  const habilitarAdmin = Boolean(usuario?.id_academia && esAdmin && !esSuperadminGlobal);
  const habilitarEntrenador = Boolean(usuario?.id_academia && !esAdmin);

  const [idTemporadaSeleccionada, setIdTemporadaSeleccionada] = useState('');
  const [idEquipoSeleccionado, setIdEquipoSeleccionado] = useState(idEquipoInicial || '');

  const [busquedaAtleta, setBusquedaAtleta] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('todos');

  const [busquedaTecnico, setBusquedaTecnico] = useState('');
  const [filtroRolTecnico, setFiltroRolTecnico] = useState('todos');

  useEffect(() => {
    if (idEquipoInicial) {
      setIdEquipoSeleccionado(idEquipoInicial);
    }
  }, [idEquipoInicial]);

  // Queries exclusivas de Admin
  const temporadasQuery = useQuery({
    queryKey: ['temporadas', idAcademia],
    queryFn: () => estructuraService.listarTemporadas(),
    enabled: habilitarAdmin,
    staleTime: 60 * 1000,
  });

  const equiposAdminQuery = useQuery({
    queryKey: ['equipos', idAcademia],
    queryFn: () => estructuraService.listarEquipos(),
    enabled: habilitarAdmin,
    staleTime: 60 * 1000,
  });

  const atletasCatalogoQuery = useQuery({
    queryKey: ['atletas', idAcademia],
    queryFn: () => atletaService.listarTodos(),
    enabled: habilitarAdmin,
    staleTime: 60 * 1000,
  });

  const usuariosCatalogoQuery = useQuery({
    queryKey: ['usuarios', idAcademia],
    queryFn: () => usuarioService.listar(),
    enabled: habilitarAdmin,
    staleTime: 60 * 1000,
  });

  // Query exclusiva de Entrenador
  const misEquiposQuery = useQuery({
    queryKey: ['mis-equipos', idAcademia, usuario?.id || 'anon'],
    queryFn: () => estructuraService.obtenerMisEquipos(),
    enabled: habilitarEntrenador,
    staleTime: 60 * 1000,
  });

  const temporadas = temporadasQuery.data || [];
  const temporadaActiva = useMemo(() => {
    if (!esAdmin) {
      return misEquiposQuery.data?.temporada || null;
    }
    return temporadas.find((t) => esTemporadaActiva(t)) || null;
  }, [esAdmin, temporadas, misEquiposQuery.data?.temporada]);

  const equiposDisponibles = useMemo(() => {
    if (!esAdmin) {
      return misEquiposQuery.data?.equipos || [];
    }
    const todos = equiposAdminQuery.data || [];
    return [...todos].sort((a, b) => {
      if (a.estado === 'activo' && b.estado !== 'activo') return -1;
      if (a.estado !== 'activo' && b.estado === 'activo') return 1;
      return String(a.nombre || '').localeCompare(String(b.nombre || ''));
    });
  }, [esAdmin, equiposAdminQuery.data, misEquiposQuery.data?.equipos]);

  // Auto-seleccionar temporada vigente para Admin
  useEffect(() => {
    if (!esAdmin || temporadas.length === 0) {
      return;
    }
    const existeActual = temporadas.some((t) => t.id === idTemporadaSeleccionada);
    if (!existeActual) {
      setIdTemporadaSeleccionada(temporadaActiva?.id || temporadas[0].id);
    }
  }, [esAdmin, temporadas, temporadaActiva?.id, idTemporadaSeleccionada]);

  // Auto-seleccionar equipo inicial si aún no hay selección válida
  useEffect(() => {
    if (equiposDisponibles.length === 0) {
      return;
    }
    const existeActual = equiposDisponibles.some(
      (e) => (e.id_equipo || e.id) === idEquipoSeleccionado
    );
    if (!existeActual) {
      const primerActivo =
        equiposDisponibles.find((e) => e.estado === 'activo') || equiposDisponibles[0];
      setIdEquipoSeleccionado(primerActivo.id_equipo || primerActivo.id);
    }
  }, [equiposDisponibles, idEquipoSeleccionado]);

  const idTemporadaEfectiva = esAdmin
    ? idTemporadaSeleccionada
    : temporadaActiva?.id || '';

  const equipoSeleccionado = useMemo(
    () =>
      equiposDisponibles.find((e) => (e.id_equipo || e.id) === idEquipoSeleccionado) || null,
    [equiposDisponibles, idEquipoSeleccionado]
  );

  const temporadaSeleccionada = useMemo(() => {
    if (!esAdmin) {
      return temporadaActiva;
    }
    return temporadas.find((t) => t.id === idTemporadaEfectiva) || temporadaActiva;
  }, [esAdmin, temporadas, idTemporadaEfectiva, temporadaActiva]);

  const habilitarPlantel = Boolean(
    usuario?.id_academia && !esSuperadminGlobal && idEquipoSeleccionado && idTemporadaEfectiva
  );

  const jugadoresPlantelQuery = useQuery({
    queryKey: ['plantel-jugadores', idAcademia, idEquipoSeleccionado, idTemporadaEfectiva],
    queryFn: () =>
      plantelService.listarJugadoresDeEquipo(idEquipoSeleccionado, idTemporadaEfectiva),
    enabled: habilitarPlantel,
    staleTime: 60 * 1000,
  });

  const cuerpoTecnicoQuery = useQuery({
    queryKey: ['plantel-cuerpo-tecnico', idAcademia, idEquipoSeleccionado, idTemporadaEfectiva],
    queryFn: () =>
      plantelService.listarCuerpoTecnicoDeEquipo(idEquipoSeleccionado, idTemporadaEfectiva),
    enabled: habilitarPlantel,
    staleTime: 60 * 1000,
  });

  const invalidarPlanteles = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['plantel-jugadores'] }),
      queryClient.invalidateQueries({ queryKey: ['plantel-cuerpo-tecnico'] }),
      queryClient.invalidateQueries({ queryKey: ['mis-equipos'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const mutAsignarJugador = useMutation({
    mutationFn: ({ idEquipo, payload }) => plantelService.asignarJugador(idEquipo, payload),
    onSuccess: invalidarPlanteles,
  });

  const mutActualizarJugador = useMutation({
    mutationFn: ({ idEquipo, idAsignacion, payload }) =>
      plantelService.actualizarAsignacionJugador(idEquipo, idAsignacion, payload),
    onSuccess: invalidarPlanteles,
  });

  const mutRetirarJugador = useMutation({
    mutationFn: ({ idEquipo, idAsignacion }) =>
      plantelService.retirarJugador(idEquipo, idAsignacion),
    onSuccess: invalidarPlanteles,
  });

  const mutAsignarEntrenador = useMutation({
    mutationFn: ({ idEquipo, payload }) => plantelService.asignarEntrenador(idEquipo, payload),
    onSuccess: invalidarPlanteles,
  });

  const mutActualizarEntrenador = useMutation({
    mutationFn: ({ idEquipo, idAsignacion, payload }) =>
      plantelService.actualizarRolEntrenador(idEquipo, idAsignacion, payload),
    onSuccess: invalidarPlanteles,
  });

  const mutRetirarEntrenador = useMutation({
    mutationFn: ({ idEquipo, idAsignacion }) =>
      plantelService.retirarEntrenador(idEquipo, idAsignacion),
    onSuccess: invalidarPlanteles,
  });

  const jugadoresPlantel = jugadoresPlantelQuery.data?.jugadores || [];
  const cuerpoTecnico = cuerpoTecnicoQuery.data?.cuerpoTecnico || [];

  const atletasActivosCatalogo = useMemo(() => {
    const todos = atletasCatalogoQuery.data?.jugadores || [];
    return todos.filter((a) => a.estado === 'activo');
  }, [atletasCatalogoQuery.data]);

  const entrenadoresActivosCatalogo = useMemo(() => {
    const todos = usuariosCatalogoQuery.data || [];
    return todos.filter(
      (u) => u.estado === 'activo' && (u.rol_codigo === 'entrenador' || u.rol === 'entrenador')
    );
  }, [usuariosCatalogoQuery.data]);

  const jugadoresFiltrados = useMemo(() => {
    const termino = busquedaAtleta.trim().toLowerCase();
    return jugadoresPlantel.filter((item) => {
      if (filtroTipo !== 'todos' && item.tipo_asignacion !== filtroTipo) {
        return false;
      }
      if (!termino) {
        return true;
      }
      const campos = [
        `${item.nombre || ''} ${item.apellido || ''}`,
        item.dorsal || '',
        item.posicion || '',
        item.cedula || '',
      ];
      return campos.some((c) => c.toLowerCase().includes(termino));
    });
  }, [jugadoresPlantel, busquedaAtleta, filtroTipo]);

  const cuerpoTecnicoFiltrado = useMemo(() => {
    const termino = busquedaTecnico.trim().toLowerCase();
    return cuerpoTecnico.filter((item) => {
      if (filtroRolTecnico === 'principal' && item.rol_cuerpo_tecnico !== 'principal') {
        return false;
      }
      if (filtroRolTecnico === 'asistente' && item.rol_cuerpo_tecnico !== 'asistente') {
        return false;
      }
      if (
        filtroRolTecnico === 'otros' &&
        !['preparador_fisico', 'entrenador_porteros'].includes(item.rol_cuerpo_tecnico)
      ) {
        return false;
      }
      if (!termino) {
        return true;
      }
      const campos = [
        `${item.nombre || ''} ${item.apellido || ''}`,
        item.nombre_usuario || '',
        item.rol_cuerpo_tecnico || '',
      ];
      return campos.some((c) => c.toLowerCase().includes(termino));
    });
  }, [cuerpoTecnico, busquedaTecnico, filtroRolTecnico]);

  const cargandoBase = esAdmin
    ? temporadasQuery.isLoading || equiposAdminQuery.isLoading
    : misEquiposQuery.isLoading;

  const errorBase = esAdmin
    ? temporadasQuery.error || equiposAdminQuery.error
    : misEquiposQuery.error;

  const cargandoPlantel =
    habilitarPlantel && (jugadoresPlantelQuery.isLoading || cuerpoTecnicoQuery.isLoading);

  const refrescando =
    (jugadoresPlantelQuery.isRefetching || cuerpoTecnicoQuery.isRefetching) && !cargandoPlantel;

  const errorPlantel = jugadoresPlantelQuery.error || cuerpoTecnicoQuery.error;

  const recargar = async () => {
    const tareas = [];
    if (esAdmin) {
      tareas.push(
        temporadasQuery.refetch(),
        equiposAdminQuery.refetch(),
        atletasCatalogoQuery.refetch(),
        usuariosCatalogoQuery.refetch()
      );
    } else {
      tareas.push(misEquiposQuery.refetch());
    }
    if (habilitarPlantel) {
      tareas.push(jugadoresPlantelQuery.refetch(), cuerpoTecnicoQuery.refetch());
    }
    await Promise.all(tareas);
  };

  return {
    esAdmin,
    esSuperadminGlobal,
    temporadas,
    temporadaActiva,
    temporadaSeleccionada,
    idTemporadaEfectiva,
    setIdTemporadaSeleccionada,
    equiposDisponibles,
    equipoSeleccionado,
    idEquipoSeleccionado,
    setIdEquipoSeleccionado,

    jugadoresPlantel,
    jugadoresFiltrados,
    cuerpoTecnico,
    cuerpoTecnicoFiltrado,
    atletasActivosCatalogo,
    entrenadoresActivosCatalogo,

    busquedaAtleta,
    setBusquedaAtleta,
    filtroTipo,
    setFiltroTipo,
    busquedaTecnico,
    setBusquedaTecnico,
    filtroRolTecnico,
    setFiltroRolTecnico,

    cargandoBase,
    errorBase,
    cargandoPlantel,
    refrescando,
    errorPlantel,
    recargar,

    asignarJugador: mutAsignarJugador.mutateAsync,
    actualizarJugadorPlantel: mutActualizarJugador.mutateAsync,
    retirarJugadorPlantel: mutRetirarJugador.mutateAsync,
    asignarEntrenador: mutAsignarEntrenador.mutateAsync,
    actualizarRolEntrenador: mutActualizarEntrenador.mutateAsync,
    retirarEntrenadorPlantel: mutRetirarEntrenador.mutateAsync,

    guardandoJugador: mutAsignarJugador.isPending || mutActualizarJugador.isPending,
    guardandoEntrenador: mutAsignarEntrenador.isPending || mutActualizarEntrenador.isPending,
    retirando: mutRetirarJugador.isPending || mutRetirarEntrenador.isPending,
  };
}

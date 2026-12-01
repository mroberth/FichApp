// src/hooks/usePlanteles.js
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { temporadaService, equipoService } from '../services/estructuraService';
import { jugadorService } from '../services/jugadorService';
import { usuarioService } from '../services/usuarioService';
import { plantelService } from '../services/plantelService';

export const usePlanteles = () => {
  const [temporadas, setTemporadas] = useState([]);
  const [temporadaSeleccionadaId, setTemporadaSeleccionadaId] = useState('');
  const [equipos, setEquipos] = useState([]);
  const [equipoSeleccionadoId, setEquipoSeleccionadoId] = useState('');

  const [jugadoresPlantel, setJugadoresPlantel] = useState([]);
  const [cuerpoTecnico, setCuerpoTecnico] = useState([]);
  const [atletasActivos, setAtletasActivos] = useState([]);
  const [entrenadoresActivos, setEntrenadoresActivos] = useState([]);

  const [busqueda, setBusqueda] = useState('');
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [cargandoPlantel, setCargandoPlantel] = useState(false);
  const [refrescando, setRefrescando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const solicitudPlantelRef = useRef(0);

  const cargarPlantelEquipo = useCallback(async (idEquipo, idTemporada, forzarRecarga = false) => {
    if (!idEquipo || !idTemporada) {
      setJugadoresPlantel([]);
      setCuerpoTecnico([]);
      setCargandoPlantel(false);
      return;
    }

    const tokenSolicitud = ++solicitudPlantelRef.current;
    setCargandoPlantel(true);
    setError(null);

    try {
      const [resJug, resCt] = await Promise.all([
        plantelService.listarJugadoresEquipo(idEquipo, idTemporada, forzarRecarga),
        plantelService.listarCuerpoTecnicoEquipo(idEquipo, idTemporada, forzarRecarga),
      ]);

      if (tokenSolicitud !== solicitudPlantelRef.current) return;

      setJugadoresPlantel(Array.isArray(resJug?.jugadores) ? resJug.jugadores : []);
      setCuerpoTecnico(Array.isArray(resCt?.cuerpo_tecnico) ? resCt.cuerpo_tecnico : []);
    } catch (err) {
      if (tokenSolicitud !== solicitudPlantelRef.current) return;
      setError(err.message || 'No se pudo cargar la conformación del plantel.');
    } finally {
      if (tokenSolicitud === solicitudPlantelRef.current) {
        setCargandoPlantel(false);
        setRefrescando(false);
      }
    }
  }, []);

  const cargarCatalogos = useCallback(async (forzarRecarga = false) => {
    if (!forzarRecarga) {
      setCargandoInicial(true);
    }
    setError(null);

    try {
      const [resTemp, resEq, resJug, resEnt] = await Promise.allSettled([
        temporadaService.listar(null, forzarRecarga),
        equipoService.listar({ estado: 'activo' }, forzarRecarga),
        jugadorService.listar({ estado: 'activo', limite: 100, offset: 0 }, forzarRecarga),
        usuarioService.listar({ rol: 'entrenador', estado: 'activo' }, forzarRecarga),
      ]);

      const listaTemporadas =
        resTemp.status === 'fulfilled' && Array.isArray(resTemp.value) ? resTemp.value : [];
      const listaEquipos =
        resEq.status === 'fulfilled' && Array.isArray(resEq.value) ? resEq.value : [];
      const listaAtletas =
        resJug.status === 'fulfilled' && Array.isArray(resJug.value?.jugadores)
          ? resJug.value.jugadores
          : [];
      const listaEntrenadores =
        resEnt.status === 'fulfilled' && Array.isArray(resEnt.value) ? resEnt.value : [];

      setTemporadas(listaTemporadas);
      setEquipos(listaEquipos);
      setAtletasActivos(listaAtletas);
      setEntrenadoresActivos(listaEntrenadores);

      if (resTemp.status === 'rejected' && resEq.status === 'rejected') {
        setError('No se pudieron cargar las temporadas ni los equipos del club.');
      }

      setTemporadaSeleccionadaId((prev) => {
        if (prev && listaTemporadas.some((t) => t.id === prev)) return prev;
        const activa = listaTemporadas.find((t) => t.es_activa);
        return activa ? activa.id : (listaTemporadas[0]?.id || '');
      });

      setEquipoSeleccionadoId((prev) => {
        if (prev && listaEquipos.some((e) => e.id === prev)) return prev;
        return listaEquipos[0]?.id || '';
      });
    } catch (err) {
      setError(err.message || 'Error al cargar los catálogos de planteles.');
    } finally {
      setCargandoInicial(false);
      setRefrescando(false);
    }
  }, []);

  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      cargarCatalogos(false);
    });
    return () => cancelAnimationFrame(frameId);
  }, [cargarCatalogos]);

  useEffect(() => {
    if (equipoSeleccionadoId && temporadaSeleccionadaId) {
      cargarPlantelEquipo(equipoSeleccionadoId, temporadaSeleccionadaId, false);
    } else {
      setJugadoresPlantel([]);
      setCuerpoTecnico([]);
    }
  }, [equipoSeleccionadoId, temporadaSeleccionadaId, cargarPlantelEquipo]);

  const refrescar = useCallback(async () => {
    setRefrescando(true);
    await cargarCatalogos(true);
    if (equipoSeleccionadoId && temporadaSeleccionadaId) {
      await cargarPlantelEquipo(equipoSeleccionadoId, temporadaSeleccionadaId, true);
    } else {
      setRefrescando(false);
    }
  }, [cargarCatalogos, cargarPlantelEquipo, equipoSeleccionadoId, temporadaSeleccionadaId]);

  const temporadaSeleccionada = useMemo(
    () => temporadas.find((t) => t.id === temporadaSeleccionadaId) || null,
    [temporadas, temporadaSeleccionadaId]
  );

  const equipoSeleccionado = useMemo(
    () => equipos.find((e) => e.id === equipoSeleccionadoId) || null,
    [equipos, equipoSeleccionadoId]
  );

  const jugadoresFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return jugadoresPlantel;

    return jugadoresPlantel.filter((j) => {
      const nombreCompleto = `${j.nombre || ''} ${j.apellido || ''}`.toLowerCase();
      const dorsal = (j.dorsal || '').toLowerCase();
      const posicion = (j.posicion || '').toLowerCase();
      const tipo = (j.tipo_asignacion || '').toLowerCase();
      return (
        nombreCompleto.includes(q) ||
        dorsal.includes(q) ||
        posicion.includes(q) ||
        tipo.includes(q)
      );
    });
  }, [jugadoresPlantel, busqueda]);

  const cuerpoTecnicoFiltrado = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return cuerpoTecnico;

    return cuerpoTecnico.filter((ct) => {
      const nombreCompleto = `${ct.nombre || ''} ${ct.apellido || ''}`.toLowerCase();
      const usuario = (ct.nombre_usuario || '').toLowerCase();
      const rol = (ct.rol_cuerpo_tecnico || '').toLowerCase();
      return (
        nombreCompleto.includes(q) ||
        usuario.includes(q) ||
        rol.includes(q)
      );
    });
  }, [cuerpoTecnico, busqueda]);

  const ejecutarMutacion = async (fn, mensajeErrorDefault) => {
    setGuardando(true);
    try {
      const datos = await fn();
      await cargarPlantelEquipo(equipoSeleccionadoId, temporadaSeleccionadaId, true);
      return { exito: true, datos };
    } catch (err) {
      return { exito: false, mensaje: err.message || mensajeErrorDefault };
    } finally {
      setGuardando(false);
    }
  };

  const asignarJugador = (datos) =>
    ejecutarMutacion(
      () =>
        plantelService.asignarJugador(equipoSeleccionadoId, {
          ...datos,
          idTemporada: temporadaSeleccionadaId,
        }),
      'No se pudo asignar el atleta al plantel.'
    );

  const actualizarAsignacionJugador = (idAsignacion, datos) =>
    ejecutarMutacion(
      () => plantelService.actualizarAsignacionJugador(equipoSeleccionadoId, idAsignacion, datos),
      'No se pudo actualizar la asignación del atleta.'
    );

  const retirarJugador = (idAsignacion) =>
    ejecutarMutacion(
      () => plantelService.retirarJugador(equipoSeleccionadoId, idAsignacion),
      'No se pudo retirar al atleta del plantel.'
    );

  const asignarEntrenador = (datos) =>
    ejecutarMutacion(
      () =>
        plantelService.asignarEntrenador(equipoSeleccionadoId, {
          ...datos,
          idTemporada: temporadaSeleccionadaId,
        }),
      'No se pudo asignar el entrenador al cuerpo técnico.'
    );

  const actualizarRolEntrenador = (idAsignacion, rolCuerpoTecnico) =>
    ejecutarMutacion(
      () => plantelService.actualizarRolEntrenador(equipoSeleccionadoId, idAsignacion, rolCuerpoTecnico),
      'No se pudo actualizar el rol del cuerpo técnico.'
    );

  const retirarEntrenador = (idAsignacion) =>
    ejecutarMutacion(
      () => plantelService.retirarEntrenador(equipoSeleccionadoId, idAsignacion),
      'No se pudo retirar al entrenador del cuerpo técnico.'
    );

  return {
    temporadas,
    temporadaSeleccionadaId,
    setTemporadaSeleccionadaId,
    temporadaSeleccionada,
    equipos,
    equipoSeleccionadoId,
    setEquipoSeleccionadoId,
    equipoSeleccionado,
    jugadoresPlantel,
    jugadoresFiltrados,
    cuerpoTecnico,
    cuerpoTecnicoFiltrado,
    atletasActivos,
    entrenadoresActivos,
    busqueda,
    setBusqueda,
    cargandoInicial,
    cargandoPlantel,
    refrescando,
    guardando,
    error,
    refrescar,
    asignarJugador,
    actualizarAsignacionJugador,
    retirarJugador,
    asignarEntrenador,
    actualizarRolEntrenador,
    retirarEntrenador,
  };
};

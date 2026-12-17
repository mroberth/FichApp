import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../auth/context/AuthContext';
import { estructuraService } from '../../deportivo/services/estructuraService';
import { plantelService } from '../../planteles/services/plantelService';
import { asistenciaService } from '../services/asistenciaService';
import { asistenciaDb } from '../storage/asistenciaDb';
import { useConectividad } from './useConectividad';

function obtenerHoyIso() {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function esErrorDeRed(error) {
  return (
    error?.codigo === 'ERROR_RED' ||
    error?.codigo === 'TIMEOUT_RED' ||
    error?.status === 0
  );
}

export function useAsistenciaCancha() {
  const { usuario } = useAuth();
  const idUsuario = usuario?.id || null;
  const idAcademia = usuario?.id_academia || null;
  const esAdmin = usuario?.rol === 'administrador' || usuario?.rol === 'superadmin';

  const [equipos, setEquipos] = useState([]);
  const [idEquipoActivo, setIdEquipoActivo] = useState('');
  const [fecha, setFecha] = useState(() => obtenerHoyIso());
  const [plantel, setPlantel] = useState([]);

  // Mapa { [id_jugador]: { estado_asistencia: 'asistio'|'no_asistio'|'justificado', observaciones: '' } }
  const [marcas, setMarcas] = useState({});
  const [metadatos, setMetadatos] = useState({
    horaInicio: '',
    lugar: '',
    observaciones: '',
  });
  const [estadoSesionActual, setEstadoSesionActual] = useState('nueva'); // 'nueva' | 'pendiente' | 'sincronizado' | 'error'
  const [ultimoErrorSesion, setUltimoErrorSesion] = useState('');

  const [historial, setHistorial] = useState([]);
  const [pendientesCount, setPendientesCount] = useState(0);

  const [cargandoEquipos, setCargandoEquipos] = useState(true);
  const [cargandoPlantel, setCargandoPlantel] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'info' });

  const sincronizandoRef = useRef(false);

  const mostrarToast = useCallback((mensaje, variante = 'info') => {
    setToast({ visible: true, mensaje, variante });
  }, []);

  const cerrarToast = useCallback(() => {
    setToast((prev) => ({ ...prev, visible: false }));
  }, []);

  const actualizarConteoPendientes = useCallback(async () => {
    if (!idAcademia || !idUsuario) {
      return 0;
    }
    const total = await asistenciaDb.contarPendientes(idAcademia, idUsuario);
    setPendientesCount(total);
    return total;
  }, [idAcademia, idUsuario]);

  const cargarHistorial = useCallback(
    async (equipoFiltro = null, conectadoActual = true) => {
      if (!idAcademia || !idUsuario) {
        return;
      }

      const locales = await asistenciaDb.listarSesionesLocales(idAcademia, idUsuario, {
        idEquipo: equipoFiltro || null,
      });

      let remotas = [];
      if (conectadoActual) {
        try {
          const res = await asistenciaService.listarSesiones({
            idEquipo: equipoFiltro || undefined,
          });
          remotas = res.sesiones || [];
        } catch {
          remotas = [];
        }
      }

      const mapaPorClave = new Map();

      for (const rem of remotas) {
        const clave = `${rem.id_equipo}__${rem.fecha}`;
        mapaPorClave.set(clave, {
          ...rem,
          id_servidor: rem.id,
          origen: 'servidor',
          estado_sync: 'sincronizado',
        });
      }

      for (const loc of locales) {
        const clave = `${loc.id_equipo}__${loc.fecha}`;
        const previa = mapaPorClave.get(clave);
        if (!previa || loc.estado_sync !== 'sincronizado') {
          mapaPorClave.set(clave, {
            ...(previa || {}),
            ...loc,
            equipo_nombre: loc.equipo_nombre || previa?.equipo_nombre || 'Equipo',
            origen: 'local',
          });
        }
      }

      const combinadas = Array.from(mapaPorClave.values()).sort((a, b) =>
        String(b.fecha).localeCompare(String(a.fecha))
      );

      setHistorial(combinadas);
    },
    [idAcademia, idUsuario]
  );

  const sincronizarPendientes = useCallback(
    async ({ silencioso = false } = {}) => {
      if (!idAcademia || !idUsuario || sincronizandoRef.current) {
        return { sincronizadas: 0, errores: 0 };
      }

      const pendientes = await asistenciaDb.obtenerSesionesPendientes(idAcademia, idUsuario);
      if (pendientes.length === 0) {
        await actualizarConteoPendientes();
        if (!silencioso) {
          mostrarToast('Todo está sincronizado con el servidor.', 'info');
        }
        return { sincronizadas: 0, errores: 0 };
      }

      sincronizandoRef.current = true;
      setSincronizando(true);

      try {
        const lote = pendientes.map((s) => ({
          id: s.id,
          id_equipo: s.id_equipo,
          id_temporada: s.id_temporada || undefined,
          fecha: s.fecha,
          hora_inicio: s.hora_inicio || undefined,
          lugar: s.lugar || undefined,
          observaciones: s.observaciones || undefined,
          registros: (s.registros || []).map((r) => ({
            id: r.id,
            id_jugador: r.id_jugador,
            estado_asistencia: r.estado_asistencia,
            observaciones: r.observaciones || undefined,
          })),
        }));

        const respuesta = await asistenciaService.sincronizarLote(lote);
        const ok = respuesta?.sesiones || [];
        const errs = respuesta?.errores || [];

        if (ok.length > 0) {
          await asistenciaDb.marcarSesionesSincronizadas(ok);
        }
        if (errs.length > 0) {
          await asistenciaDb.marcarErroresSincronizacion(errs);
        }

        await actualizarConteoPendientes();
        await cargarHistorial(idEquipoActivo || null, true);

        if (ok.some((item) => item.id_equipo === idEquipoActivo && item.fecha === fecha)) {
          setEstadoSesionActual('sincronizado');
          setUltimoErrorSesion('');
        } else {
          const errorActual = errs.find(
            (item) => item.id_equipo === idEquipoActivo && item.fecha === fecha
          );
          if (errorActual) {
            setEstadoSesionActual('error');
            setUltimoErrorSesion(errorActual.mensaje || 'Error al sincronizar.');
          }
        }

        if (!silencioso) {
          if (errs.length === 0) {
            mostrarToast(
              ok.length === 1
                ? 'Asistencia sincronizada con el servidor.'
                : `${ok.length} sesiones sincronizadas con el servidor.`,
              'success'
            );
          } else {
            mostrarToast(
              `Sincronizadas: ${ok.length}. Con error: ${errs.length}. Revisa el historial.`,
              'warning'
            );
          }
        }

        return { sincronizadas: ok.length, errores: errs.length };
      } catch (error) {
        if (!silencioso) {
          mostrarToast(
            esErrorDeRed(error)
              ? 'Sin conexión estable. Tus registros siguen seguros en el dispositivo.'
              : error?.message || 'No se pudo completar la sincronización.',
            esErrorDeRed(error) ? 'warning' : 'error'
          );
        }
        return { sincronizadas: 0, errores: pendientes.length };
      } finally {
        sincronizandoRef.current = false;
        setSincronizando(false);
      }
    },
    [
      idAcademia,
      idUsuario,
      idEquipoActivo,
      fecha,
      actualizarConteoPendientes,
      cargarHistorial,
      mostrarToast,
    ]
  );

  const { enLinea } = useConectividad({
    onReconectar: () => {
      sincronizarPendientes({ silencioso: false });
    },
  });

  // 1. Cargar equipos (remoto -> cache SQLite, fallback offline -> cache SQLite)
  const cargarEquipos = useCallback(async () => {
    if (!idAcademia || !idUsuario) {
      setCargandoEquipos(false);
      return;
    }

    setCargandoEquipos(true);
    try {
      let listaEquipos = [];

      if (enLinea) {
        try {
          if (esAdmin) {
            const lista = await estructuraService.listarEquipos();
            listaEquipos = (lista || [])
              .filter((eq) => eq.estado === 'activo')
              .map((eq) => ({
                ...eq,
                id_equipo: eq.id,
              }));
          } else {
            const res = await estructuraService.obtenerMisEquipos();
            listaEquipos = res?.equipos || [];
          }
          await asistenciaDb.guardarCacheEquipos(idUsuario, idAcademia, listaEquipos);

          // Precargar en segundo plano el plantel de todos los equipos asignados para uso offline
          Promise.allSettled(
            listaEquipos.map(async (eq) => {
              const idEq = String(eq.id_equipo || eq.id);
              const resPlantel = await plantelService.listarJugadoresDeEquipo(idEq);
              await asistenciaDb.guardarCachePlantel(
                idEq,
                idAcademia,
                resPlantel?.temporada?.id || eq.id_temporada || null,
                resPlantel?.jugadores || []
              );
            })
          );
        } catch {
          listaEquipos = await asistenciaDb.obtenerCacheEquipos(idUsuario, idAcademia);
        }
      } else {
        listaEquipos = await asistenciaDb.obtenerCacheEquipos(idUsuario, idAcademia);
      }

      setEquipos(listaEquipos);
      setIdEquipoActivo((prev) => {
        if (prev && listaEquipos.some((e) => String(e.id_equipo || e.id) === prev)) {
          return prev;
        }
        return listaEquipos[0] ? String(listaEquipos[0].id_equipo || listaEquipos[0].id) : '';
      });
    } finally {
      setCargandoEquipos(false);
      await actualizarConteoPendientes();
    }
  }, [idAcademia, idUsuario, esAdmin, enLinea, actualizarConteoPendientes]);

  useEffect(() => {
    cargarEquipos();
  }, [cargarEquipos]);

  const equipoSeleccionado = useMemo(
    () => equipos.find((e) => String(e.id_equipo || e.id) === idEquipoActivo) || null,
    [equipos, idEquipoActivo]
  );

  // 2. Cargar plantel + sesión existente (SQLite primero, luego servidor si no hay local)
  const cargarPlantelYSesion = useCallback(async () => {
    if (!idAcademia || !idEquipoActivo) {
      setPlantel([]);
      setMarcas({});
      return;
    }

    setCargandoPlantel(true);
    try {
      let jugadores = [];
      let idTemporadaResuelta = equipoSeleccionado?.id_temporada || null;

      if (enLinea) {
        try {
          const resPlantel = await plantelService.listarJugadoresDeEquipo(idEquipoActivo);
          jugadores = resPlantel?.jugadores || [];
          idTemporadaResuelta = resPlantel?.temporada?.id || idTemporadaResuelta;
          await asistenciaDb.guardarCachePlantel(
            idEquipoActivo,
            idAcademia,
            idTemporadaResuelta,
            jugadores
          );
        } catch {
          jugadores = await asistenciaDb.obtenerCachePlantel(idEquipoActivo, idAcademia);
        }
      } else {
        jugadores = await asistenciaDb.obtenerCachePlantel(idEquipoActivo, idAcademia);
      }

      setPlantel(jugadores);

      // Buscar sesión local primero
      const local = await asistenciaDb.obtenerSesionLocalPorEquipoYFecha(
        idAcademia,
        idEquipoActivo,
        fecha
      );

      if (local?.sesion) {
        const mapaMarcas = {};
        for (const r of local.registros || []) {
          mapaMarcas[r.id_jugador] = {
            estado_asistencia: r.estado_asistencia,
            observaciones: r.observaciones || '',
          };
        }
        setMarcas(mapaMarcas);
        setMetadatos({
          horaInicio: local.sesion.hora_inicio ? String(local.sesion.hora_inicio).slice(0, 5) : '',
          lugar: local.sesion.lugar || '',
          observaciones: local.sesion.observaciones || '',
        });
        setEstadoSesionActual(local.sesion.estado_sync || 'pendiente');
        setUltimoErrorSesion(local.sesion.ultimo_error || '');
      } else if (enLinea) {
        // Intentar recuperar si ya existe en servidor para esa fecha
        try {
          const resSesiones = await asistenciaService.listarSesiones({
            idEquipo: idEquipoActivo,
            fechaDesde: fecha,
            fechaHasta: fecha,
          });
          const sesionRemota = resSesiones?.sesiones?.[0] || null;
          if (sesionRemota) {
            const detalle = await asistenciaService.obtenerDetalleSesion(sesionRemota.id);
            const mapaMarcas = {};
            for (const r of detalle.registros || []) {
              mapaMarcas[r.id_jugador] = {
                estado_asistencia: r.estado_asistencia,
                observaciones: r.observaciones || '',
              };
            }
            setMarcas(mapaMarcas);
            setMetadatos({
              horaInicio: sesionRemota.hora_inicio
                ? String(sesionRemota.hora_inicio).slice(0, 5)
                : '',
              lugar: sesionRemota.lugar || '',
              observaciones: sesionRemota.observaciones || '',
            });
            setEstadoSesionActual('sincronizado');
            setUltimoErrorSesion('');
          } else {
            setMarcas({});
            setMetadatos({ horaInicio: '', lugar: '', observaciones: '' });
            setEstadoSesionActual('nueva');
            setUltimoErrorSesion('');
          }
        } catch {
          setMarcas({});
          setMetadatos({ horaInicio: '', lugar: '', observaciones: '' });
          setEstadoSesionActual('nueva');
          setUltimoErrorSesion('');
        }
      } else {
        setMarcas({});
        setMetadatos({ horaInicio: '', lugar: '', observaciones: '' });
        setEstadoSesionActual('nueva');
        setUltimoErrorSesion('');
      }

      await cargarHistorial(idEquipoActivo, enLinea);
    } finally {
      setCargandoPlantel(false);
    }
  }, [idAcademia, idEquipoActivo, fecha, enLinea, equipoSeleccionado?.id_temporada, cargarHistorial]);

  useEffect(() => {
    cargarPlantelYSesion();
  }, [cargarPlantelYSesion]);

  const marcarAtleta = useCallback((idJugador, estadoAsistencia) => {
    setMarcas((prev) => ({
      ...prev,
      [idJugador]: {
        observaciones: prev[idJugador]?.observaciones || '',
        estado_asistencia: estadoAsistencia,
      },
    }));
  }, []);

  const actualizarObservacionAtleta = useCallback((idJugador, texto) => {
    setMarcas((prev) => ({
      ...prev,
      [idJugador]: {
        estado_asistencia: prev[idJugador]?.estado_asistencia || 'asistio',
        observaciones: texto,
      },
    }));
  }, []);

  const marcarTodosPresentes = useCallback(() => {
    setMarcas((prev) => {
      const siguiente = { ...prev };
      for (const j of plantel) {
        const idJ = String(j.id_jugador || j.id);
        siguiente[idJ] = {
          observaciones: prev[idJ]?.observaciones || '',
          estado_asistencia: 'asistio',
        };
      }
      return siguiente;
    });
  }, [plantel]);

  const conteosActuales = useMemo(() => {
    let asistio = 0;
    let noAsistio = 0;
    let justificado = 0;

    for (const j of plantel) {
      const idJ = String(j.id_jugador || j.id);
      const estado = marcas[idJ]?.estado_asistencia;
      if (estado === 'asistio') {
        asistio += 1;
      } else if (estado === 'no_asistio') {
        noAsistio += 1;
      } else if (estado === 'justificado') {
        justificado += 1;
      }
    }

    const marcados = asistio + noAsistio + justificado;
    return {
      totalPlantel: plantel.length,
      marcados,
      pendientesMarcar: Math.max(0, plantel.length - marcados),
      asistio,
      noAsistio,
      justificado,
    };
  }, [plantel, marcas]);

  const guardarPaseDeLista = useCallback(async () => {
    if (!idAcademia || !idUsuario || !idEquipoActivo) {
      return;
    }

    const registrosEnviar = plantel
      .map((j) => {
        const idJ = String(j.id_jugador || j.id);
        const marca = marcas[idJ];
        if (!marca?.estado_asistencia) {
          return null;
        }
        return {
          id_jugador: idJ,
          nombre: j.nombre,
          apellido: j.apellido,
          dorsal: j.dorsal || null,
          posicion: j.posicion || null,
          estado_asistencia: marca.estado_asistencia,
          observaciones: (marca.observaciones || '').trim() || null,
        };
      })
      .filter(Boolean);

    if (registrosEnviar.length === 0) {
      mostrarToast('Marca al menos un atleta antes de guardar la asistencia.', 'warning');
      return;
    }

    setGuardando(true);
    try {
      await asistenciaDb.guardarSesionYRegistrosLocal(
        {
          id_academia: idAcademia,
          id_usuario: idUsuario,
          id_equipo: idEquipoActivo,
          equipo_nombre: equipoSeleccionado?.nombre || 'Equipo',
          id_temporada: equipoSeleccionado?.id_temporada || plantel[0]?.id_temporada || null,
          fecha,
          hora_inicio: metadatos.horaInicio.trim() || null,
          lugar: metadatos.lugar.trim() || null,
          observaciones: metadatos.observaciones.trim() || null,
          estado_sync: 'pendiente',
        },
        registrosEnviar
      );

      setEstadoSesionActual('pendiente');
      setUltimoErrorSesion('');
      await actualizarConteoPendientes();

      if (enLinea) {
        await sincronizarPendientes({ silencioso: false });
      } else {
        await cargarHistorial(idEquipoActivo, false);
        mostrarToast(
          'Asistencia guardada en el dispositivo. Se sincronizará al recuperar conexión.',
          'info'
        );
      }
    } catch (error) {
      mostrarToast(
        error?.message || 'No se pudo guardar la asistencia en el dispositivo.',
        'error'
      );
    } finally {
      setGuardando(false);
    }
  }, [
    idAcademia,
    idUsuario,
    idEquipoActivo,
    equipoSeleccionado,
    plantel,
    marcas,
    fecha,
    metadatos,
    enLinea,
    actualizarConteoPendientes,
    sincronizarPendientes,
    cargarHistorial,
    mostrarToast,
  ]);

  const abrirSesionDesdeHistorial = useCallback((sesion) => {
    if (sesion?.id_equipo) {
      setIdEquipoActivo(String(sesion.id_equipo));
    }
    if (sesion?.fecha) {
      setFecha(String(sesion.fecha).slice(0, 10));
    }
  }, []);

  return {
    equipos,
    equipoSeleccionado,
    idEquipoActivo,
    setIdEquipoActivo,
    fecha,
    setFecha,
    plantel,
    marcas,
    metadatos,
    setMetadatos,
    estadoSesionActual,
    ultimoErrorSesion,
    conteosActuales,
    historial,
    pendientesCount,
    enLinea,
    cargandoEquipos,
    cargandoPlantel,
    guardando,
    sincronizando,
    toast,
    cerrarToast,
    marcarAtleta,
    actualizarObservacionAtleta,
    marcarTodosPresentes,
    guardarPaseDeLista,
    sincronizarPendientes,
    recargar: cargarPlantelYSesion,
    abrirSesionDesdeHistorial,
  };
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../auth/context/AuthContext';
import { asistenciaDb } from '../../asistencia/storage/asistenciaDb';
import { notificacionesService } from '../services/notificacionesService';
import { notificacionesStorage } from '../storage/notificacionesStorage';

const STALE_TIME_MS = 60 * 1000;

const PRIORIDAD_NIVEL = {
  peligro: 1,
  advertencia: 2,
  info: 3,
};

function obtenerFechaLocalHoy() {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

export function useNotificaciones() {
  const { usuario } = useAuth();
  const rol = usuario?.rol || '';
  const esSuperadmin = rol === 'superadmin';
  const esEntrenador = rol === 'entrenador';
  const idUsuario = usuario?.id || null;
  const idAcademia = usuario?.id_academia || null;

  const [mapaLeidas, setMapaLeidas] = useState({});
  const [pendientesSyncLocal, setPendientesSyncLocal] = useState(0);
  const [refrescandoLocal, setRefrescandoLocal] = useState(false);
  const estadoAppRef = useRef(AppState.currentState);

  const consulta = useQuery({
    queryKey: [
      'notificaciones',
      esSuperadmin ? 'backoffice' : rol || 'usuario',
      idAcademia || 'global',
      idUsuario || 'anon',
    ],
    queryFn: () => notificacionesService.obtenerNotificaciones(esSuperadmin),
    enabled: Boolean(idUsuario),
    staleTime: STALE_TIME_MS,
    refetchOnWindowFocus: false,
    retry: (failureCount, error) => {
      if (error?.status >= 400 && error?.status < 500) {
        return false;
      }
      return failureCount < 1;
    },
  });

  const cargarLeidas = useCallback(async () => {
    if (!idUsuario) {
      setMapaLeidas({});
      return;
    }
    const leidas = await notificacionesStorage.obtenerLeidas(idUsuario);
    setMapaLeidas(leidas);
  }, [idUsuario]);

  const cargarPendientesLocales = useCallback(async () => {
    if (!esEntrenador || !idAcademia || !idUsuario) {
      setPendientesSyncLocal(0);
      return;
    }
    try {
      const total = await asistenciaDb.contarPendientes(idAcademia, idUsuario);
      setPendientesSyncLocal(total);
    } catch {
      setPendientesSyncLocal(0);
    }
  }, [esEntrenador, idAcademia, idUsuario]);

  useEffect(() => {
    cargarLeidas();
  }, [cargarLeidas]);

  useEffect(() => {
    cargarPendientesLocales();
  }, [cargarPendientesLocales]);

  useFocusEffect(
    useCallback(() => {
      cargarPendientesLocales();
    }, [cargarPendientesLocales])
  );

  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', (siguienteEstado) => {
      const veniaDeFondo =
        estadoAppRef.current === 'background' || estadoAppRef.current === 'inactive';
      estadoAppRef.current = siguienteEstado;

      if (siguienteEstado === 'active' && veniaDeFondo && idUsuario) {
        cargarPendientesLocales();
        const edadMs = Date.now() - (consulta.dataUpdatedAt || 0);
        if (edadMs >= STALE_TIME_MS) {
          consulta.refetch();
        }
      }
    });

    return () => suscripcion.remove();
  }, [idUsuario, consulta.dataUpdatedAt, consulta.refetch, cargarPendientesLocales]);

  const items = useMemo(() => {
    const servidor = Array.isArray(consulta.data?.items) ? consulta.data.items : [];
    const combinadas = [...servidor];

    if (esEntrenador && pendientesSyncLocal > 0) {
      const fechaHoy = obtenerFechaLocalHoy();
      combinadas.push({
        id: `sync_asistencia_pendiente:${pendientesSyncLocal}:${fechaHoy}`,
        nivel: 'advertencia',
        dominio: 'asistencia',
        titulo:
          pendientesSyncLocal === 1
            ? 'Sesión pendiente por sincronizar'
            : 'Sesiones pendientes por sincronizar',
        descripcion:
          pendientesSyncLocal === 1
            ? 'Tienes 1 pase de lista guardado localmente pendiente de subir al servidor.'
            : `Tienes ${pendientesSyncLocal} pases de lista guardados localmente pendientes de subir.`,
        contador: pendientesSyncLocal,
        ruta: '/(app)/asistencia',
        origen: 'local',
      });
    }

    combinadas.sort((a, b) => {
      const prioA = PRIORIDAD_NIVEL[a.nivel] ?? 99;
      const prioB = PRIORIDAD_NIVEL[b.nivel] ?? 99;
      return prioA - prioB;
    });

    return combinadas.map((item) => ({
      ...item,
      leida: Boolean(mapaLeidas[item.id]),
    }));
  }, [consulta.data?.items, esEntrenador, pendientesSyncLocal, mapaLeidas]);

  const totalNoLeidas = useMemo(
    () => items.reduce((acc, item) => acc + (item.leida ? 0 : 1), 0),
    [items]
  );

  const marcarComoLeida = useCallback(
    async (idNotificacion) => {
      if (!idUsuario || !idNotificacion) {
        return;
      }
      setMapaLeidas((prev) => ({ ...prev, [idNotificacion]: true }));
      const guardadas = await notificacionesStorage.marcarLeida(idUsuario, idNotificacion);
      if (Object.keys(guardadas).length > 0) {
        setMapaLeidas(guardadas);
      }
    },
    [idUsuario]
  );

  const marcarTodasComoLeidas = useCallback(async () => {
    if (!idUsuario || items.length === 0) {
      return;
    }
    const ids = items.map((item) => item.id).filter(Boolean);
    setMapaLeidas((prev) => {
      const siguiente = { ...prev };
      for (const id of ids) {
        siguiente[id] = true;
      }
      return siguiente;
    });
    const guardadas = await notificacionesStorage.marcarVariasLeidas(idUsuario, ids);
    if (Object.keys(guardadas).length > 0) {
      setMapaLeidas(guardadas);
    }
  }, [idUsuario, items]);

  const recargar = useCallback(async () => {
    setRefrescandoLocal(true);
    try {
      await Promise.all([cargarPendientesLocales(), cargarLeidas(), consulta.refetch()]);
    } finally {
      setRefrescandoLocal(false);
    }
  }, [cargarPendientesLocales, cargarLeidas, consulta.refetch]);

  return {
    items,
    total: items.length,
    totalNoLeidas,
    tieneNoLeidas: totalNoLeidas > 0,
    cargando: consulta.isLoading && !consulta.data,
    refrescando: refrescandoLocal || (consulta.isRefetching && !consulta.isLoading),
    error: consulta.error,
    generadoEn: consulta.data?.generado_en || null,
    marcarComoLeida,
    marcarTodasComoLeidas,
    recargar,
  };
}

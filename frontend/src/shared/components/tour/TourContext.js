import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useFocusEffect } from 'expo-router';
import { tourStorage } from '../../storage/tourStorage';
import { useAuth } from '../../../features/auth/context/AuthContext';

const TourContext = createContext({
  guiaActiva: null,
  cargandoEstado: true,
  versionReset: 0,
  abrirGuia: () => {},
  cerrarGuia: () => {},
  estaGuiaVista: () => true,
  reiniciarTours: async () => {},
});

export function TourProvider({ children }) {
  const { usuario } = useAuth();
  const idUsuario = usuario?.id || null;

  const [vistos, setVistos] = useState({});
  const [cargandoEstado, setCargandoEstado] = useState(true);
  const [versionReset, setVersionReset] = useState(0);
  const [guiaActiva, setGuiaActiva] = useState(null);

  useEffect(() => {
    let cancelado = false;

    async function cargar() {
      if (!idUsuario) {
        if (!cancelado) {
          setVistos({});
          setCargandoEstado(false);
        }
        return;
      }

      setCargandoEstado(true);
      const mapa = await tourStorage.obtenerToursVistos(idUsuario);
      if (!cancelado) {
        setVistos(mapa);
        setCargandoEstado(false);
      }
    }

    cargar();
    return () => {
      cancelado = true;
    };
  }, [idUsuario]);

  useEffect(() => {
    if (!idUsuario && guiaActiva) {
      setGuiaActiva(null);
    }
  }, [idUsuario, guiaActiva]);

  const abrirGuia = useCallback(
    ({ idTour, titulo, subtitulo = '', items = [], forzar = false }) => {
      if (!idTour || !Array.isArray(items) || items.length === 0) {
        return;
      }
      if (!forzar && vistos[idTour]) {
        return;
      }
      setGuiaActiva({ idTour, titulo, subtitulo, items });
    },
    [vistos]
  );

  const cerrarGuia = useCallback(async () => {
    const idTourFinalizado = guiaActiva?.idTour;
    setGuiaActiva(null);

    if (idTourFinalizado && idUsuario) {
      setVistos((prev) => ({ ...prev, [idTourFinalizado]: true }));
      await tourStorage.marcarTourVisto(idUsuario, idTourFinalizado);
    }
  }, [guiaActiva, idUsuario]);

  const estaGuiaVista = useCallback(
    (idTour) => {
      if (cargandoEstado) {
        return true;
      }
      return Boolean(vistos[idTour]);
    },
    [cargandoEstado, vistos]
  );

  const reiniciarTours = useCallback(async () => {
    if (!idUsuario) {
      return;
    }
    await tourStorage.reiniciarToursUsuario(idUsuario);
    setVistos({});
    setVersionReset((v) => v + 1);
  }, [idUsuario]);

  const value = useMemo(
    () => ({
      guiaActiva,
      cargandoEstado,
      versionReset,
      abrirGuia,
      cerrarGuia,
      estaGuiaVista,
      reiniciarTours,
    }),
    [
      guiaActiva,
      cargandoEstado,
      versionReset,
      abrirGuia,
      cerrarGuia,
      estaGuiaVista,
      reiniciarTours,
    ]
  );

  return <TourContext.Provider value={value}>{children}</TourContext.Provider>;
}

export function useTour() {
  return useContext(TourContext);
}

export function useTourPantalla({
  idTour,
  titulo,
  subtitulo = '',
  items,
  activo = true,
  autoIniciar = false,
}) {
  const {
    abrirGuia,
    estaGuiaVista,
    cargandoEstado,
    guiaActiva,
    versionReset,
  } = useTour();

  const intentadoAutoRef = useRef(false);
  const [enfocado, setEnfocado] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setEnfocado(true);
      return () => setEnfocado(false);
    }, [])
  );

  useEffect(() => {
    intentadoAutoRef.current = false;
  }, [idTour, versionReset]);

  useEffect(() => {
    if (!enfocado || !autoIniciar || !activo || cargandoEstado || guiaActiva) {
      return;
    }
    if (intentadoAutoRef.current || estaGuiaVista(idTour)) {
      return;
    }

    intentadoAutoRef.current = true;
    const timer = setTimeout(() => {
      abrirGuia({ idTour, titulo, subtitulo, items, forzar: false });
    }, 350);

    return () => clearTimeout(timer);
  }, [
    enfocado,
    autoIniciar,
    activo,
    cargandoEstado,
    guiaActiva,
    idTour,
    titulo,
    subtitulo,
    items,
    estaGuiaVista,
    abrirGuia,
  ]);

  const lanzarTourManual = useCallback(() => {
    abrirGuia({ idTour, titulo, subtitulo, items, forzar: true });
  }, [idTour, titulo, subtitulo, items, abrirGuia]);

  return { lanzarTourManual };
}

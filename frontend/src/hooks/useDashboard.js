// src/hooks/useDashboard.js
import { useState, useCallback, useEffect, useRef } from 'react';
import {
  temporadaService,
  categoriaService,
  equipoService,
} from '../services/estructuraService';
import { jugadorService } from '../services/jugadorService';
import { representanteService } from '../services/representanteService';
import { usuarioService } from '../services/usuarioService';
import { plantelService } from '../services/plantelService';

const ESTADO_INICIAL = {
  temporadaActiva: null,
  categoriasActivas: 0,
  totalCategorias: 0,
  equiposActivos: 0,
  totalEquipos: 0,
  atletasActivos: 0,
  atletasSinFicha: 0,
  totalRepresentantes: 0,
  personalActivo: 0,
  totalPersonal: 0,
  misEquipos: [],
  misAtletasTotal: 0,
};

function esErrorDeRed(motivo) {
  return motivo && (motivo.estado === 0 || motivo.codigo === 'ERROR_RED' || motivo.codigo === 'TIMEOUT_CONEXION');
}

export const useDashboard = (usuario, esVisible = true) => {
  const esAdmin = usuario?.rol === 'administrador' || usuario?.rol === 'superadmin';
  const idUsuario = usuario?.id || null;

  const [datos, setDatos] = useState(ESTADO_INICIAL);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [sinConexion, setSinConexion] = useState(false);

  const montadoRef = useRef(false);

  const cargarResumen = useCallback(async (forzarRecarga = false) => {
    if (!idUsuario) {
      setDatos(ESTADO_INICIAL);
      setCargando(false);
      setRefrescando(false);
      return;
    }

    if (!forzarRecarga) {
      setCargando(true);
    }

    try {
      if (esAdmin) {
        const [resTemp, resCat, resEq, resJug, resRep, resUsu] = await Promise.allSettled([
          temporadaService.obtenerActiva(forzarRecarga),
          categoriaService.listar({}, forzarRecarga),
          equipoService.listar({}, forzarRecarga),
          jugadorService.listar({ estado: 'activo', limite: 100, offset: 0 }, forzarRecarga),
          representanteService.listar({ estado: 'activo', limite: 1, offset: 0 }, forzarRecarga),
          usuarioService.listar({}, forzarRecarga),
        ]);

        const huboErrorRed = [resTemp, resCat, resEq, resJug, resRep, resUsu].some(
          (r) => r.status === 'rejected' && esErrorDeRed(r.reason)
        );
        setSinConexion(huboErrorRed);

        const temporadaActiva = resTemp.status === 'fulfilled' ? resTemp.value || null : null;

        const listaCategorias = resCat.status === 'fulfilled' && Array.isArray(resCat.value) ? resCat.value : [];
        const categoriasActivas = listaCategorias.filter((c) => c.estado === 'activo').length;

        const listaEquipos = resEq.status === 'fulfilled' && Array.isArray(resEq.value) ? resEq.value : [];
        const equiposActivos = listaEquipos.filter((e) => e.estado === 'activo').length;

        let atletasActivos = 0;
        let atletasSinFicha = 0;
        if (resJug.status === 'fulfilled' && resJug.value) {
          const listaJugadores = Array.isArray(resJug.value.jugadores)
            ? resJug.value.jugadores
            : Array.isArray(resJug.value)
              ? resJug.value
              : [];
          atletasActivos = resJug.value.total ?? listaJugadores.length;
          atletasSinFicha = listaJugadores.filter((j) => !j.tiene_ficha_medica).length;
        }

        const listaUsuarios = resUsu.status === 'fulfilled' && Array.isArray(resUsu.value) ? resUsu.value : [];
        const personalActivo = listaUsuarios.filter((u) => u.estado === 'activo').length;

        setDatos((prev) => ({
          temporadaActiva: resTemp.status === 'fulfilled' ? temporadaActiva : (resTemp.reason?.estado === 404 ? null : prev.temporadaActiva),
          categoriasActivas: resCat.status === 'fulfilled' ? categoriasActivas : prev.categoriasActivas,
          totalCategorias: resCat.status === 'fulfilled' ? listaCategorias.length : prev.totalCategorias,
          equiposActivos: resEq.status === 'fulfilled' ? equiposActivos : prev.equiposActivos,
          totalEquipos: resEq.status === 'fulfilled' ? listaEquipos.length : prev.totalEquipos,
          atletasActivos: resJug.status === 'fulfilled' ? atletasActivos : prev.atletasActivos,
          atletasSinFicha: resJug.status === 'fulfilled' ? atletasSinFicha : prev.atletasSinFicha,
          totalRepresentantes:
            resRep.status === 'fulfilled'
              ? (resRep.value?.total ?? 0)
              : prev.totalRepresentantes,
          personalActivo: resUsu.status === 'fulfilled' ? personalActivo : prev.personalActivo,
          totalPersonal: resUsu.status === 'fulfilled' ? listaUsuarios.length : prev.totalPersonal,
          misEquipos: [],
          misAtletasTotal: 0,
        }));
      } else {
        // Rol entrenador: solo consulta rutas públicas al tenant (sin AdminMiddleware)
        const [resTemp, resMisEq] = await Promise.allSettled([
          temporadaService.obtenerActiva(forzarRecarga),
          plantelService.listarMisEquipos(null, forzarRecarga),
        ]);

        const huboErrorRed = [resTemp, resMisEq].some(
          (r) => r.status === 'rejected' && esErrorDeRed(r.reason)
        );
        setSinConexion(huboErrorRed);

        const misEquipos =
          resMisEq.status === 'fulfilled' && Array.isArray(resMisEq.value?.equipos)
            ? resMisEq.value.equipos
            : null;
        const misAtletasTotal = misEquipos
          ? misEquipos.reduce((acc, eq) => acc + (Number(eq.total_jugadores) || 0), 0)
          : 0;

        setDatos((prev) => ({
          ...ESTADO_INICIAL,
          temporadaActiva:
            resTemp.status === 'fulfilled'
              ? resTemp.value || null
              : resTemp.reason?.estado === 404
                ? null
                : prev.temporadaActiva,
          misEquipos: misEquipos !== null ? misEquipos : prev.misEquipos,
          misAtletasTotal: misEquipos !== null ? misAtletasTotal : prev.misAtletasTotal,
        }));
      }
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }, [esAdmin, idUsuario]);

  // Carga inicial diferida 1 frame; al volver a la pestaña aprovecha caché TTL (60s)
  useEffect(() => {
    if (!esVisible) return;

    if (!montadoRef.current) {
      montadoRef.current = true;
      const frameId = requestAnimationFrame(() => {
        cargarResumen(false);
      });
      return () => cancelAnimationFrame(frameId);
    }

    cargarResumen(false);
  }, [esVisible, cargarResumen]);

  const refrescar = useCallback(() => {
    setRefrescando(true);
    cargarResumen(true);
  }, [cargarResumen]);

  return {
    esAdmin,
    datos,
    cargando,
    refrescando,
    sinConexion,
    refrescar,
  };
};

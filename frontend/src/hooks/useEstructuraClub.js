// src/hooks/useEstructuraClub.js
import { useState, useCallback, useEffect, useRef } from 'react';
import { temporadaService, categoriaService, equipoService } from '../services/estructuraService';

export const useEstructuraClub = (autoCargar = true) => {
  const [temporadas, setTemporadas] = useState([]);
  const [temporadaActiva, setTemporadaActiva] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [equipos, setEquipos] = useState([]);

  const [cargando, setCargando] = useState(autoCargar);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const [filtroModalidad, setFiltroModalidad] = useState('todas');
  const [filtroCategoriaEquipo, setFiltroCategoriaEquipo] = useState('todas');

  const montadoCatRef = useRef(false);
  const montadoEqRef = useRef(false);

  const limpiarError = useCallback(() => setError(null), []);

  const cargarTemporadas = useCallback(async (forzar = false) => {
    try {
      const [lista, activa] = await Promise.all([
        temporadaService.listar(null, forzar),
        temporadaService.obtenerActiva(forzar).catch(() => null),
      ]);
      setTemporadas(Array.isArray(lista) ? lista : []);
      setTemporadaActiva(activa || null);
    } catch (err) {
      console.error('[useEstructuraClub] Error cargando temporadas:', err);
    }
  }, []);

  const cargarCategorias = useCallback(async (modalidad = filtroModalidad, forzar = false) => {
    try {
      const filtros = modalidad !== 'todas' ? { modalidad } : {};
      const lista = await categoriaService.listar(filtros, forzar);
      setCategorias(Array.isArray(lista) ? lista : []);
    } catch (err) {
      console.error('[useEstructuraClub] Error cargando categorías:', err);
    }
  }, [filtroModalidad]);

  const cargarEquipos = useCallback(async (catId = filtroCategoriaEquipo, forzar = false) => {
    try {
      const filtros = catId !== 'todas' ? { idCategoria: catId } : {};
      const lista = await equipoService.listar(filtros, forzar);
      setEquipos(Array.isArray(lista) ? lista : []);
    } catch (err) {
      console.error('[useEstructuraClub] Error cargando equipos:', err);
    }
  }, [filtroCategoriaEquipo]);

  const cargarTodo = useCallback(async (forzar = false) => {
    setCargando(true);
    setError(null);
    try {
      await Promise.all([
        cargarTemporadas(forzar),
        cargarCategorias(filtroModalidad, forzar),
        cargarEquipos(filtroCategoriaEquipo, forzar),
      ]);
    } catch (err) {
      setError(err.message || 'Error al cargar la estructura del club.');
    } finally {
      setCargando(false);
    }
  }, [cargarTemporadas, cargarCategorias, cargarEquipos, filtroModalidad, filtroCategoriaEquipo]);

  // 1. Carga inicial diferida 1 frame para que la transición de pestaña sea instantánea
  useEffect(() => {
    if (!autoCargar) return;
    const frameId = requestAnimationFrame(() => {
      cargarTodo(false);
    });
    return () => cancelAnimationFrame(frameId);
  }, []);

  // 2. Recarga específica y aislada solo cuando cambia el filtro tras montar
  useEffect(() => {
    if (!montadoCatRef.current) {
      montadoCatRef.current = true;
      return;
    }
    cargarCategorias(filtroModalidad, false);
  }, [filtroModalidad]);

  // 3. Recarga específica y aislada solo cuando cambia el filtro tras montar
  useEffect(() => {
    if (!montadoEqRef.current) {
      montadoEqRef.current = true;
      return;
    }
    cargarEquipos(filtroCategoriaEquipo, false);
  }, [filtroCategoriaEquipo]);

  // ================= ACCIONES DE TEMPORADA =================

  const crearTemporada = async (datos) => {
    setGuardando(true);
    setError(null);
    try {
      const nueva = await temporadaService.crear(datos);
      await cargarTemporadas();
      return { exito: true, temporada: nueva };
    } catch (err) {
      setError(err.message || 'Error al crear la temporada.');
      return { exito: false, error: err.message };
    } finally {
      setGuardando(false);
    }
  };

  const actualizarTemporada = async (id, datos) => {
    setGuardando(true);
    setError(null);
    try {
      const actualizada = await temporadaService.actualizar(id, datos);
      await cargarTemporadas();
      return { exito: true, temporada: actualizada };
    } catch (err) {
      setError(err.message || 'Error al actualizar la temporada.');
      return { exito: false, error: err.message };
    } finally {
      setGuardando(false);
    }
  };

  const activarTemporada = async (id) => {
    setGuardando(true);
    setError(null);
    try {
      const activada = await temporadaService.activar(id);
      await cargarTemporadas();
      return { exito: true, temporada: activada };
    } catch (err) {
      setError(err.message || 'Error al activar la temporada.');
      return { exito: false, error: err.message };
    } finally {
      setGuardando(false);
    }
  };

  // ================= ACCIONES DE CATEGORÍA =================

  const crearCategoria = async (datos) => {
    setGuardando(true);
    setError(null);
    try {
      const nueva = await categoriaService.crear(datos);
      await cargarCategorias();
      return { exito: true, categoria: nueva };
    } catch (err) {
      setError(err.message || 'Error al crear la categoría.');
      return { exito: false, error: err.message };
    } finally {
      setGuardando(false);
    }
  };

  const actualizarCategoria = async (id, datos) => {
    setGuardando(true);
    setError(null);
    try {
      const actualizada = await categoriaService.actualizar(id, datos);
      await cargarCategorias();
      return { exito: true, categoria: actualizada };
    } catch (err) {
      setError(err.message || 'Error al actualizar la categoría.');
      return { exito: false, error: err.message };
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstadoCategoria = async (id, estado) => {
    setGuardando(true);
    setError(null);
    try {
      const actualizada = await categoriaService.cambiarEstado(id, estado);
      await cargarCategorias();
      return { exito: true, categoria: actualizada };
    } catch (err) {
      setError(err.message || 'Error al cambiar estado de la categoría.');
      return { exito: false, error: err.message };
    } finally {
      setGuardando(false);
    }
  };

  // ================= ACCIONES DE EQUIPO =================

  const crearEquipo = async (datos) => {
    setGuardando(true);
    setError(null);
    try {
      const nuevo = await equipoService.crear(datos);
      await Promise.all([cargarEquipos(), cargarCategorias()]);
      return { exito: true, equipo: nuevo };
    } catch (err) {
      setError(err.message || 'Error al registrar el equipo.');
      return { exito: false, error: err.message };
    } finally {
      setGuardando(false);
    }
  };

  const actualizarEquipo = async (id, datos) => {
    setGuardando(true);
    setError(null);
    try {
      const actualizado = await equipoService.actualizar(id, datos);
      await Promise.all([cargarEquipos(), cargarCategorias()]);
      return { exito: true, equipo: actualizado };
    } catch (err) {
      setError(err.message || 'Error al actualizar el equipo.');
      return { exito: false, error: err.message };
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstadoEquipo = async (id, estado) => {
    setGuardando(true);
    setError(null);
    try {
      const actualizado = await equipoService.cambiarEstado(id, estado);
      await cargarEquipos();
      return { exito: true, equipo: actualizado };
    } catch (err) {
      setError(err.message || 'Error al cambiar estado del equipo.');
      return { exito: false, error: err.message };
    } finally {
      setGuardando(false);
    }
  };

  return {
    temporadas,
    temporadaActiva,
    categorias,
    equipos,
    cargando,
    guardando,
    error,
    filtroModalidad,
    setFiltroModalidad,
    filtroCategoriaEquipo,
    setFiltroCategoriaEquipo,
    cargarTodo,
    cargarTemporadas,
    cargarCategorias,
    cargarEquipos,
    crearTemporada,
    actualizarTemporada,
    activarTemporada,
    crearCategoria,
    actualizarCategoria,
    cambiarEstadoCategoria,
    crearEquipo,
    actualizarEquipo,
    cambiarEstadoEquipo,
    limpiarError,
  };
};

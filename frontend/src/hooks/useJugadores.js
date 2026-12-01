// src/hooks/useJugadores.js
import { useState, useCallback, useEffect, useRef } from 'react';
import { jugadorService } from '../services/jugadorService';

export const useJugadores = (autoCargar = true) => {
  const [jugadores, setJugadores] = useState([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(autoCargar);
  const [refrescando, setRefrescando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const [filtroGenero, setFiltroGenero] = useState('todos');
  const [filtroEstado, setFiltroEstado] = useState('activo');
  const [busqueda, setBusqueda] = useState('');
  const primeraCargaRef = useRef(true);

  const limpiarError = useCallback(() => setError(null), []);

  const cargarJugadores = useCallback(async (forzar = false) => {
    setCargando(true);
    setError(null);
    try {
      const resp = await jugadorService.listar({
        genero: filtroGenero !== 'todos' ? filtroGenero : undefined,
        estado: filtroEstado !== 'todos' ? filtroEstado : undefined,
        q: busqueda.trim() !== '' ? busqueda.trim() : undefined,
        limite: 100,
        offset: 0,
      }, forzar);

      if (resp && Array.isArray(resp.jugadores)) {
        setJugadores(resp.jugadores);
        setTotal(resp.total ?? resp.jugadores.length);
      } else if (Array.isArray(resp)) {
        setJugadores(resp);
        setTotal(resp.length);
      } else {
        setJugadores([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('[useJugadores] Error cargando atletas:', err);
      setError(err.message || 'Error al cargar el listado de atletas.');
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }, [filtroGenero, filtroEstado, busqueda]);

  const refrescar = useCallback(() => {
    setRefrescando(true);
    cargarJugadores(true);
  }, [cargarJugadores]);

  useEffect(() => {
    if (!autoCargar) return;
    if (primeraCargaRef.current) {
      primeraCargaRef.current = false;
      const frameId = requestAnimationFrame(() => {
        cargarJugadores();
      });
      return () => cancelAnimationFrame(frameId);
    }
    cargarJugadores();
  }, [autoCargar, cargarJugadores]);

  const crearJugador = async (datosJugador, datosFicha = null) => {
    setGuardando(true);
    setError(null);
    try {
      const nuevo = await jugadorService.crear(datosJugador, datosFicha);
      await cargarJugadores(true);
      return nuevo;
    } catch (err) {
      setError(err.message || 'No fue posible inscribir al atleta.');
      throw err;
    } finally {
      setGuardando(false);
    }
  };

  const actualizarJugador = async (id, datosJugador) => {
    setGuardando(true);
    setError(null);
    try {
      const actualizado = await jugadorService.actualizar(id, datosJugador);
      await cargarJugadores(true);
      return actualizado;
    } catch (err) {
      setError(err.message || 'No fue posible actualizar los datos del atleta.');
      throw err;
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (id, nuevoEstado) => {
    setGuardando(true);
    setError(null);
    try {
      const res = await jugadorService.cambiarEstado(id, nuevoEstado);
      await cargarJugadores(true);
      return res;
    } catch (err) {
      setError(err.message || 'No fue posible cambiar el estado del atleta.');
      throw err;
    } finally {
      setGuardando(false);
    }
  };

  const eliminarJugador = async (id) => {
    setGuardando(true);
    setError(null);
    try {
      const res = await jugadorService.eliminar(id);
      await cargarJugadores(true);
      return res;
    } catch (err) {
      setError(err.message || 'No fue posible retirar al atleta.');
      throw err;
    } finally {
      setGuardando(false);
    }
  };

  const guardarFichaMedica = async (idJugador, datosFicha) => {
    setGuardando(true);
    setError(null);
    try {
      const ficha = await jugadorService.guardarFichaMedica(idJugador, datosFicha);
      await cargarJugadores(true);
      return ficha;
    } catch (err) {
      setError(err.message || 'No fue posible guardar la ficha médica.');
      throw err;
    } finally {
      setGuardando(false);
    }
  };

  const obtenerFichaMedica = async (idJugador) => {
    try {
      return await jugadorService.obtenerFichaMedica(idJugador);
    } catch (err) {
      console.error('[useJugadores] Error obteniendo ficha médica:', err);
      throw err;
    }
  };

  const verificarDisponibilidadCedula = async (tipoCedula, cedula, excluirId = null) => {
    try {
      return await jugadorService.verificarDisponibilidad({
        tipo_cedula: tipoCedula,
        cedula,
        excluir_id: excluirId,
      });
    } catch (err) {
      console.warn('[useJugadores] Error verificando disponibilidad de cédula:', err);
      return { disponible: true };
    }
  };

  return {
    jugadores,
    total,
    cargando,
    refrescando,
    guardando,
    error,
    filtroGenero,
    setFiltroGenero,
    filtroEstado,
    setFiltroEstado,
    busqueda,
    setBusqueda,
    limpiarError,
    cargarJugadores,
    refrescar,
    crearJugador,
    actualizarJugador,
    cambiarEstado,
    eliminarJugador,
    guardarFichaMedica,
    obtenerFichaMedica,
    verificarDisponibilidadCedula,
  };
};

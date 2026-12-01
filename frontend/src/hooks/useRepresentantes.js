// src/hooks/useRepresentantes.js
import { useState, useCallback, useEffect, useRef } from 'react';
import { representanteService } from '../services/representanteService';
import { jugadorService } from '../services/jugadorService';

export const useRepresentantes = (autoCargar = true) => {
  const [representantes, setRepresentantes] = useState([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(autoCargar);
  const [refrescando, setRefrescando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [error, setError] = useState(null);

  const [filtroEstado, setFiltroEstado] = useState('activo');
  const [busqueda, setBusqueda] = useState('');
  const [busquedaDebounced, setBusquedaDebounced] = useState('');
  const primeraCargaRef = useRef(true);

  const limpiarError = useCallback(() => setError(null), []);

  // Desacoplar búsqueda de red con debounce para evitar HTTP 429
  useEffect(() => {
    const timer = setTimeout(() => {
      setBusquedaDebounced(busqueda.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [busqueda]);

  const cargarRepresentantes = useCallback(async (forzar = false) => {
    setCargando(true);
    setError(null);
    try {
      const resp = await representanteService.listar({
        estado: filtroEstado !== 'todos' ? filtroEstado : undefined,
        q: busquedaDebounced !== '' ? busquedaDebounced : undefined,
        limite: 100,
        offset: 0,
      }, forzar);

      if (resp && Array.isArray(resp.representantes)) {
        setRepresentantes(resp.representantes);
        setTotal(resp.total ?? resp.representantes.length);
      } else if (Array.isArray(resp)) {
        setRepresentantes(resp);
        setTotal(resp.length);
      } else {
        setRepresentantes([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('[useRepresentantes] Error cargando representantes:', err);
      setError(err.message || 'Error al cargar el listado de representantes.');
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }, [filtroEstado, busquedaDebounced]);

  const refrescar = useCallback(() => {
    setRefrescando(true);
    cargarRepresentantes(true);
  }, [cargarRepresentantes]);

  useEffect(() => {
    if (!autoCargar) return;
    if (primeraCargaRef.current) {
      primeraCargaRef.current = false;
      const frameId = requestAnimationFrame(() => {
        cargarRepresentantes();
      });
      return () => cancelAnimationFrame(frameId);
    }
    cargarRepresentantes();
  }, [autoCargar, cargarRepresentantes]);

  const obtenerDetalle = async (id, forzar = false) => {
    setCargandoDetalle(true);
    try {
      return await representanteService.obtenerPorId(id, forzar);
    } catch (err) {
      console.error('[useRepresentantes] Error obteniendo detalle:', err);
      throw err;
    } finally {
      setCargandoDetalle(false);
    }
  };

  const listarAtletasDisponibles = async () => {
    try {
      const resp = await jugadorService.listar({ estado: 'activo', limite: 100, offset: 0 });
      return resp && Array.isArray(resp.jugadores) ? resp.jugadores : [];
    } catch (err) {
      console.error('[useRepresentantes] Error cargando atletas disponibles:', err);
      return [];
    }
  };

  const verificarDisponibilidad = async ({
    tipoCedula = null,
    cedula = null,
    correo = null,
    telefono = null,
    excluirId = null,
  }) => {
    try {
      return await representanteService.verificarDisponibilidad({
        tipo_cedula: tipoCedula,
        cedula,
        correo,
        telefono,
        excluir_id: excluirId,
      });
    } catch (err) {
      console.warn('[useRepresentantes] Error verificando disponibilidad:', err);
      return {
        disponible: true,
        cedula_disponible: true,
        correo_disponible: true,
        telefono_disponible: true,
        existe: false,
        representante: null,
      };
    }
  };

  const crearRepresentante = async (datos) => {
    setGuardando(true);
    setError(null);
    try {
      const nuevo = await representanteService.crear(datos);
      await cargarRepresentantes(true);
      return nuevo;
    } catch (err) {
      setError(err.message || 'No fue posible registrar al representante.');
      throw err;
    } finally {
      setGuardando(false);
    }
  };

  const actualizarRepresentante = async (id, datos) => {
    setGuardando(true);
    setError(null);
    try {
      const actualizado = await representanteService.actualizar(id, datos);
      await cargarRepresentantes(true);
      return actualizado;
    } catch (err) {
      setError(err.message || 'No fue posible actualizar los datos del representante.');
      throw err;
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (id, nuevoEstado) => {
    setGuardando(true);
    setError(null);
    try {
      const res = await representanteService.cambiarEstado(id, nuevoEstado);
      await cargarRepresentantes(true);
      return res;
    } catch (err) {
      setError(err.message || 'No fue posible cambiar el estado del representante.');
      throw err;
    } finally {
      setGuardando(false);
    }
  };

  const vincularAtleta = async (idJugador, idRepresentante, parentesco, esContactoPrincipal) => {
    setGuardando(true);
    try {
      const vinculo = await representanteService.vincularAJugador(idJugador, {
        id_representante: idRepresentante,
        parentesco,
        es_contacto_principal: esContactoPrincipal,
      });
      const detalleActualizado = await representanteService.obtenerPorId(idRepresentante, true);
      await cargarRepresentantes(true);
      return { vinculo, detalleActualizado };
    } catch (err) {
      throw err;
    } finally {
      setGuardando(false);
    }
  };

  const actualizarVinculoAtleta = async (idJugador, idRepresentante, parentesco, esContactoPrincipal) => {
    setGuardando(true);
    try {
      const vinculo = await representanteService.actualizarVinculo(idJugador, idRepresentante, {
        parentesco,
        es_contacto_principal: esContactoPrincipal,
      });
      const detalleActualizado = await representanteService.obtenerPorId(idRepresentante, true);
      await cargarRepresentantes(true);
      return { vinculo, detalleActualizado };
    } catch (err) {
      throw err;
    } finally {
      setGuardando(false);
    }
  };

  const desvincularAtleta = async (idJugador, idRepresentante) => {
    setGuardando(true);
    try {
      await representanteService.desvincularDeJugador(idJugador, idRepresentante);
      const detalleActualizado = await representanteService.obtenerPorId(idRepresentante, true);
      await cargarRepresentantes(true);
      return detalleActualizado;
    } catch (err) {
      throw err;
    } finally {
      setGuardando(false);
    }
  };

  return {
    representantes,
    total,
    cargando,
    refrescando,
    guardando,
    cargandoDetalle,
    error,
    filtroEstado,
    setFiltroEstado,
    busqueda,
    setBusqueda,
    limpiarError,
    cargarRepresentantes,
    refrescar,
    obtenerDetalle,
    listarAtletasDisponibles,
    verificarDisponibilidad,
    crearRepresentante,
    actualizarRepresentante,
    cambiarEstado,
    vincularAtleta,
    actualizarVinculoAtleta,
    desvincularAtleta,
  };
};

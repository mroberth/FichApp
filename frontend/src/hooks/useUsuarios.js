// src/hooks/useUsuarios.js
import { useState, useCallback, useEffect, useRef } from 'react';
import { usuarioService } from '../services/usuarioService';

export const useUsuarios = (autoCargar = true) => {
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(autoCargar);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [filtroRol, setFiltroRol] = useState('todos');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const primeraCargaRef = useRef(true);

  const limpiarError = useCallback(() => setError(null), []);

  const cargarUsuarios = useCallback(async (sobreescribirFiltros = {}, forzarRecarga = false) => {
    setCargando(true);
    setError(null);

    const filtros = {
      rol: sobreescribirFiltros.rol ?? filtroRol,
      estado: sobreescribirFiltros.estado ?? filtroEstado,
    };

    try {
      const lista = await usuarioService.listar(filtros, forzarRecarga);
      setUsuarios(Array.isArray(lista) ? lista : []);
    } catch (err) {
      setError(err.message || 'Error al obtener el listado de personal.');
    } finally {
      setCargando(false);
    }
  }, [filtroRol, filtroEstado]);

  useEffect(() => {
    if (!autoCargar) return;
    if (primeraCargaRef.current) {
      primeraCargaRef.current = false;
      const frameId = requestAnimationFrame(() => {
        cargarUsuarios();
      });
      return () => cancelAnimationFrame(frameId);
    }
    cargarUsuarios();
  }, [cargarUsuarios, autoCargar]);

  const crearUsuario = async (datos) => {
    setGuardando(true);
    setError(null);
    try {
      const nuevo = await usuarioService.crear(datos);
      await cargarUsuarios();
      return { exito: true, usuario: nuevo };
    } catch (err) {
      setError(err.message || 'Error al registrar el nuevo miembro del personal.');
      return { exito: false, error: err.message };
    } finally {
      setGuardando(false);
    }
  };

  const actualizarUsuario = async (id, datos) => {
    setGuardando(true);
    setError(null);
    try {
      const actualizado = await usuarioService.actualizar(id, datos);
      await cargarUsuarios();
      return { exito: true, usuario: actualizado };
    } catch (err) {
      setError(err.message || 'Error al actualizar los datos del usuario.');
      return { exito: false, error: err.message };
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (id, nuevoEstado) => {
    setGuardando(true);
    setError(null);
    try {
      const actualizado = await usuarioService.cambiarEstado(id, nuevoEstado);
      await cargarUsuarios();
      return { exito: true, usuario: actualizado };
    } catch (err) {
      setError(err.message || 'Error al modificar el estado del usuario.');
      return { exito: false, error: err.message };
    } finally {
      setGuardando(false);
    }
  };

  return {
    usuarios,
    cargando,
    guardando,
    error,
    filtroRol,
    filtroEstado,
    setFiltroRol,
    setFiltroEstado,
    cargarUsuarios,
    crearUsuario,
    actualizarUsuario,
    cambiarEstado,
    limpiarError,
  };
};

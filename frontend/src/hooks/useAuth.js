// src/hooks/useAuth.js
import { useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';
import { storage } from '../services/storage';

export function useAuth() {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [inicializando, setInicializando] = useState(true);
  const [error, setError] = useState(null);

  // Verificar si ya existe una sesión guardada en SecureStore al abrir la app
  const verificarSesion = useCallback(async () => {
    try {
      const token = await storage.obtenerToken();
      const usuarioGuardado = await storage.obtenerUsuario();

      if (token && usuarioGuardado) {
        setUsuario(usuarioGuardado);
        // Opcional en segundo plano: sincronizar perfil vivo
        authService.obtenerPerfil()
          .then((perfilVivo) => setUsuario(perfilVivo))
          .catch(() => {
            // Si el token fue revocado en el servidor, limpiar
            storage.limpiarSesion();
            setUsuario(null);
          });
      }
    } catch {
      setUsuario(null);
    } finally {
      setInicializando(false);
    }
  }, []);

  useEffect(() => {
    verificarSesion();
  }, [verificarSesion]);

  const login = async (nombreUsuario, clave) => {
    setCargando(true);
    setError(null);

    try {
      const resultado = await authService.login(nombreUsuario, clave);
      setUsuario(resultado.usuario);
      return { exito: true, datos: resultado };
    } catch (err) {
      const mensaje = err.message || 'Error al iniciar sesión.';
      setError(mensaje);
      return { exito: false, error: mensaje, codigo: err.codigo };
    } finally {
      setCargando(false);
    }
  };

  const logout = async () => {
    setCargando(true);
    try {
      await authService.logout();
    } finally {
      setUsuario(null);
      setError(null);
      setCargando(false);
    }
  };

  const limpiarError = () => setError(null);

  const actualizarUsuarioLocal = useCallback(async (datosNuevos) => {
    setUsuario((prev) => {
      const actualizado = { ...prev, ...datosNuevos };
      storage.guardarUsuario(actualizado);
      return actualizado;
    });
  }, []);

  return {
    usuario,
    cargando,
    inicializando,
    error,
    estaAutenticado: Boolean(usuario),
    login,
    logout,
    limpiarError,
    recargarSesion: verificarSesion,
    actualizarUsuarioLocal,
  };
}

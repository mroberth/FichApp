import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { registrarManejadorSesionExpirada } from '../../../shared/api/httpClient';
import { queryClient } from '../../../shared/api/queryClient';
import { sessionStorage } from '../../../shared/storage/sessionStorage';
import { authService } from '../services/authService';

const AuthContext = createContext({
  usuario: null,
  token: null,
  estaAutenticado: false,
  cargandoSesion: true,
  establecerSesion: async () => {},
  actualizarUsuarioLocal: async () => {},
  cerrarSesion: async () => {},
});

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [usuario, setUsuario] = useState(null);
  const [cargandoSesion, setCargandoSesion] = useState(true);

  const limpiarEstadoLocal = useCallback(async () => {
    await sessionStorage.limpiarSesion();
    queryClient.clear();
    setToken(null);
    setUsuario(null);
  }, []);

  useEffect(() => {
    registrarManejadorSesionExpirada(() => {
      limpiarEstadoLocal();
    });
    return () => registrarManejadorSesionExpirada(null);
  }, [limpiarEstadoLocal]);

  useEffect(() => {
    let activo = true;

    async function hidratarSesion() {
      try {
        const sesionGuardada = await sessionStorage.obtenerSesion();
        if (!sesionGuardada?.token) {
          return;
        }

        if (activo) {
          setToken(sesionGuardada.token);
          setUsuario(sesionGuardada.usuario);
        }

        try {
          const perfilActualizado = await authService.obtenerPerfil();
          if (activo && perfilActualizado) {
            setUsuario(perfilActualizado);
            await sessionStorage.guardarUsuario(perfilActualizado);
          }
        } catch (error) {
          if (error?.status === 401) {
            if (activo) {
              await limpiarEstadoLocal();
            }
          }
        }
      } finally {
        if (activo) {
          setCargandoSesion(false);
        }
      }
    }

    hidratarSesion();

    return () => {
      activo = false;
    };
  }, [limpiarEstadoLocal]);

  const establecerSesion = useCallback(async ({ token: nuevoToken, usuario: nuevoUsuario, expira_en: expiraEn }) => {
    await sessionStorage.guardarSesion({
      token: nuevoToken,
      usuario: nuevoUsuario,
      expiraEn,
    });
    setToken(nuevoToken);
    setUsuario(nuevoUsuario);
  }, []);

  const actualizarUsuarioLocal = useCallback(async (nuevoUsuario) => {
    setUsuario(nuevoUsuario);
    await sessionStorage.guardarUsuario(nuevoUsuario);
  }, []);

  const cerrarSesion = useCallback(async () => {
    try {
      if (token) {
        await authService.cerrarSesion();
      }
    } catch {
      // Garantiza cierre de sesión local incluso sin conectividad o con token ya revocado.
    } finally {
      await limpiarEstadoLocal();
    }
  }, [token, limpiarEstadoLocal]);

  const value = useMemo(
    () => ({
      usuario,
      token,
      estaAutenticado: Boolean(token && usuario),
      cargandoSesion,
      establecerSesion,
      actualizarUsuarioLocal,
      cerrarSesion,
    }),
    [usuario, token, cargandoSesion, establecerSesion, actualizarUsuarioLocal, cerrarSesion]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

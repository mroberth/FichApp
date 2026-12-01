// src/services/authService.js
import { api } from './api';
import { storage } from './storage';

export const authService = {
  async login(nombreUsuario, clave) {
    const resultado = await api.post('/api/v1/auth/login', {
      nombre_usuario: nombreUsuario.trim(),
      clave,
    });

    if (resultado.token) {
      await storage.guardarToken(resultado.token);
    }
    if (resultado.usuario) {
      await storage.guardarUsuario(resultado.usuario);
    }

    return resultado;
  },

  async logout() {
    try {
      await api.post('/api/v1/auth/logout');
    } catch (e) {
      // Si el servidor falla o el token ya expiró, se limpia el almacenamiento local igualmente
      console.warn('Error al notificar cierre de sesión al servidor:', e.message);
    } finally {
      api.limpiarCache();
      await storage.limpiarSesion();
    }
  },

  async obtenerPerfil() {
    const perfil = await api.get('/api/v1/auth/perfil');
    if (perfil) {
      await storage.guardarUsuario(perfil);
    }
    return perfil;
  },
};

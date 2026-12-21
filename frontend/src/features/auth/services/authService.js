import { httpClient } from '../../../shared/api/httpClient';

export const authService = {
  async iniciarSesion({ nombreUsuario, clave }) {
    return httpClient.post(
      '/api/v1/auth/login',
      {
        nombre_usuario: nombreUsuario.trim().toLowerCase(),
        clave,
      },
      { requiereAuth: false }
    );
  },

  async cerrarSesion() {
    return httpClient.post('/api/v1/auth/logout', undefined, { requiereAuth: true });
  },

  async obtenerPerfil() {
    return httpClient.get('/api/v1/auth/perfil', { requiereAuth: true });
  },

  async actualizarPerfil(payload) {
    return httpClient.put('/api/v1/auth/perfil', payload, { requiereAuth: true });
  },

  async cambiarClave(payload) {
    return httpClient.put('/api/v1/auth/clave', payload, { requiereAuth: true });
  },

  async listarSesiones() {
    return httpClient.get('/api/v1/auth/sesiones', { requiereAuth: true });
  },

  async revocarSesion(idSesion) {
    return httpClient.delete(`/api/v1/auth/sesiones/${encodeURIComponent(String(idSesion))}`, {
      requiereAuth: true,
    });
  },
};

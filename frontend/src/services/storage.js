// src/services/storage.js
import * as SecureStore from 'expo-secure-store';

const CLAVE_TOKEN = 'fichapp_auth_token';
const CLAVE_USUARIO = 'fichapp_auth_usuario';

export const storage = {
  async guardarToken(token) {
    try {
      await SecureStore.setItemAsync(CLAVE_TOKEN, token);
    } catch (e) {
      console.warn('Error al guardar token seguro:', e);
    }
  },

  async obtenerToken() {
    try {
      return await SecureStore.getItemAsync(CLAVE_TOKEN);
    } catch (e) {
      console.warn('Error al recuperar token seguro:', e);
      return null;
    }
  },

  async eliminarToken() {
    try {
      await SecureStore.deleteItemAsync(CLAVE_TOKEN);
    } catch (e) {
      console.warn('Error al eliminar token seguro:', e);
    }
  },

  async guardarUsuario(usuario) {
    try {
      await SecureStore.setItemAsync(CLAVE_USUARIO, JSON.stringify(usuario));
    } catch (e) {
      console.warn('Error al guardar datos de usuario:', e);
    }
  },

  async obtenerUsuario() {
    try {
      const data = await SecureStore.getItemAsync(CLAVE_USUARIO);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.warn('Error al recuperar datos de usuario:', e);
      return null;
    }
  },

  async eliminarUsuario() {
    try {
      await SecureStore.deleteItemAsync(CLAVE_USUARIO);
    } catch (e) {
      console.warn('Error al eliminar datos de usuario:', e);
    }
  },

  async limpiarSesion() {
    await Promise.all([
      this.eliminarToken(),
      this.eliminarUsuario(),
    ]);
  },
};

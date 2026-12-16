import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const CLAVE_TOKEN = 'fichapp_sesion_token';
const CLAVE_USUARIO = 'fichapp_sesion_usuario';
const CLAVE_EXPIRA = 'fichapp_sesion_expira';
const CLAVE_USUARIO_RECORDADO = 'fichapp_usuario_recordado';

async function escribirClave(clave, valor) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(clave, valor);
    }
    return;
  }
  await SecureStore.setItemAsync(clave, valor);
}

async function leerClave(clave) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(clave);
    }
    return null;
  }
  return SecureStore.getItemAsync(clave);
}

async function eliminarClave(clave) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(clave);
    }
    return;
  }
  await SecureStore.deleteItemAsync(clave);
}

export const sessionStorage = {
  async guardarSesion({ token, usuario, expiraEn }) {
    await Promise.all([
      escribirClave(CLAVE_TOKEN, String(token)),
      escribirClave(CLAVE_USUARIO, JSON.stringify(usuario)),
      expiraEn ? escribirClave(CLAVE_EXPIRA, String(expiraEn)) : Promise.resolve(),
    ]);
  },

  async guardarUsuario(usuario) {
    await escribirClave(CLAVE_USUARIO, JSON.stringify(usuario));
  },

  async obtenerToken() {
    return leerClave(CLAVE_TOKEN);
  },

  async obtenerSesion() {
    const [token, usuarioRaw, expiraEn] = await Promise.all([
      leerClave(CLAVE_TOKEN),
      leerClave(CLAVE_USUARIO),
      leerClave(CLAVE_EXPIRA),
    ]);

    if (!token) {
      return null;
    }

    let usuario = null;
    if (usuarioRaw) {
      try {
        usuario = JSON.parse(usuarioRaw);
      } catch {
        usuario = null;
      }
    }

    return { token, usuario, expiraEn };
  },

  async limpiarSesion() {
    await Promise.all([
      eliminarClave(CLAVE_TOKEN),
      eliminarClave(CLAVE_USUARIO),
      eliminarClave(CLAVE_EXPIRA),
    ]);
  },

  async guardarUsuarioRecordado(nombreUsuario) {
    const limpio = String(nombreUsuario || '').trim().toLowerCase();
    if (!limpio) {
      await eliminarClave(CLAVE_USUARIO_RECORDADO);
      return;
    }
    await escribirClave(CLAVE_USUARIO_RECORDADO, limpio);
  },

  async obtenerUsuarioRecordado() {
    return leerClave(CLAVE_USUARIO_RECORDADO);
  },

  async limpiarUsuarioRecordado() {
    await eliminarClave(CLAVE_USUARIO_RECORDADO);
  },
};

import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const PREFIJO_CLAVE = 'fichapp_notif_leidas_';
const MAX_IDS_GUARDADOS = 150;

function obtenerClaveUsuario(idUsuario) {
  const id = String(idUsuario || 'anon').replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${PREFIJO_CLAVE}${id}`;
}

async function escribir(clave, valor) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(clave, valor);
    }
    return;
  }
  await SecureStore.setItemAsync(clave, valor);
}

async function leer(clave) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(clave);
    }
    return null;
  }
  return SecureStore.getItemAsync(clave);
}

async function eliminar(clave) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(clave);
    }
    return;
  }
  await SecureStore.deleteItemAsync(clave);
}

function compactarMapa(mapa) {
  const entradas = Object.entries(mapa || {}).filter(([, vista]) => Boolean(vista));
  if (entradas.length <= MAX_IDS_GUARDADOS) {
    return Object.fromEntries(entradas);
  }
  return Object.fromEntries(entradas.slice(entradas.length - MAX_IDS_GUARDADOS));
}

export const notificacionesStorage = {
  async obtenerLeidas(idUsuario) {
    try {
      const raw = await leer(obtenerClaveUsuario(idUsuario));
      if (!raw) {
        return {};
      }
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  },

  async marcarLeida(idUsuario, idNotificacion) {
    if (!idNotificacion) {
      return {};
    }
    try {
      const actuales = await this.obtenerLeidas(idUsuario);
      const actualizadas = compactarMapa({
        ...actuales,
        [String(idNotificacion)]: true,
      });
      await escribir(obtenerClaveUsuario(idUsuario), JSON.stringify(actualizadas));
      return actualizadas;
    } catch {
      return {};
    }
  },

  async marcarVariasLeidas(idUsuario, ids = []) {
    if (!Array.isArray(ids) || ids.length === 0) {
      return this.obtenerLeidas(idUsuario);
    }
    try {
      const actuales = await this.obtenerLeidas(idUsuario);
      const siguientes = { ...actuales };
      for (const id of ids) {
        if (id) {
          siguientes[String(id)] = true;
        }
      }
      const compactas = compactarMapa(siguientes);
      await escribir(obtenerClaveUsuario(idUsuario), JSON.stringify(compactas));
      return compactas;
    } catch {
      return {};
    }
  },

  async limpiar(idUsuario) {
    try {
      await eliminar(obtenerClaveUsuario(idUsuario));
    } catch {
      // Silencioso: no interrumpe la experiencia si falla almacenamiento local.
    }
  },
};

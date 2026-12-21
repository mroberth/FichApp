import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const PREFIJO_CLAVE = 'fichapp_tours_vistos_';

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

export const tourStorage = {
  async obtenerToursVistos(idUsuario) {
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

  async marcarTourVisto(idUsuario, idTour) {
    if (!idTour) {
      return;
    }
    try {
      const actuales = await this.obtenerToursVistos(idUsuario);
      actuales[idTour] = true;
      await escribir(obtenerClaveUsuario(idUsuario), JSON.stringify(actuales));
    } catch {
      // Silencioso: no bloquea la experiencia si falla el almacenamiento local.
    }
  },

  async reiniciarToursUsuario(idUsuario) {
    try {
      await eliminar(obtenerClaveUsuario(idUsuario));
    } catch {
      // Silencioso.
    }
  },
};

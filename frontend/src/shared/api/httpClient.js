import { sessionStorage } from '../storage/sessionStorage';

const URL_BASE_API = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/+$/, '');
const TIMEOUT_MS = 15000;

let manejadorSesionExpirada = null;

export class ApiError extends Error {
  constructor(mensaje, { codigo = 'ERROR_DESCONOCIDO', status = 0, detalles = null } = {}) {
    super(mensaje);
    this.name = 'ApiError';
    this.codigo = codigo;
    this.status = status;
    this.detalles = detalles;
  }
}

export function registrarManejadorSesionExpirada(callback) {
  manejadorSesionExpirada = callback;
}

function construirUrl(ruta) {
  if (!URL_BASE_API) {
    throw new ApiError(
      'Falta configurar EXPO_PUBLIC_API_URL en el archivo .env del frontend.',
      { codigo: 'CONFIGURACION_FALTANTE', status: 0 }
    );
  }
  const rutaNormalizada = ruta.startsWith('/') ? ruta : `/${ruta}`;
  return `${URL_BASE_API}${rutaNormalizada}`;
}

async function solicitar(ruta, { method = 'GET', body, token, requiereAuth = true, signal } = {}) {
  const url = construirUrl(ruta);
  const controller = new AbortController();
  const temporizador = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const headers = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let tokenActivo = token;
  if (requiereAuth && !tokenActivo) {
    tokenActivo = await sessionStorage.obtenerToken();
  }

  if (tokenActivo) {
    headers.Authorization = `Bearer ${tokenActivo}`;
  }

  try {
    const respuesta = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: signal || controller.signal,
    });

    const textoCrudo = await respuesta.text();
    let payload = null;
    if (textoCrudo) {
      try {
        payload = JSON.parse(textoCrudo);
      } catch {
        payload = null;
      }
    }

    if (!respuesta.ok || payload?.exito === false) {
      const codigo = payload?.error?.codigo || 'ERROR_HTTP';
      const mensaje =
        payload?.error?.mensaje ||
        'No se pudo completar la solicitud. Verifica tu conexión e intenta de nuevo.';

      if (
        respuesta.status === 401 &&
        requiereAuth &&
        (codigo === 'TOKEN_INVALIDO_O_EXPIRADO' || codigo === 'TOKEN_NO_SUMINISTRADO')
      ) {
        if (typeof manejadorSesionExpirada === 'function') {
          manejadorSesionExpirada();
        }
      }

      throw new ApiError(mensaje, {
        codigo,
        status: respuesta.status,
        detalles: payload?.error || null,
      });
    }

    return payload?.datos ?? null;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error?.name === 'AbortError') {
      throw new ApiError(
        'El servidor tardó demasiado en responder. Verifica que el backend esté activo e intenta de nuevo.',
        { codigo: 'TIMEOUT_RED', status: 0 }
      );
    }

    throw new ApiError(
      'No fue posible conectar con el servidor de FichApp. Revisa tu red o la URL configurada.',
      { codigo: 'ERROR_RED', status: 0 }
    );
  } finally {
    clearTimeout(temporizador);
  }
}

export const httpClient = {
  get: (ruta, opciones) => solicitar(ruta, { ...opciones, method: 'GET' }),
  post: (ruta, body, opciones) => solicitar(ruta, { ...opciones, method: 'POST', body }),
  put: (ruta, body, opciones) => solicitar(ruta, { ...opciones, method: 'PUT', body }),
  patch: (ruta, body, opciones) => solicitar(ruta, { ...opciones, method: 'PATCH', body }),
  delete: (ruta, opciones) => solicitar(ruta, { ...opciones, method: 'DELETE' }),
};

// src/services/api.js
import { Platform } from "react-native";
import { storage } from "./storage";

// Selección inteligente de la URL base según plataforma de ejecución
const obtenerBaseUrl = () => {
  if (Platform.OS === "web") {
    return "http://localhost:8000";
  }
  if (Platform.OS === "android") {
    // 192.168.50.106 es la dirección IP de la máquina host en la red local
    return "http://192.168.50.106:8000";
  }
  // iOS Simulator o fallback
  return "http://localhost:8000";
};

export let API_BASE_URL = obtenerBaseUrl();

export const cambiarApiBaseUrl = (nuevaUrl) => {
  if (typeof nuevaUrl === "string" && nuevaUrl.trim() !== "") {
    API_BASE_URL = nuevaUrl.trim().replace(/\/+$/, "");
    console.log(`[FichApp API] URL Base actualizada a: ${API_BASE_URL}`);
  }
};

class ApiError extends Error {
  constructor(
    mensaje,
    codigo = "ERROR_DESCONOCIDO",
    estado = 400,
    detalles = null,
  ) {
    super(mensaje);
    this.name = "ApiError";
    this.codigo = codigo;
    this.estado = estado;
    this.detalles = detalles;
  }
}

// Memoria caché en memoria y deduplicación de peticiones GET en vuelo
const CACHE_GET = new Map();
const TTL_CACHE_DEFAULT_MS = 60000; // 60 segundos de vigencia en lecturas

export const invalidarCache = (patron = "") => {
  if (!patron) {
    CACHE_GET.clear();
    if (__DEV__)
      console.log("[FichApp Cache] Todo el caché en memoria fue liberado.");
    return;
  }
  for (const clave of Array.from(CACHE_GET.keys())) {
    if (clave.includes(patron)) {
      CACHE_GET.delete(clave);
      if (__DEV__) console.log(`[FichApp Cache] Clave invalidada: ${clave}`);
    }
  }
};

const autoInvalidarPorMutacion = (endpoint) => {
  const match = endpoint.match(/\/api\/v1\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    const recurso = match[1];
    invalidarCache(`/api/v1/${recurso}`);

    // Relaciones cruzadas de recursos
    if (recurso === "categorias" || recurso === "equipos") {
      invalidarCache("/api/v1/categorias");
      invalidarCache("/api/v1/equipos");
    } else if (recurso === "temporadas") {
      invalidarCache("/api/v1/temporadas");
    }
  }
};

async function peticion(endpoint, opciones = {}) {
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  const metodo = (opciones.method || "GET").toUpperCase();
  const esGet = metodo === "GET";
  const forzarRecarga = Boolean(opciones.forzarRecarga);
  const esDisponibilidad = endpoint.includes("disponibilidad");
  const cacheTtl = esDisponibilidad
    ? 0
    : typeof opciones.cacheTtl === "number"
      ? opciones.cacheTtl
      : TTL_CACHE_DEFAULT_MS;

  // 1. Verificación de Caché en Memoria y Deduplicación para peticiones GET
  if (esGet && !forzarRecarga && cacheTtl > 0) {
    const entrada = CACHE_GET.get(url);
    if (entrada) {
      const ahora = Date.now();
      // Si el dato está en memoria y aún es fresco
      if (
        entrada.datos !== undefined &&
        ahora - entrada.timestamp < entrada.expiracionMs
      ) {
        if (__DEV__) {
          console.log(
            `[FichApp Cache Hit] ${url} (Servido desde memoria, 0 peticiones de red)`,
          );
        }
        return entrada.datos;
      }
      // Si hay una petición idéntica en vuelo, reutilizar la misma promesa
      if (entrada.promesa) {
        if (__DEV__) {
          console.log(
            `[FichApp Deduplicación] Reutilizando petición en vuelo para: ${url}`,
          );
        }
        return await entrada.promesa;
      }
    }
  }

  // 2. Ejecución de la petición HTTP
  const ejecutarPeticionHttp = async () => {
    const token = await storage.obtenerToken();

    const headers = {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opciones.headers || {}),
    };

    const configuracion = {
      ...opciones,
      headers,
    };

    if (opciones.body && typeof opciones.body === "object") {
      configuracion.body = JSON.stringify(opciones.body);
    }

    // Timeout preventivo de 7 segundos con AbortController
    const controladorAbort = new AbortController();
    const timerTimeout = setTimeout(() => controladorAbort.abort(), 7000);

    let respuestaHttp;

    try {
      if (__DEV__) {
        console.log(`[FichApp API] Enviando ${metodo} a: ${url}`);
      }

      respuestaHttp = await fetch(url, {
        ...configuracion,
        signal: controladorAbort.signal,
      });
    } catch (err) {
      if (err.name === "AbortError") {
        const msg = __DEV__
          ? `Tiempo de espera agotado (7s) conectando a ${url}. Verifica que el backend esté activo y sea accesible.`
          : "El servidor tardó demasiado en responder. Por favor, intenta de nuevo.";
        if (__DEV__) console.error(`[FichApp API Error] ${msg}`);
        throw new ApiError(msg, "TIMEOUT_CONEXION", 0);
      }

      const msg = __DEV__
        ? `No se pudo conectar con el servidor en ${url}. Verifica tu red o la URL configurada. (${err.message})`
        : "No se pudo conectar con el servidor. Por favor, verifica tu conexión a internet o intenta más tarde.";
      if (__DEV__) console.error(`[FichApp API Error] ${msg}`);
      throw new ApiError(msg, "ERROR_RED", 0);
    } finally {
      clearTimeout(timerTimeout);
    }

    const textoRespuesta = await respuestaHttp.text();
    if (__DEV__) {
      console.log(`[FichApp API] HTTP ${respuestaHttp.status} desde ${url}`);
    }

    let json;
    try {
      json = textoRespuesta ? JSON.parse(textoRespuesta) : {};
    } catch {
      if (__DEV__) {
        console.error(
          `[FichApp API] Respuesta no JSON recibida:`,
          textoRespuesta,
        );
      }
      const msg = __DEV__
        ? `El servidor respondió con un formato no válido (HTTP ${respuestaHttp.status}).`
        : "Ocurrió un error inesperado al procesar la respuesta del servidor.";
      throw new ApiError(msg, "FORMATO_INVALIDO", respuestaHttp.status);
    }

    // Cumplimiento estricto del contrato FichApp: { exito: true/false, datos/error }
    if (!respuestaHttp.ok || json.exito === false) {
      const errorData = json.error || {};
      const mensajeError =
        errorData.mensaje || "Error procesando la solicitud.";
      const codigoError = errorData.codigo || "ERROR_OPERACION";

      console.warn(`[FichApp API Fallo] [${codigoError}]: ${mensajeError}`);

      throw new ApiError(
        mensajeError,
        codigoError,
        respuestaHttp.status,
        errorData.detalles || null,
      );
    }

    // Si fue GET exitoso, almacenar en caché
    if (esGet && cacheTtl > 0) {
      CACHE_GET.set(url, {
        datos: json.datos,
        timestamp: Date.now(),
        expiracionMs: cacheTtl,
        promesa: null,
      });
    }

    return json.datos;
  };

  // 3. Coordinación de Caché / Mutación
  if (esGet && cacheTtl > 0) {
    const promesa = ejecutarPeticionHttp();
    const previo = CACHE_GET.get(url);
    CACHE_GET.set(url, {
      datos: previo?.datos,
      timestamp: previo?.timestamp || 0,
      expiracionMs: cacheTtl,
      promesa,
    });

    try {
      const resultado = await promesa;
      return resultado;
    } catch (err) {
      const entradaActual = CACHE_GET.get(url);
      if (entradaActual) entradaActual.promesa = null;
      throw err;
    }
  } else {
    const datos = await ejecutarPeticionHttp();
    if (!esGet) {
      autoInvalidarPorMutacion(endpoint);
    }
    return datos;
  }
}

export const api = {
  get: (endpoint, headers, opciones = {}) =>
    peticion(endpoint, { method: "GET", headers, ...opciones }),
  post: (endpoint, body, headers, opciones = {}) =>
    peticion(endpoint, { method: "POST", body, headers, ...opciones }),
  put: (endpoint, body, headers, opciones = {}) =>
    peticion(endpoint, { method: "PUT", body, headers, ...opciones }),
  patch: (endpoint, body, headers, opciones = {}) =>
    peticion(endpoint, { method: "PATCH", body, headers, ...opciones }),
  delete: (endpoint, headers, opciones = {}) =>
    peticion(endpoint, { method: "DELETE", headers, ...opciones }),
  invalidarCache,
  limpiarCache: () => invalidarCache(""),
};

export { ApiError };

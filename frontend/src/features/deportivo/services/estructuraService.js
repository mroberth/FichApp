import { httpClient } from '../../../shared/api/httpClient';

function asegurarArreglo(valor) {
  return Array.isArray(valor) ? valor : [];
}

export function esTemporadaActiva(temporada) {
  const valor = temporada?.es_activa;
  return valor === true || valor === 't' || valor === 'true' || valor === 1;
}

export const estructuraService = {
  async listarTemporadas() {
    const datos = await httpClient.get('/api/v1/temporadas');
    return asegurarArreglo(datos);
  },

  async obtenerTemporadaActiva() {
    try {
      const datos = await httpClient.get('/api/v1/temporadas/activa');
      return datos && datos.id && datos.nombre ? datos : null;
    } catch (error) {
      if (error?.status === 404) {
        return null;
      }
      throw error;
    }
  },

  async crearTemporada(payload) {
    return httpClient.post('/api/v1/temporadas', payload);
  },

  async actualizarTemporada(id, payload) {
    return httpClient.put(`/api/v1/temporadas/${id}`, payload);
  },

  async activarTemporada(id) {
    return httpClient.patch(`/api/v1/temporadas/${id}/activar`);
  },

  async listarCategorias() {
    const datos = await httpClient.get('/api/v1/categorias');
    return asegurarArreglo(datos);
  },

  async crearCategoria(payload) {
    return httpClient.post('/api/v1/categorias', payload);
  },

  async actualizarCategoria(id, payload) {
    return httpClient.put(`/api/v1/categorias/${id}`, payload);
  },

  async cambiarEstadoCategoria(id, estado) {
    return httpClient.patch(`/api/v1/categorias/${id}/estado`, { estado });
  },

  async listarEquipos() {
    const datos = await httpClient.get('/api/v1/equipos');
    return asegurarArreglo(datos);
  },

  async crearEquipo(payload) {
    return httpClient.post('/api/v1/equipos', payload);
  },

  async actualizarEquipo(id, payload) {
    return httpClient.put(`/api/v1/equipos/${id}`, payload);
  },

  async cambiarEstadoEquipo(id, estado) {
    return httpClient.patch(`/api/v1/equipos/${id}/estado`, { estado });
  },

  async obtenerMisEquipos() {
    const respuesta = await httpClient.get('/api/v1/mis-equipos');
    const equipos = asegurarArreglo(respuesta?.equipos);
    const temporadaRaw = respuesta?.temporada;
    const temporada =
      temporadaRaw && temporadaRaw.id && temporadaRaw.nombre ? temporadaRaw : null;

    return {
      entrenador: respuesta?.entrenador || null,
      temporada,
      total: Number(respuesta?.total ?? equipos.length),
      equipos,
    };
  },
};

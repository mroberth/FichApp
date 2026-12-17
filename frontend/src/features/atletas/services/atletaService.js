import { httpClient } from '../../../shared/api/httpClient';

function asegurarArreglo(valor) {
  return Array.isArray(valor) ? valor : [];
}

export const atletaService = {
  async listar({ limite = 100, offset = 0 } = {}) {
    const query = new URLSearchParams({
      limite: String(limite),
      offset: String(offset),
    }).toString();

    const respuesta = await httpClient.get(`/api/v1/jugadores?${query}`);
    const jugadores = asegurarArreglo(respuesta?.jugadores);

    return {
      total: Number(respuesta?.total ?? jugadores.length),
      jugadores,
      limite: Number(respuesta?.limite ?? limite),
      offset: Number(respuesta?.offset ?? offset),
    };
  },

  async obtenerPorId(id) {
    return httpClient.get(`/api/v1/jugadores/${id}`);
  },

  async verificarDisponibilidad({ tipoCedula, cedula, excluirId } = {}) {
    const params = new URLSearchParams();
    if (tipoCedula) {
      params.append('tipo_cedula', tipoCedula);
    }
    if (cedula) {
      params.append('cedula', cedula);
    }
    if (excluirId) {
      params.append('excluir_id', excluirId);
    }

    const query = params.toString();
    if (!query) {
      return { disponible: true, cedula_disponible: true };
    }

    return httpClient.get(`/api/v1/jugadores/disponibilidad?${query}`);
  },

  async crear(payload) {
    return httpClient.post('/api/v1/jugadores', payload);
  },

  async actualizar(id, payload) {
    return httpClient.put(`/api/v1/jugadores/${id}`, payload);
  },

  async cambiarEstado(id, estado) {
    return httpClient.patch(`/api/v1/jugadores/${id}/estado`, { estado });
  },

  async obtenerFichaMedica(idJugador) {
    return httpClient.get(`/api/v1/jugadores/${idJugador}/ficha-medica`);
  },

  async guardarFichaMedica(idJugador, payload) {
    return httpClient.put(`/api/v1/jugadores/${idJugador}/ficha-medica`, payload);
  },
};

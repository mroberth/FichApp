import { httpClient } from '../../../shared/api/httpClient';

function asegurarArreglo(valor) {
  return Array.isArray(valor) ? valor : [];
}

export const representanteService = {
  async listar({ limite = 100, offset = 0 } = {}) {
    const query = new URLSearchParams({
      limite: String(limite),
      offset: String(offset),
    }).toString();

    const respuesta = await httpClient.get(`/api/v1/representantes?${query}`);
    const representantes = asegurarArreglo(respuesta?.representantes);

    return {
      total: Number(respuesta?.total ?? representantes.length),
      representantes,
      limite: Number(respuesta?.limite ?? limite),
      offset: Number(respuesta?.offset ?? offset),
    };
  },

  async obtenerPorId(id) {
    const datos = await httpClient.get(`/api/v1/representantes/${id}`);
    if (!datos) {
      return null;
    }
    return {
      ...datos,
      jugadores: asegurarArreglo(datos.jugadores),
    };
  },

  async verificarDisponibilidad({ tipoCedula, cedula, correo, telefono, excluirId } = {}) {
    const params = new URLSearchParams();
    if (tipoCedula && cedula) {
      params.append('tipo_cedula', tipoCedula);
      params.append('cedula', cedula);
    }
    if (correo) {
      params.append('correo', correo);
    }
    if (telefono) {
      params.append('telefono', telefono);
    }
    if (excluirId) {
      params.append('excluir_id', excluirId);
    }

    const query = params.toString();
    if (!query) {
      return {
        disponible: true,
        cedula_disponible: true,
        correo_disponible: true,
        telefono_disponible: true,
      };
    }

    return httpClient.get(`/api/v1/representantes/disponibilidad?${query}`);
  },

  async crear(payload) {
    return httpClient.post('/api/v1/representantes', payload);
  },

  async actualizar(id, payload) {
    return httpClient.put(`/api/v1/representantes/${id}`, payload);
  },

  async cambiarEstado(id, estado) {
    return httpClient.patch(`/api/v1/representantes/${id}/estado`, { estado });
  },

  async listarPorJugador(idJugador) {
    const respuesta = await httpClient.get(`/api/v1/jugadores/${idJugador}/representantes`);
    return asegurarArreglo(respuesta?.representantes);
  },

  async vincularAJugador(idJugador, payload) {
    return httpClient.post(`/api/v1/jugadores/${idJugador}/representantes`, payload);
  },

  async actualizarVinculo(idJugador, idRepresentante, payload) {
    return httpClient.put(
      `/api/v1/jugadores/${idJugador}/representantes/${idRepresentante}`,
      payload
    );
  },

  async desvincularDeJugador(idJugador, idRepresentante) {
    return httpClient.delete(
      `/api/v1/jugadores/${idJugador}/representantes/${idRepresentante}`
    );
  },
};

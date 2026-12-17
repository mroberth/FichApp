import { httpClient } from '../../../shared/api/httpClient';

function asegurarArreglo(valor) {
  return Array.isArray(valor) ? valor : [];
}

function construirQueryTemporada(idTemporada) {
  if (!idTemporada) {
    return '';
  }
  const params = new URLSearchParams({ id_temporada: idTemporada });
  return `?${params.toString()}`;
}

export const plantelService = {
  async listarJugadoresDeEquipo(idEquipo, idTemporada = null) {
    const query = construirQueryTemporada(idTemporada);
    const respuesta = await httpClient.get(`/api/v1/equipos/${idEquipo}/jugadores${query}`);
    return {
      equipo: respuesta?.equipo || null,
      temporada: respuesta?.temporada || null,
      total: Number(respuesta?.total ?? 0),
      jugadores: asegurarArreglo(respuesta?.jugadores),
    };
  },

  async asignarJugador(idEquipo, payload) {
    return httpClient.post(`/api/v1/equipos/${idEquipo}/jugadores`, payload);
  },

  async actualizarAsignacionJugador(idEquipo, idAsignacion, payload) {
    return httpClient.put(`/api/v1/equipos/${idEquipo}/jugadores/${idAsignacion}`, payload);
  },

  async retirarJugador(idEquipo, idAsignacion) {
    return httpClient.delete(`/api/v1/equipos/${idEquipo}/jugadores/${idAsignacion}`);
  },

  async listarCuerpoTecnicoDeEquipo(idEquipo, idTemporada = null) {
    const query = construirQueryTemporada(idTemporada);
    const respuesta = await httpClient.get(`/api/v1/equipos/${idEquipo}/cuerpo-tecnico${query}`);
    return {
      equipo: respuesta?.equipo || null,
      temporada: respuesta?.temporada || null,
      total: Number(respuesta?.total ?? 0),
      cuerpoTecnico: asegurarArreglo(respuesta?.cuerpo_tecnico),
    };
  },

  async asignarEntrenador(idEquipo, payload) {
    return httpClient.post(`/api/v1/equipos/${idEquipo}/cuerpo-tecnico`, payload);
  },

  async actualizarRolEntrenador(idEquipo, idAsignacion, payload) {
    return httpClient.put(`/api/v1/equipos/${idEquipo}/cuerpo-tecnico/${idAsignacion}`, payload);
  },

  async retirarEntrenador(idEquipo, idAsignacion) {
    return httpClient.delete(`/api/v1/equipos/${idEquipo}/cuerpo-tecnico/${idAsignacion}`);
  },
};

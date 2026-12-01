// src/services/plantelService.js
import { api } from './api';

function invalidarCachesRelacionados() {
  api.invalidarCache('/api/v1/equipos');
  api.invalidarCache('/api/v1/jugadores');
  api.invalidarCache('/api/v1/entrenadores');
  api.invalidarCache('/api/v1/mis-equipos');
}

export const plantelService = {
  async listarJugadoresEquipo(idEquipo, idTemporada = null, forzarRecarga = false) {
    const params = new URLSearchParams();
    if (idTemporada) {
      params.append('id_temporada', idTemporada);
    }
    const query = params.toString();
    const endpoint = `/api/v1/equipos/${idEquipo}/jugadores${query ? `?${query}` : ''}`;

    return await api.get(endpoint, {}, { forzarRecarga });
  },

  async listarEquiposJugador(idJugador, { idTemporada = null, todas = false } = {}, forzarRecarga = false) {
    const params = new URLSearchParams();
    if (idTemporada) {
      params.append('id_temporada', idTemporada);
    }
    if (todas) {
      params.append('todas', 'true');
    }
    const query = params.toString();
    const endpoint = `/api/v1/jugadores/${idJugador}/equipos${query ? `?${query}` : ''}`;

    return await api.get(endpoint, {}, { forzarRecarga });
  },

  async asignarJugador(idEquipo, datos) {
    const payload = {
      id_jugador: datos.idJugador,
      tipo_asignacion: datos.tipoAsignacion || 'base',
      dorsal: datos.dorsal && datos.dorsal.trim() !== '' ? datos.dorsal.trim().toUpperCase() : null,
      posicion: datos.posicion && datos.posicion.trim() !== '' ? datos.posicion.trim() : null,
    };

    if (datos.idTemporada) {
      payload.id_temporada = datos.idTemporada;
    }

    const res = await api.post(`/api/v1/equipos/${idEquipo}/jugadores`, payload);
    invalidarCachesRelacionados();
    return res;
  },

  async actualizarAsignacionJugador(idEquipo, idAsignacion, datos) {
    const payload = {};

    if (datos.tipoAsignacion !== undefined) {
      payload.tipo_asignacion = datos.tipoAsignacion;
    }
    if (datos.dorsal !== undefined) {
      payload.dorsal = datos.dorsal && datos.dorsal.trim() !== '' ? datos.dorsal.trim().toUpperCase() : null;
    }
    if (datos.posicion !== undefined) {
      payload.posicion = datos.posicion && datos.posicion.trim() !== '' ? datos.posicion.trim() : null;
    }

    const res = await api.patch(`/api/v1/equipos/${idEquipo}/jugadores/${idAsignacion}`, payload);
    invalidarCachesRelacionados();
    return res;
  },

  async retirarJugador(idEquipo, idAsignacion) {
    const res = await api.delete(`/api/v1/equipos/${idEquipo}/jugadores/${idAsignacion}`);
    invalidarCachesRelacionados();
    return res;
  },

  async listarCuerpoTecnicoEquipo(idEquipo, idTemporada = null, forzarRecarga = false) {
    const params = new URLSearchParams();
    if (idTemporada) {
      params.append('id_temporada', idTemporada);
    }
    const query = params.toString();
    const endpoint = `/api/v1/equipos/${idEquipo}/cuerpo-tecnico${query ? `?${query}` : ''}`;

    return await api.get(endpoint, {}, { forzarRecarga });
  },

  async asignarEntrenador(idEquipo, datos) {
    const payload = {
      id_usuario: datos.idUsuario,
      rol_cuerpo_tecnico: datos.rolCuerpoTecnico || 'principal',
    };

    if (datos.idTemporada) {
      payload.id_temporada = datos.idTemporada;
    }

    const res = await api.post(`/api/v1/equipos/${idEquipo}/cuerpo-tecnico`, payload);
    invalidarCachesRelacionados();
    return res;
  },

  async actualizarRolEntrenador(idEquipo, idAsignacion, rolCuerpoTecnico) {
    const res = await api.patch(`/api/v1/equipos/${idEquipo}/cuerpo-tecnico/${idAsignacion}`, {
      rol_cuerpo_tecnico: rolCuerpoTecnico,
    });
    invalidarCachesRelacionados();
    return res;
  },

  async retirarEntrenador(idEquipo, idAsignacion) {
    const res = await api.delete(`/api/v1/equipos/${idEquipo}/cuerpo-tecnico/${idAsignacion}`);
    invalidarCachesRelacionados();
    return res;
  },

  async listarMisEquipos(idTemporada = null, forzarRecarga = false) {
    const params = new URLSearchParams();
    if (idTemporada) {
      params.append('id_temporada', idTemporada);
    }
    const query = params.toString();
    const endpoint = `/api/v1/mis-equipos${query ? `?${query}` : ''}`;

    return await api.get(endpoint, {}, { forzarRecarga });
  },

  async listarEquiposEntrenador(idEntrenador, idTemporada = null, forzarRecarga = false) {
    const params = new URLSearchParams();
    if (idTemporada) {
      params.append('id_temporada', idTemporada);
    }
    const query = params.toString();
    const endpoint = `/api/v1/entrenadores/${idEntrenador}/equipos${query ? `?${query}` : ''}`;

    return await api.get(endpoint, {}, { forzarRecarga });
  },
};

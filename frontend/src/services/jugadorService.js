// src/services/jugadorService.js
import { api } from './api';

export const jugadorService = {
  async listar(filtros = {}, forzarRecarga = false) {
    const params = new URLSearchParams();

    if (filtros.genero && filtros.genero !== 'todos') {
      params.append('genero', filtros.genero);
    }

    if (filtros.estado && filtros.estado !== 'todos') {
      params.append('estado', filtros.estado);
    }

    if (filtros.q && filtros.q.trim() !== '') {
      params.append('q', filtros.q.trim());
    }

    if (filtros.limite) {
      params.append('limite', String(filtros.limite));
    }

    if (filtros.offset !== undefined) {
      params.append('offset', String(filtros.offset));
    }

    const query = params.toString();
    const endpoint = `/api/v1/jugadores${query ? `?${query}` : ''}`;

    return await api.get(endpoint, {}, { forzarRecarga });
  },

  async obtenerPorId(id) {
    return await api.get(`/api/v1/jugadores/${id}`);
  },

  async verificarDisponibilidad({ tipo_cedula, cedula, excluir_id }) {
    const params = new URLSearchParams();
    if (tipo_cedula) params.append('tipo_cedula', tipo_cedula);
    if (cedula) params.append('cedula', cedula);
    if (excluir_id) params.append('excluir_id', excluir_id);

    return await api.get(`/api/v1/jugadores/disponibilidad?${params.toString()}`);
  },

  async crear(datosJugador, datosFicha = null) {
    const payload = {
      nombre: datosJugador.nombre.trim(),
      apellido: datosJugador.apellido.trim(),
      fecha_nacimiento: datosJugador.fecha_nacimiento,
      tipo_cedula: datosJugador.tipo_cedula || null,
      cedula: datosJugador.cedula && datosJugador.cedula.trim() !== '' ? datosJugador.cedula.trim() : null,
      genero: datosJugador.genero,
      estado: datosJugador.estado || 'activo',
    };

    if (datosFicha && Object.keys(datosFicha).length > 0) {
      payload.ficha_medica = {
        grupo_sanguineo: datosFicha.grupo_sanguineo || null,
        alergias: datosFicha.alergias && datosFicha.alergias.trim() !== '' ? datosFicha.alergias.trim() : null,
        condicion_medica: datosFicha.condicion_medica && datosFicha.condicion_medica.trim() !== '' ? datosFicha.condicion_medica.trim() : null,
        contacto_emergencia: datosFicha.contacto_emergencia && datosFicha.contacto_emergencia.trim() !== '' ? datosFicha.contacto_emergencia.trim() : null,
        numero_emergencia: datosFicha.numero_emergencia && datosFicha.numero_emergencia.trim() !== '' ? datosFicha.numero_emergencia.trim() : null,
        fecha_certificado_medico: datosFicha.fecha_certificado_medico || null,
      };
    }

    return await api.post('/api/v1/jugadores', payload);
  },

  async actualizar(id, datosJugador) {
    return await api.put(`/api/v1/jugadores/${id}`, {
      nombre: datosJugador.nombre.trim(),
      apellido: datosJugador.apellido.trim(),
      fecha_nacimiento: datosJugador.fecha_nacimiento,
      tipo_cedula: datosJugador.tipo_cedula || null,
      cedula: datosJugador.cedula && datosJugador.cedula.trim() !== '' ? datosJugador.cedula.trim() : null,
      genero: datosJugador.genero,
    });
  },

  async cambiarEstado(id, nuevoEstado) {
    return await api.patch(`/api/v1/jugadores/${id}/estado`, {
      estado: nuevoEstado,
    });
  },

  async eliminar(id) {
    return await api.delete(`/api/v1/jugadores/${id}`);
  },

  async obtenerFichaMedica(idJugador) {
    return await api.get(`/api/v1/jugadores/${idJugador}/ficha-medica`);
  },

  async guardarFichaMedica(idJugador, datosFicha) {
    return await api.put(`/api/v1/jugadores/${idJugador}/ficha-medica`, {
      grupo_sanguineo: datosFicha.grupo_sanguineo || null,
      alergias: datosFicha.alergias && datosFicha.alergias.trim() !== '' ? datosFicha.alergias.trim() : null,
      condicion_medica: datosFicha.condicion_medica && datosFicha.condicion_medica.trim() !== '' ? datosFicha.condicion_medica.trim() : null,
      contacto_emergencia: datosFicha.contacto_emergencia && datosFicha.contacto_emergencia.trim() !== '' ? datosFicha.contacto_emergencia.trim() : null,
      numero_emergencia: datosFicha.numero_emergencia && datosFicha.numero_emergencia.trim() !== '' ? datosFicha.numero_emergencia.trim() : null,
      fecha_certificado_medico: datosFicha.fecha_certificado_medico || null,
    });
  },
};

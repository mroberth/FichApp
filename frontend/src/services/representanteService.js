// src/services/representanteService.js
import { api } from './api';

export const representanteService = {
  async listar(filtros = {}, forzarRecarga = false) {
    const params = new URLSearchParams();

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
    const endpoint = `/api/v1/representantes${query ? `?${query}` : ''}`;

    return await api.get(endpoint, {}, { forzarRecarga });
  },

  async obtenerPorId(id, forzarRecarga = false) {
    return await api.get(`/api/v1/representantes/${id}`, {}, { forzarRecarga });
  },

  async verificarDisponibilidad({ tipo_cedula, cedula, correo, telefono, excluir_id }) {
    const params = new URLSearchParams();
    if (tipo_cedula) params.append('tipo_cedula', tipo_cedula);
    if (cedula) params.append('cedula', cedula);
    if (correo) params.append('correo', correo);
    if (telefono) params.append('telefono', telefono);
    if (excluir_id) params.append('excluir_id', excluir_id);

    return await api.get(`/api/v1/representantes/disponibilidad?${params.toString()}`);
  },

  async buscarPorDocumento({ tipo_cedula, cedula }) {
    const params = new URLSearchParams();
    if (tipo_cedula) params.append('tipo_cedula', tipo_cedula);
    if (cedula) params.append('cedula', cedula);

    return await api.get(`/api/v1/representantes/buscar-documento?${params.toString()}`);
  },

  async crear(datos) {
    const payload = {
      nombre: datos.nombre.trim(),
      apellido: datos.apellido.trim(),
      tipo_cedula: datos.tipo_cedula,
      cedula: datos.cedula.trim(),
      telefono: datos.telefono.trim(),
      correo: datos.correo && datos.correo.trim() !== '' ? datos.correo.trim().toLowerCase() : null,
      direccion: datos.direccion && datos.direccion.trim() !== '' ? datos.direccion.trim() : null,
      estado: datos.estado || 'activo',
    };

    return await api.post('/api/v1/representantes', payload);
  },

  async actualizar(id, datos) {
    const payload = {
      nombre: datos.nombre.trim(),
      apellido: datos.apellido.trim(),
      tipo_cedula: datos.tipo_cedula,
      cedula: datos.cedula.trim(),
      telefono: datos.telefono.trim(),
      correo: datos.correo && datos.correo.trim() !== '' ? datos.correo.trim().toLowerCase() : null,
      direccion: datos.direccion && datos.direccion.trim() !== '' ? datos.direccion.trim() : null,
    };

    return await api.put(`/api/v1/representantes/${id}`, payload);
  },

  async cambiarEstado(id, nuevoEstado) {
    return await api.patch(`/api/v1/representantes/${id}/estado`, {
      estado: nuevoEstado,
    });
  },

  async listarPorJugador(idJugador, forzarRecarga = false) {
    return await api.get(`/api/v1/jugadores/${idJugador}/representantes`, {}, { forzarRecarga });
  },

  async vincularAJugador(idJugador, { id_representante, parentesco, es_contacto_principal }) {
    return await api.post(`/api/v1/jugadores/${idJugador}/representantes`, {
      id_representante,
      parentesco,
      es_contacto_principal: Boolean(es_contacto_principal),
    });
  },

  async actualizarVinculo(idJugador, idRepresentante, { parentesco, es_contacto_principal }) {
    return await api.put(`/api/v1/jugadores/${idJugador}/representantes/${idRepresentante}`, {
      parentesco,
      es_contacto_principal: Boolean(es_contacto_principal),
    });
  },

  async desvincularDeJugador(idJugador, idRepresentante) {
    return await api.delete(`/api/v1/jugadores/${idJugador}/representantes/${idRepresentante}`);
  },
};

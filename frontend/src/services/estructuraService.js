// src/services/estructuraService.js
import { api } from './api';

export const temporadaService = {
  async listar(soloActiva = null, forzarRecarga = false) {
    const params = new URLSearchParams();
    if (soloActiva !== null) {
      params.append('activa', soloActiva ? 'true' : 'false');
    }
    const query = params.toString();
    const endpoint = `/api/v1/temporadas${query ? `?${query}` : ''}`;
    return await api.get(endpoint, {}, { forzarRecarga });
  },

  async obtenerActiva(forzarRecarga = false) {
    return await api.get('/api/v1/temporadas/activa', {}, { forzarRecarga });
  },

  async obtenerPorId(id) {
    return await api.get(`/api/v1/temporadas/${id}`);
  },

  async crear(datos) {
    return await api.post('/api/v1/temporadas', {
      nombre: datos.nombre.trim(),
      anio: parseInt(datos.anio, 10),
      periodo: datos.periodo,
      es_activa: Boolean(datos.esActiva),
      fecha_inicio: datos.fechaInicio,
      fecha_fin: datos.fechaFin && datos.fechaFin.trim() !== '' ? datos.fechaFin.trim() : null,
    });
  },

  async actualizar(id, datos) {
    return await api.put(`/api/v1/temporadas/${id}`, {
      nombre: datos.nombre.trim(),
      anio: parseInt(datos.anio, 10),
      periodo: datos.periodo,
      fecha_inicio: datos.fechaInicio,
      fecha_fin: datos.fechaFin && datos.fechaFin.trim() !== '' ? datos.fechaFin.trim() : null,
    });
  },

  async activar(id) {
    return await api.patch(`/api/v1/temporadas/${id}/activar`);
  },
};

export const categoriaService = {
  async listar(filtros = {}, forzarRecarga = false) {
    const params = new URLSearchParams();
    if (filtros.modalidad && filtros.modalidad !== 'todas') {
      params.append('modalidad', filtros.modalidad);
    }
    if (filtros.estado && filtros.estado !== 'todos') {
      params.append('estado', filtros.estado);
    }
    const query = params.toString();
    const endpoint = `/api/v1/categorias${query ? `?${query}` : ''}`;
    return await api.get(endpoint, {}, { forzarRecarga });
  },

  async obtenerPorId(id) {
    return await api.get(`/api/v1/categorias/${id}`);
  },

  async crear(datos) {
    return await api.post('/api/v1/categorias', {
      nombre: datos.nombre.trim(),
      modalidad: datos.modalidad,
      anio_base: datos.anioBase && datos.anioBase !== '' ? parseInt(datos.anioBase, 10) : null,
      estado: datos.estado || 'activo',
    });
  },

  async actualizar(id, datos) {
    return await api.put(`/api/v1/categorias/${id}`, {
      nombre: datos.nombre.trim(),
      modalidad: datos.modalidad,
      anio_base: datos.anioBase && datos.anioBase !== '' ? parseInt(datos.anioBase, 10) : null,
    });
  },

  async cambiarEstado(id, estado) {
    return await api.patch(`/api/v1/categorias/${id}/estado`, {
      estado,
    });
  },
};

export const equipoService = {
  async listar(filtros = {}, forzarRecarga = false) {
    const params = new URLSearchParams();
    if (filtros.idCategoria && filtros.idCategoria !== 'todas') {
      params.append('id_categoria', filtros.idCategoria);
    }
    if (filtros.genero && filtros.genero !== 'todos') {
      params.append('genero', filtros.genero);
    }
    if (filtros.estado && filtros.estado !== 'todos') {
      params.append('estado', filtros.estado);
    }
    const query = params.toString();
    const endpoint = `/api/v1/equipos${query ? `?${query}` : ''}`;
    return await api.get(endpoint, {}, { forzarRecarga });
  },

  async obtenerPorId(id) {
    return await api.get(`/api/v1/equipos/${id}`);
  },

  async crear(datos) {
    return await api.post('/api/v1/equipos', {
      id_categoria: datos.idCategoria,
      nombre: datos.nombre.trim(),
      genero: datos.genero || 'masculino',
      estado: datos.estado || 'activo',
    });
  },

  async actualizar(id, datos) {
    return await api.put(`/api/v1/equipos/${id}`, {
      id_categoria: datos.idCategoria,
      nombre: datos.nombre.trim(),
      genero: datos.genero || 'masculino',
    });
  },

  async cambiarEstado(id, estado) {
    return await api.patch(`/api/v1/equipos/${id}/estado`, {
      estado,
    });
  },
};

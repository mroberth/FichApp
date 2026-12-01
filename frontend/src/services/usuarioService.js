// src/services/usuarioService.js
import { api } from './api';

export const usuarioService = {
  async listar(filtros = {}, forzarRecarga = false) {
    const params = new URLSearchParams();
    if (filtros.rol && filtros.rol !== 'todos') {
      params.append('rol', filtros.rol);
    }
    if (filtros.estado && filtros.estado !== 'todos') {
      params.append('estado', filtros.estado);
    }

    const query = params.toString();
    const endpoint = `/api/v1/usuarios${query ? `?${query}` : ''}`;
    return await api.get(endpoint, {}, { forzarRecarga });
  },

  async obtenerPorId(id) {
    return await api.get(`/api/v1/usuarios/${id}`);
  },

  async verificarDisponibilidad({ nombreUsuario, tipoCedula, cedula, correo, telefono, excluirId } = {}) {
    const params = new URLSearchParams();
    if (nombreUsuario && nombreUsuario.trim()) {
      params.append('nombre_usuario', nombreUsuario.trim().toLowerCase());
    }
    if (cedula && cedula.trim()) {
      params.append('cedula', cedula.trim());
      params.append('tipo_cedula', tipoCedula || 'V');
    }
    if (correo && correo.trim()) {
      params.append('correo', correo.trim().toLowerCase());
    }
    if (telefono && telefono.trim()) {
      params.append('telefono', telefono.trim());
    }
    if (excluirId) {
      params.append('excluir_id', excluirId);
    }

    const query = params.toString();
    return await api.get(`/api/v1/usuarios/disponibilidad${query ? `?${query}` : ''}`);
  },

  async crear(datos) {
    return await api.post('/api/v1/usuarios', {
      nombre: datos.nombre.trim(),
      apellido: datos.apellido.trim(),
      tipo_cedula: datos.tipoCedula || 'V',
      cedula: datos.cedula.trim(),
      nombre_usuario: datos.nombreUsuario.trim().toLowerCase(),
      clave: datos.clave,
      rol: datos.rol,
      correo: datos.correo ? datos.correo.trim().toLowerCase() : null,
      telefono: datos.telefono ? datos.telefono.trim() : null,
    });
  },

  async actualizar(id, datos) {
    return await api.put(`/api/v1/usuarios/${id}`, {
      nombre: datos.nombre.trim(),
      apellido: datos.apellido.trim(),
      rol: datos.rol,
      correo: datos.correo ? datos.correo.trim().toLowerCase() : null,
      telefono: datos.telefono ? datos.telefono.trim() : null,
    });
  },

  async cambiarEstado(id, estado) {
    return await api.patch(`/api/v1/usuarios/${id}/estado`, {
      estado,
    });
  },
};

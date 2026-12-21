import { httpClient } from '../../../shared/api/httpClient';

function construirQuery(parametros) {
  const pares = Object.entries(parametros || {})
    .filter(([, valor]) => valor !== undefined && valor !== null && String(valor).trim() !== '')
    .map(([clave, valor]) => `${encodeURIComponent(clave)}=${encodeURIComponent(String(valor).trim())}`);

  return pares.length > 0 ? `?${pares.join('&')}` : '';
}

export const usuarioService = {
  async listar({ rol, estado } = {}) {
    const query = construirQuery({ rol, estado });
    const respuesta = await httpClient.get(`/api/v1/usuarios${query}`);
    return Array.isArray(respuesta) ? respuesta : [];
  },

  async verificarDisponibilidad({
    nombreUsuario,
    tipoCedula,
    cedula,
    correo,
    telefono,
    excluirId,
  } = {}) {
    const query = construirQuery({
      nombre_usuario: nombreUsuario,
      tipo_cedula: tipoCedula,
      cedula,
      correo,
      telefono,
      excluir_id: excluirId,
    });

    if (!query) {
      return {};
    }

    return httpClient.get(`/api/v1/usuarios/disponibilidad${query}`);
  },

  async crear(payload) {
    return httpClient.post('/api/v1/usuarios', payload);
  },

  async actualizar(id, payload) {
    return httpClient.put(`/api/v1/usuarios/${encodeURIComponent(id)}`, payload);
  },

  async cambiarEstado(id, estado) {
    return httpClient.patch(`/api/v1/usuarios/${encodeURIComponent(id)}/estado`, { estado });
  },

  async restablecerClave(id, payload) {
    return httpClient.put(`/api/v1/usuarios/${encodeURIComponent(id)}/clave`, payload);
  },
};

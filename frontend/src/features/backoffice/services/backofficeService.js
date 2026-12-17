import { httpClient } from '../../../shared/api/httpClient';

function construirQuery(params = {}) {
  const pares = Object.entries(params)
    .filter(([, valor]) => valor !== undefined && valor !== null && valor !== '')
    .map(([clave, valor]) => `${encodeURIComponent(clave)}=${encodeURIComponent(String(valor))}`);
  return pares.length > 0 ? `?${pares.join('&')}` : '';
}

export const backofficeService = {
  async obtenerResumen() {
    return httpClient.get('/api/v1/backoffice/resumen');
  },

  async listarAcademias({ estado, q } = {}) {
    return httpClient.get(`/api/v1/backoffice/academias${construirQuery({ estado, q })}`);
  },

  async obtenerAcademia(id) {
    return httpClient.get(`/api/v1/backoffice/academias/${id}`);
  },

  async verificarDisponibilidadAcademia({ nombre, documentoFiscal, nombreUsuario, excluirId } = {}) {
    return httpClient.get(
      `/api/v1/backoffice/academias/disponibilidad${construirQuery({
        nombre,
        documento_fiscal: documentoFiscal,
        nombre_usuario: nombreUsuario,
        excluir_id: excluirId,
      })}`
    );
  },

  async crearAcademia(payload) {
    return httpClient.post('/api/v1/backoffice/academias', payload);
  },

  async actualizarAcademia(id, payload) {
    return httpClient.put(`/api/v1/backoffice/academias/${id}`, payload);
  },

  async cambiarEstadoAcademia(id, payload) {
    return httpClient.patch(`/api/v1/backoffice/academias/${id}/estado`, payload);
  },

  async listarAdministradores(idAcademia, { estado } = {}) {
    return httpClient.get(
      `/api/v1/backoffice/academias/${idAcademia}/administradores${construirQuery({ estado })}`
    );
  },

  async verificarDisponibilidadAdmin(
    idAcademia,
    { nombreUsuario, tipoCedula, cedula, correo, telefono, excluirId } = {}
  ) {
    return httpClient.get(
      `/api/v1/backoffice/academias/${idAcademia}/administradores/disponibilidad${construirQuery({
        nombre_usuario: nombreUsuario,
        tipo_cedula: tipoCedula,
        cedula,
        correo,
        telefono,
        excluir_id: excluirId,
      })}`
    );
  },

  async crearAdministrador(idAcademia, payload) {
    return httpClient.post(`/api/v1/backoffice/academias/${idAcademia}/administradores`, payload);
  },

  async actualizarAdministrador(idAcademia, idUsuario, payload) {
    return httpClient.put(
      `/api/v1/backoffice/academias/${idAcademia}/administradores/${idUsuario}`,
      payload
    );
  },

  async cambiarEstadoAdministrador(idAcademia, idUsuario, estado) {
    return httpClient.patch(
      `/api/v1/backoffice/academias/${idAcademia}/administradores/${idUsuario}/estado`,
      { estado }
    );
  },

  async restablecerClaveAdministrador(idAcademia, idUsuario, payload) {
    return httpClient.put(
      `/api/v1/backoffice/academias/${idAcademia}/administradores/${idUsuario}/clave`,
      payload
    );
  },

  async listarAuditoriaGlobal({
    idAcademia,
    accion,
    tipoEntidad,
    idUsuario,
    fechaDesde,
    fechaHasta,
    q,
    limite = 80,
    offset = 0,
  } = {}) {
    return httpClient.get(
      `/api/v1/backoffice/auditoria${construirQuery({
        id_academia: idAcademia,
        accion,
        tipo_entidad: tipoEntidad,
        id_usuario: idUsuario,
        fecha_desde: fechaDesde,
        fecha_hasta: fechaHasta,
        q,
        limite,
        offset,
      })}`
    );
  },

  async obtenerFiltrosAuditoriaGlobal({ idAcademia } = {}) {
    return httpClient.get(
      `/api/v1/backoffice/auditoria/filtros${construirQuery({ id_academia: idAcademia })}`
    );
  },
};

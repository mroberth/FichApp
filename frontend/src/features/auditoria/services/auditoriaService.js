import { httpClient } from '../../../shared/api/httpClient';

function construirQuery(params = {}) {
  const pares = Object.entries(params)
    .filter(([, valor]) => valor !== undefined && valor !== null && valor !== '')
    .map(([clave, valor]) => `${encodeURIComponent(clave)}=${encodeURIComponent(String(valor))}`);
  return pares.length > 0 ? `?${pares.join('&')}` : '';
}

export const auditoriaService = {
  async listar({ accion, tipoEntidad, idUsuario, fechaDesde, fechaHasta, q, limite = 60, offset = 0 } = {}) {
    return httpClient.get(
      `/api/v1/auditoria${construirQuery({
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

  async obtenerFiltros() {
    return httpClient.get('/api/v1/auditoria/filtros');
  },

  async obtenerDetalle(id) {
    return httpClient.get(`/api/v1/auditoria/${id}`);
  },
};

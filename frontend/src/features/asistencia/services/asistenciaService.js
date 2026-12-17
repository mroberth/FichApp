import { httpClient } from '../../../shared/api/httpClient';

function construirQuery(params = {}) {
  const pares = Object.entries(params).filter(
    ([, valor]) => valor !== undefined && valor !== null && String(valor).trim() !== ''
  );
  if (pares.length === 0) {
    return '';
  }
  const query = pares
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v).trim())}`)
    .join('&');
  return `?${query}`;
}

export const asistenciaService = {
  async listarSesiones({ idEquipo, idTemporada, fechaDesde, fechaHasta } = {}) {
    const query = construirQuery({
      id_equipo: idEquipo,
      id_temporada: idTemporada,
      fecha_desde: fechaDesde,
      fecha_hasta: fechaHasta,
    });
    const datos = await httpClient.get(`/api/v1/asistencias/sesiones${query}`);
    return {
      temporada: datos?.temporada || null,
      resumen: datos?.resumen || {
        total_sesiones: 0,
        total_registros: 0,
        total_asistio: 0,
        total_no_asistio: 0,
        total_justificado: 0,
        porcentaje_asistencia: 0,
      },
      total: Number(datos?.total || 0),
      sesiones: Array.isArray(datos?.sesiones) ? datos.sesiones : [],
    };
  },

  async obtenerDetalleSesion(idSesion) {
    const datos = await httpClient.get(`/api/v1/asistencias/sesiones/${idSesion}`);
    return {
      sesion: datos?.sesion || null,
      resumen: datos?.resumen || null,
      registros: Array.isArray(datos?.registros) ? datos.registros : [],
    };
  },

  async crearSesion(payload) {
    return httpClient.post('/api/v1/asistencias/sesiones', payload);
  },

  async guardarRegistros(idSesion, registros) {
    return httpClient.put(`/api/v1/asistencias/sesiones/${idSesion}/registros`, { registros });
  },

  async sincronizarLote(sesiones) {
    return httpClient.post('/api/v1/asistencias/sincronizar', { sesiones });
  },
};

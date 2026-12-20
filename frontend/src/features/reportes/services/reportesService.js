import { httpClient } from '../../../shared/api/httpClient';

function construirQuery(params = {}) {
  const pares = Object.entries(params)
    .filter(([, valor]) => valor !== undefined && valor !== null && valor !== '')
    .map(([clave, valor]) => `${encodeURIComponent(clave)}=${encodeURIComponent(String(valor))}`);
  return pares.length > 0 ? `?${pares.join('&')}` : '';
}

export const reportesService = {
  async obtenerReporteFinanzas({ fechaDesde, fechaHasta, meses = 6 } = {}) {
    return httpClient.get(
      `/api/v1/reportes/finanzas${construirQuery({
        fecha_desde: fechaDesde,
        fecha_hasta: fechaHasta,
        meses,
      })}`
    );
  },

  async obtenerReporteAsistencia({
    fechaDesde,
    fechaHasta,
    idTemporada,
    idCategoria,
    idEquipo,
    idEntrenador,
    estado,
    agrupacion = 'semanal',
  } = {}) {
    return httpClient.get(
      `/api/v1/reportes/asistencia${construirQuery({
        fecha_desde: fechaDesde,
        fecha_hasta: fechaHasta,
        id_temporada: idTemporada,
        id_categoria: idCategoria,
        id_equipo: idEquipo,
        id_entrenador: idEntrenador,
        estado,
        agrupacion,
      })}`
    );
  },

  async obtenerReporteDeportivo({
    idTemporada,
    idCategoria,
    modalidad,
    idEquipo,
    estadoAtleta,
    estadoMedico,
  } = {}) {
    return httpClient.get(
      `/api/v1/reportes/deportivo${construirQuery({
        id_temporada: idTemporada,
        id_categoria: idCategoria,
        modalidad,
        id_equipo: idEquipo,
        estado_atleta: estadoAtleta,
        estado_medico: estadoMedico,
      })}`
    );
  },
};

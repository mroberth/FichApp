import { httpClient } from '../../../shared/api/httpClient';

function construirQuery(params = {}) {
  const pares = Object.entries(params)
    .filter(([, valor]) => valor !== undefined && valor !== null && valor !== '')
    .map(([clave, valor]) => `${encodeURIComponent(clave)}=${encodeURIComponent(String(valor))}`);
  return pares.length > 0 ? `?${pares.join('&')}` : '';
}

export const finanzasService = {
  // Resumen Ejecutivo / KPIs
  async obtenerResumen({ fechaDesde, fechaHasta } = {}) {
    return httpClient.get(
      `/api/v1/finanzas/resumen${construirQuery({ fecha_desde: fechaDesde, fecha_hasta: fechaHasta })}`
    );
  },

  // RF-FIN-01: Tasas de Cambio BCV
  async listarTasas({ limite = 30, offset = 0 } = {}) {
    return httpClient.get(`/api/v1/finanzas/tasas${construirQuery({ limite, offset })}`);
  },

  async obtenerTasaVigente() {
    return httpClient.get('/api/v1/finanzas/tasas/vigente').catch((err) => {
      if (err?.status === 404) {
        return null;
      }
      throw err;
    });
  },

  async registrarTasaManual(payload) {
    return httpClient.post('/api/v1/finanzas/tasas', payload);
  },

  async sincronizarTasaBcv() {
    return httpClient.post('/api/v1/finanzas/tasas/sincronizar-bcv', {});
  },

  // RF-FIN-02: Políticas de Cobranza
  async listarPoliticas({ soloVigentes = false, limite = 50, offset = 0 } = {}) {
    return httpClient.get(
      `/api/v1/finanzas/politicas${construirQuery({
        solo_vigentes: soloVigentes ? 'true' : undefined,
        limite,
        offset,
      })}`
    );
  },

  async crearPolitica(payload) {
    return httpClient.post('/api/v1/finanzas/politicas', payload);
  },

  async actualizarPolitica(id, payload) {
    return httpClient.put(`/api/v1/finanzas/politicas/${id}`, payload);
  },

  // RF-FIN-03: Becas y Excepciones
  async listarExcepciones({ idJugador, tipoExcepcion, soloVigentes = false, limite = 100 } = {}) {
    return httpClient.get(
      `/api/v1/finanzas/excepciones${construirQuery({
        id_jugador: idJugador,
        tipo_excepcion: tipoExcepcion,
        solo_vigentes: soloVigentes ? 'true' : undefined,
        limite,
      })}`
    );
  },

  async crearExcepcion(payload) {
    return httpClient.post('/api/v1/finanzas/excepciones', payload);
  },

  async finalizarExcepcion(id, vigenteHasta) {
    return httpClient.patch(`/api/v1/finanzas/excepciones/${id}/finalizar`, {
      vigente_hasta: vigenteHasta || undefined,
    });
  },

  // RF-FIN-04: Obligaciones y Ajustes
  async listarObligaciones({
    idJugador,
    idRepresentante,
    estado,
    concepto,
    periodoInicio,
    q,
    limite = 100,
    offset = 0,
  } = {}) {
    return httpClient.get(
      `/api/v1/finanzas/obligaciones${construirQuery({
        id_jugador: idJugador,
        id_representante: idRepresentante,
        estado,
        concepto,
        periodo_inicio: periodoInicio,
        q,
        limite,
        offset,
      })}`
    );
  },

  async obtenerObligacionDetalle(id) {
    return httpClient.get(`/api/v1/finanzas/obligaciones/${id}`);
  },

  async crearObligacion(payload) {
    return httpClient.post('/api/v1/finanzas/obligaciones', payload);
  },

  async generarMensualidadesLote(payload) {
    return httpClient.post('/api/v1/finanzas/obligaciones/generar-mensualidades', payload);
  },

  async aplicarAjusteObligacion(idObligacion, payload) {
    return httpClient.post(`/api/v1/finanzas/obligaciones/${idObligacion}/ajustes`, payload);
  },

  // RF-FIN-05 a RF-FIN-09: Pagos, Reversiones y Saldo a Favor
  async listarPagos({
    idRepresentante,
    estado,
    metodoPago,
    moneda,
    fechaDesde,
    fechaHasta,
    limite = 100,
    offset = 0,
  } = {}) {
    return httpClient.get(
      `/api/v1/finanzas/pagos${construirQuery({
        id_representante: idRepresentante,
        estado,
        metodo_pago: metodoPago,
        moneda,
        fecha_desde: fechaDesde,
        fecha_hasta: fechaHasta,
        limite,
        offset,
      })}`
    );
  },

  async obtenerPagoDetalle(id) {
    return httpClient.get(`/api/v1/finanzas/pagos/${id}`);
  },

  async registrarPago(payload) {
    return httpClient.post('/api/v1/finanzas/pagos', payload);
  },

  async revertirPago(idPago, motivoReversion) {
    return httpClient.post(`/api/v1/finanzas/pagos/${idPago}/revertir`, {
      motivo_reversion: motivoReversion,
    });
  },

  async obtenerEstadoCuentaRepresentante(idRepresentante) {
    return httpClient.get(`/api/v1/finanzas/representantes/${idRepresentante}/estado-cuenta`);
  },

  async listarSaldosFavor({ soloPositivos = true } = {}) {
    return httpClient.get(
      `/api/v1/finanzas/saldo-favor${construirQuery({
        solo_positivos: soloPositivos ? 'true' : 'false',
      })}`
    );
  },

  async obtenerSaldoFavorRepresentante(idRepresentante) {
    return httpClient.get(`/api/v1/finanzas/saldo-favor/${idRepresentante}`);
  },

  async aplicarSaldoFavor(payload) {
    return httpClient.post('/api/v1/finanzas/saldo-favor/aplicar', payload);
  },

  async revertirConsumoSaldoFavor(idMovimiento, motivo) {
    return httpClient.post(`/api/v1/finanzas/saldo-favor/movimientos/${idMovimiento}/revertir`, {
      motivo,
    });
  },

  // RF-FIN-10: Egresos Operativos
  async listarGastos({ categoria, estado, moneda, fechaDesde, fechaHasta, limite = 100 } = {}) {
    return httpClient.get(
      `/api/v1/finanzas/gastos${construirQuery({
        categoria,
        estado,
        moneda,
        fecha_desde: fechaDesde,
        fecha_hasta: fechaHasta,
        limite,
      })}`
    );
  },

  async registrarGasto(payload) {
    return httpClient.post('/api/v1/finanzas/gastos', payload);
  },

  async anularGasto(idGasto, motivoAnulacion) {
    return httpClient.post(`/api/v1/finanzas/gastos/${idGasto}/anular`, {
      motivo_anulacion: motivoAnulacion,
    });
  },
};

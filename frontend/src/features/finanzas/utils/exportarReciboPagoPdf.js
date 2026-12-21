import { LIGHT_COLORS } from '../../../shared/theme/tokens';
import { formatearFechaHoraVE, formatearFechaVE } from '../../../shared/utils/dateFormatter';
import { emitirPdfHtml, escaparHtmlPdf } from '../../reportes/utils/emitirPdfHtml';
import {
  ETIQUETAS_CONCEPTO,
  ETIQUETAS_METODO_PAGO,
  formatearTasa,
  formatearUsd,
  formatearVes,
} from '../validators/finanzasValidator';

function codigoComprobante(id) {
  const limpio = String(id || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return limpio ? `REC-${limpio.slice(0, 8)}` : 'REC-PAGO';
}

function etiquetaPeriodo(fechaIso) {
  if (!fechaIso) {
    return '';
  }
  return formatearFechaVE(fechaIso);
}

export function construirHtmlReciboPago(pago, fallbackAcademia = {}) {
  const c = LIGHT_COLORS;
  const academiaNombre =
    pago?.academia_nombre || fallbackAcademia?.nombre || 'Academia deportiva';
  const docFiscal = pago?.academia_documento_fiscal || fallbackAcademia?.documento_fiscal || '';
  const academiaTelefono = pago?.academia_telefono || fallbackAcademia?.telefono || '';
  const academiaCorreo = pago?.academia_correo || fallbackAcademia?.correo || '';

  const repNombre = `${pago?.representante_nombre || ''} ${pago?.representante_apellido || ''}`.trim() || 'Representante';
  const repDoc = pago?.representante_cedula
    ? `${pago?.representante_tipo_cedula || 'V'}-${pago.representante_cedula}`
    : '—';
  const repTelefono = pago?.representante_telefono || '—';

  const esConfirmado = pago?.estado !== 'revertido';
  const esVes = String(pago?.moneda_recibida || '').trim().toUpperCase() === 'VES';
  const metodo = ETIQUETAS_METODO_PAGO[pago?.metodo_pago] || pago?.metodo_pago || '—';
  const referencia = pago?.referencia || 'No aplica';
  const tasaTxt = pago?.valor_tasa_aplicada
    ? `1 USD = ${formatearTasa(pago.valor_tasa_aplicada)}`
    : esVes
      ? 'No especificada'
      : 'Operación directa en USD';

  const montoRecibidoTxt = esVes
    ? formatearVes(pago?.monto_recibido)
    : formatearUsd(pago?.monto_recibido);
  const equivalenteUsdTxt = formatearUsd(pago?.equivalente_usd);

  const imputaciones = Array.isArray(pago?.imputaciones) ? pago.imputaciones : [];
  const totalImputado = imputaciones.reduce(
    (acc, imp) => acc + Number(imp?.monto_imputado_usd ?? 0),
    0
  );
  const excedenteGenerado = Number(pago?.excedente_saldo_favor?.monto_usd ?? 0);
  const saldoDisponible =
    pago?.saldo_favor_disponible_usd !== undefined && pago?.saldo_favor_disponible_usd !== null
      ? Number(pago.saldo_favor_disponible_usd)
      : null;

  const fechaRecepcion = formatearFechaHoraVE(pago?.fecha_recepcion || pago?.creado_en);
  const generadoEn = formatearFechaHoraVE(new Date().toISOString());
  const registradoPor = pago?.usuario_registro_nombre || 'Administración';
  const nroRecibo = codigoComprobante(pago?.id);

  const filasImputaciones = imputaciones.length
    ? imputaciones
        .map((imp) => {
          const atleta = `${imp?.jugador_nombre || ''} ${imp?.jugador_apellido || ''}`.trim() || 'Atleta';
          const conceptoBase = ETIQUETAS_CONCEPTO[imp?.concepto] || imp?.concepto || 'Obligación';
          const detalle = imp?.descripcion ? imp.descripcion : conceptoBase;
          const periodo = imp?.periodo_inicio ? ` · ${etiquetaPeriodo(imp.periodo_inicio)}` : '';
          const estadoImp = imp?.estado === 'revertida' ? 'Revertida' : 'Aplicada';
          const colorEstado = imp?.estado === 'revertida' ? c.danger : c.success;
          const bgEstado = imp?.estado === 'revertida' ? c.dangerBg : c.successBg;

          return `
            <tr>
              <td>
                <div class="cell-strong">${escaparHtmlPdf(atleta)}</div>
                <div class="cell-sub">${escaparHtmlPdf(detalle)}${escaparHtmlPdf(periodo)}</div>
              </td>
              <td class="center">
                <span class="pill" style="color:${colorEstado};background:${bgEstado};">${estadoImp}</span>
              </td>
              <td class="num bold">${escaparHtmlPdf(formatearUsd(imp?.monto_imputado_usd))}</td>
            </tr>`;
        })
        .join('')
    : `<tr><td colspan="3" class="empty">Este pago no se imputó a obligaciones pendientes; el monto quedó acreditado como saldo a favor.</td></tr>`;

  const bannerReversion = !esConfirmado
    ? `
      <div class="banner-reversion">
        <div class="banner-title">Comprobante anulado contablemente</div>
        <div class="banner-text">
          Fecha de reversión: ${escaparHtmlPdf(formatearFechaHoraVE(pago?.fecha_reversion))}
          ${pago?.motivo_reversion ? `<br/>Motivo: ${escaparHtmlPdf(pago.motivo_reversion)}` : ''}
        </div>
      </div>`
    : '';

  const contactoAcademia = [
    docFiscal ? `RIF: ${escaparHtmlPdf(docFiscal)}` : null,
    academiaTelefono ? `Tel: ${escaparHtmlPdf(academiaTelefono)}` : null,
    academiaCorreo ? escaparHtmlPdf(academiaCorreo) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const estadoBg = esConfirmado ? c.successBg : c.dangerBg;
  const estadoColor = esConfirmado ? c.success : c.danger;
  const estadoBorder = esConfirmado ? c.successBorder : c.dangerBorder;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Recibo de pago ${escaparHtmlPdf(nroRecibo)} - ${escaparHtmlPdf(academiaNombre)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: ${c.textPrimary};
      background: ${c.bgSurface};
      margin: 0;
      padding: 24px 28px;
      font-size: 11px;
      line-height: 1.45;
    }
    .header {
      background: ${c.heroBg};
      color: ${c.textOnHero};
      padding: 18px 22px;
      border-radius: 12px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
    }
    .brand { font-size: 10.5px; opacity: 0.85; margin-bottom: 4px; letter-spacing: 0.4px; }
    .title { font-size: 20px; font-weight: 700; margin: 0 0 4px 0; }
    .subtitle { font-size: 10.5px; opacity: 0.88; margin: 0; }
    .meta { text-align: right; font-size: 10px; line-height: 1.5; }
    .receipt-code {
      font-size: 14px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      margin-bottom: 4px;
    }
    .estado-pill {
      display: inline-block;
      margin-top: 6px;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
      border: 1px solid ${estadoBorder};
      background: ${estadoBg};
      color: ${estadoColor};
    }
    .banner-reversion {
      border: 1px solid ${c.dangerBorder};
      background: ${c.dangerBg};
      border-radius: 10px;
      padding: 10px 14px;
      margin-bottom: 14px;
    }
    .banner-title { font-size: 11px; font-weight: 700; color: ${c.danger}; margin-bottom: 2px; }
    .banner-text { font-size: 10.5px; color: ${c.textPrimary}; }
    .grid-2 {
      display: table;
      width: 100%;
      table-layout: fixed;
      border-spacing: 10px 0;
      margin: 0 -10px 14px -10px;
    }
    .panel {
      display: table-cell;
      border: 1px solid ${c.borderSubtle};
      border-radius: 10px;
      padding: 12px 14px;
      background: ${c.bgCanvas};
      vertical-align: top;
    }
    .panel-title {
      font-size: 10px;
      font-weight: 700;
      color: ${c.brandPrimary};
      margin-bottom: 8px;
      padding-bottom: 4px;
      border-bottom: 1px solid ${c.borderSubtle};
    }
    .kv-row {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      padding: 3px 0;
      font-size: 10.5px;
    }
    .kv-label { color: ${c.textSecondary}; }
    .kv-val {
      color: ${c.textPrimary};
      font-weight: 600;
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    .monto-box {
      border: 1px solid ${c.borderStrong};
      background: ${c.brandPrimarySoft};
      border-radius: 10px;
      padding: 14px 16px;
      margin-bottom: 16px;
      display: table;
      width: 100%;
      table-layout: fixed;
    }
    .monto-cell { display: table-cell; vertical-align: middle; }
    .monto-cell.right { text-align: right; }
    .monto-label { font-size: 10px; color: ${c.textSecondary}; margin-bottom: 2px; }
    .monto-big {
      font-size: 22px;
      font-weight: 700;
      color: ${c.textPrimary};
      font-variant-numeric: tabular-nums;
    }
    .monto-sub {
      font-size: 10.5px;
      color: ${c.textSecondary};
      font-variant-numeric: tabular-nums;
      margin-top: 2px;
    }
    .section { margin-bottom: 16px; page-break-inside: avoid; }
    .section-title {
      font-size: 12.5px;
      font-weight: 700;
      color: ${c.brandPrimary};
      margin: 0 0 8px 0;
      padding-bottom: 4px;
      border-bottom: 1px solid ${c.borderSubtle};
    }
    table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
    th {
      background: ${c.bgSubtle};
      color: ${c.textSecondary};
      text-align: left;
      padding: 7px 9px;
      font-weight: 600;
      border-bottom: 1px solid ${c.borderSubtle};
    }
    th.num, td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    th.center, td.center { text-align: center; }
    td { padding: 7px 9px; border-bottom: 1px solid ${c.borderSubtle}; vertical-align: middle; }
    .cell-strong { font-weight: 600; color: ${c.textPrimary}; }
    .cell-sub { font-size: 9.5px; color: ${c.textSecondary}; margin-top: 1px; }
    .bold { font-weight: 700; }
    .empty { text-align: center; color: ${c.textMuted}; padding: 12px; }
    .pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 9.5px;
      font-weight: 600;
    }
    .resumen-final {
      border: 1px solid ${c.borderSubtle};
      border-radius: 10px;
      padding: 12px 14px;
      background: ${c.bgCanvas};
      margin-bottom: 16px;
    }
    .resumen-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      font-size: 10.5px;
      border-bottom: 1px solid ${c.borderSubtle};
    }
    .resumen-row:last-child { border-bottom: none; padding-top: 7px; }
    .footer {
      margin-top: 24px;
      padding-top: 10px;
      border-top: 1px solid ${c.borderSubtle};
      display: flex;
      justify-content: space-between;
      font-size: 9.5px;
      color: ${c.textMuted};
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">FichApp · Comprobante de pago</div>
      <h1 class="title">${escaparHtmlPdf(academiaNombre)}</h1>
      ${contactoAcademia ? `<p class="subtitle">${contactoAcademia}</p>` : ''}
    </div>
    <div class="meta">
      <div class="receipt-code">${escaparHtmlPdf(nroRecibo)}</div>
      <div><strong>Recibido:</strong> ${escaparHtmlPdf(fechaRecepcion)}</div>
      <div class="estado-pill">${esConfirmado ? 'Confirmado' : 'Revertido'}</div>
    </div>
  </div>

  ${bannerReversion}

  <div class="monto-box">
    <div class="monto-cell">
      <div class="monto-label">Monto recibido (${escaparHtmlPdf(esVes ? 'VES' : 'USD')})</div>
      <div class="monto-big">${escaparHtmlPdf(montoRecibidoTxt)}</div>
      <div class="monto-sub">${esVes ? `Equivalente congelado: ${escaparHtmlPdf(equivalenteUsdTxt)}` : 'Pago recibido directamente en dólares americanos'}</div>
    </div>
    <div class="monto-cell right">
      <div class="monto-label">Equivalente contable</div>
      <div class="monto-big" style="color:${c.brandPrimary};">${escaparHtmlPdf(equivalenteUsdTxt)}</div>
      <div class="monto-sub">Tasa BCV: ${escaparHtmlPdf(tasaTxt)}</div>
    </div>
  </div>

  <div class="grid-2">
    <div class="panel">
      <div class="panel-title">Representante pagador</div>
      <div class="kv-row">
        <span class="kv-label">Nombre</span>
        <span class="kv-val">${escaparHtmlPdf(repNombre)}</span>
      </div>
      <div class="kv-row">
        <span class="kv-label">Documento</span>
        <span class="kv-val">${escaparHtmlPdf(repDoc)}</span>
      </div>
      <div class="kv-row">
        <span class="kv-label">Teléfono</span>
        <span class="kv-val">${escaparHtmlPdf(repTelefono)}</span>
      </div>
    </div>

    <div class="panel">
      <div class="panel-title">Datos de la operación</div>
      <div class="kv-row">
        <span class="kv-label">Método de pago</span>
        <span class="kv-val">${escaparHtmlPdf(metodo)}</span>
      </div>
      <div class="kv-row">
        <span class="kv-label">Referencia</span>
        <span class="kv-val">${escaparHtmlPdf(referencia)}</span>
      </div>
      <div class="kv-row">
        <span class="kv-label">Registrado por</span>
        <span class="kv-val">${escaparHtmlPdf(registradoPor)}</span>
      </div>
    </div>
  </div>

  <div class="section">
    <h2 class="section-title">Obligaciones cubiertas (imputaciones)</h2>
    <table>
      <thead>
        <tr>
          <th>Atleta y concepto</th>
          <th class="center">Estado</th>
          <th class="num">Monto imputado USD</th>
        </tr>
      </thead>
      <tbody>${filasImputaciones}</tbody>
    </table>
  </div>

  <div class="resumen-final">
    <div class="resumen-row">
      <span class="kv-label">Total imputado a obligaciones</span>
      <span class="kv-val">${escaparHtmlPdf(formatearUsd(totalImputado))}</span>
    </div>
    <div class="resumen-row">
      <span class="kv-label">Excedente generado a saldo a favor</span>
      <span class="kv-val" style="color:${excedenteGenerado > 0 ? c.success : c.textPrimary};">
        ${excedenteGenerado > 0 ? `+${escaparHtmlPdf(formatearUsd(excedenteGenerado))}` : '$0.00'}
      </span>
    </div>
    ${
      saldoDisponible !== null
        ? `
    <div class="resumen-row">
      <span class="kv-label bold">Saldo a favor disponible restante de la familia</span>
      <span class="kv-val" style="color:${saldoDisponible > 0 ? c.success : c.textPrimary};">${escaparHtmlPdf(formatearUsd(saldoDisponible))}</span>
    </div>`
        : ''
    }
  </div>

  <div class="footer">
    <span>FichApp · DMR Stack | Todos los derechos reservados.</span>
    <span>Emitido: ${escaparHtmlPdf(generadoEn)}</span>
  </div>
</body>
</html>`;
}

export async function exportarReciboPagoPdf(pago, fallbackAcademia = {}) {
  const nro = codigoComprobante(pago?.id);
  const html = construirHtmlReciboPago(pago, fallbackAcademia);
  return emitirPdfHtml(html, `Compartir recibo ${nro}`);
}

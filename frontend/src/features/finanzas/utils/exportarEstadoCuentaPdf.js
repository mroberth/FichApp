import { LIGHT_COLORS } from '../../../shared/theme/tokens';
import { formatearFechaHoraVE, formatearFechaVE } from '../../../shared/utils/dateFormatter';
import { emitirPdfHtml, escaparHtmlPdf } from '../../reportes/utils/emitirPdfHtml';
import {
  ETIQUETAS_CONCEPTO,
  ETIQUETAS_ESTADO_OBLIGACION,
  ETIQUETAS_METODO_PAGO,
  formatearTasa,
  formatearUsd,
  formatearVes,
} from '../validators/finanzasValidator';

function coloresEstadoObligacion(estado, c) {
  switch (estado) {
    case 'pagada':
      return { color: c.success, bg: c.successBg };
    case 'vencida':
      return { color: c.danger, bg: c.dangerBg };
    case 'parcial':
      return { color: c.warning, bg: c.warningBg };
    case 'exonerada':
      return { color: c.brandPrimary, bg: c.brandPrimarySoft };
    default:
      return { color: c.info, bg: c.infoBg };
  }
}

export function construirHtmlEstadoCuenta(estadoCuenta, fallbackAcademia = {}) {
  const c = LIGHT_COLORS;
  const academia = estadoCuenta?.academia || {};
  const academiaNombre = academia.nombre || fallbackAcademia?.nombre || 'Academia deportiva';
  const docFiscal = academia.documento_fiscal || fallbackAcademia?.documento_fiscal || '';
  const academiaTelefono = academia.telefono || fallbackAcademia?.telefono || '';
  const academiaCorreo = academia.correo || fallbackAcademia?.correo || '';

  const rep = estadoCuenta?.representante || {};
  const repNombre = `${rep.nombre || ''} ${rep.apellido || ''}`.trim() || 'Representante';
  const repDoc = rep.cedula ? `${rep.tipo_cedula || 'V'}-${rep.cedula}` : '—';
  const repTelefono = rep.telefono || '—';

  const tasa = estadoCuenta?.tasa_vigente || null;
  const resumen = estadoCuenta?.resumen || {};
  const jugadores = Array.isArray(estadoCuenta?.jugadores) ? estadoCuenta.jugadores : [];
  const obligaciones = Array.isArray(estadoCuenta?.obligaciones) ? estadoCuenta.obligaciones : [];
  const pagos = Array.isArray(estadoCuenta?.pagos_recientes) ? estadoCuenta.pagos_recientes : [];

  const conteos = obligaciones.reduce(
    (acc, ob) => {
      if (ob.estado === 'vencida') {
        acc.vencidas += 1;
      } else if (ob.estado === 'pagada' || ob.estado === 'exonerada') {
        acc.pagadas += 1;
      } else {
        acc.pendientes += 1;
      }
      return acc;
    },
    { pendientes: 0, vencidas: 0, pagadas: 0 }
  );

  const listaAtletas = jugadores.length
    ? jugadores
        .map((j) => {
          const nom = `${j.nombre || ''} ${j.apellido || ''}`.trim();
          const par = j.parentesco ? ` (${j.parentesco})` : '';
          return `<span class="chip-atleta">${escaparHtmlPdf(nom)}${escaparHtmlPdf(par)}</span>`;
        })
        .join('')
    : `<span class="muted">Sin atletas vinculados registrados.</span>`;

  const filasObligaciones = obligaciones.length
    ? obligaciones
        .map((ob) => {
          const atleta = `${ob.jugador_nombre || ''} ${ob.jugador_apellido || ''}`.trim() || 'Atleta';
          const concepto = ob.descripcion || ETIQUETAS_CONCEPTO[ob.concepto] || ob.concepto || 'Obligación';
          const venc = ob.fecha_vencimiento ? formatearFechaVE(ob.fecha_vencimiento) : '—';
          const cubierto =
            Number(ob.total_pagado_usd ?? 0) +
            Number(ob.total_saldo_favor_usd ?? 0) +
            Number(ob.total_ajustes_usd ?? 0);
          const estiloEstado = coloresEstadoObligacion(ob.estado, c);
          const etiqEstado = ETIQUETAS_ESTADO_OBLIGACION[ob.estado] || ob.estado;

          return `
            <tr>
              <td>
                <div class="cell-strong">${escaparHtmlPdf(atleta)}</div>
                <div class="cell-sub">${escaparHtmlPdf(concepto)}</div>
              </td>
              <td class="num">${escaparHtmlPdf(venc)}</td>
              <td class="center">
                <span class="pill" style="color:${estiloEstado.color};background:${estiloEstado.bg};">${escaparHtmlPdf(etiqEstado)}</span>
              </td>
              <td class="num">${escaparHtmlPdf(formatearUsd(ob.monto_ordinario_usd))}</td>
              <td class="num">${escaparHtmlPdf(formatearUsd(cubierto))}</td>
              <td class="num bold" style="color:${ob.estado === 'vencida' ? c.danger : c.textPrimary};">
                ${escaparHtmlPdf(formatearUsd(ob.saldo_pendiente_usd))}
              </td>
            </tr>`;
        })
        .join('')
    : `<tr><td colspan="6" class="empty">Esta familia no registra obligaciones emitidas.</td></tr>`;

  const filasPagos = pagos.length
    ? pagos
        .map((p) => {
          const esConfirmado = p.estado === 'confirmado';
          const esVes = String(p.moneda_recibida || '').trim().toUpperCase() === 'VES';
          const metodo = ETIQUETAS_METODO_PAGO[p.metodo_pago] || p.metodo_pago || '—';
          const orig = esVes ? formatearVes(p.monto_recibido) : formatearUsd(p.monto_recibido);
          const colorEstado = esConfirmado ? c.success : c.danger;
          const bgEstado = esConfirmado ? c.successBg : c.dangerBg;

          return `
            <tr>
              <td class="num">${escaparHtmlPdf(formatearFechaVE(p.fecha_recepcion))}</td>
              <td>
                <div class="cell-strong">${escaparHtmlPdf(metodo)}</div>
                <div class="cell-sub">${p.referencia ? `Ref. ${escaparHtmlPdf(p.referencia)}` : 'Sin referencia'}</div>
              </td>
              <td class="center">
                <span class="pill" style="color:${colorEstado};background:${bgEstado};">${esConfirmado ? 'Confirmado' : 'Revertido'}</span>
              </td>
              <td class="num">${escaparHtmlPdf(orig)}</td>
              <td class="num bold">${escaparHtmlPdf(formatearUsd(p.equivalente_usd))}</td>
            </tr>`;
        })
        .join('')
    : `<tr><td colspan="5" class="empty">Sin abonos registrados recientemente.</td></tr>`;

  const contactoAcademia = [
    docFiscal ? `RIF: ${escaparHtmlPdf(docFiscal)}` : null,
    academiaTelefono ? `Tel: ${escaparHtmlPdf(academiaTelefono)}` : null,
    academiaCorreo ? escaparHtmlPdf(academiaCorreo) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const generadoEn = formatearFechaHoraVE(new Date().toISOString());
  const tasaTxt = tasa
    ? `1 USD = ${formatearTasa(tasa.valor_tasa)} (${tasa.fuente})`
    : 'Sin tasa BCV vigente';
  const totalDeudaUsd = Number(resumen.total_deuda_usd ?? 0);
  const totalProntoUsd = Number(resumen.total_deuda_pronto_pago_usd ?? totalDeudaUsd);
  const saldoFavorUsd = Number(resumen.saldo_favor_disponible_usd ?? 0);

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Estado de cuenta - ${escaparHtmlPdf(repNombre)}</title>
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
    .familia-card {
      border: 1px solid ${c.borderSubtle};
      background: ${c.bgCanvas};
      border-radius: 10px;
      padding: 12px 14px;
      margin-bottom: 14px;
    }
    .familia-top {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 8px;
      gap: 10px;
    }
    .familia-name { font-size: 14px; font-weight: 700; color: ${c.textPrimary}; }
    .familia-doc { font-size: 10.5px; color: ${c.textSecondary}; font-variant-numeric: tabular-nums; }
    .chips-wrap { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
    .chip-atleta {
      display: inline-block;
      padding: 3px 9px;
      border-radius: 999px;
      background: ${c.brandPrimarySoft};
      color: ${c.brandPrimary};
      font-size: 10px;
      font-weight: 600;
    }
    .muted { color: ${c.textMuted}; font-size: 10px; }
    .kpi-grid {
      display: table;
      width: 100%;
      table-layout: fixed;
      border-spacing: 8px 0;
      margin: 0 -8px 16px -8px;
    }
    .kpi-card {
      display: table-cell;
      border: 1px solid ${c.borderSubtle};
      border-radius: 10px;
      padding: 10px 12px;
      background: ${c.bgCanvas};
      vertical-align: top;
    }
    .kpi-label { font-size: 9.5px; color: ${c.textSecondary}; margin-bottom: 3px; }
    .kpi-value { font-size: 16px; font-weight: 700; font-variant-numeric: tabular-nums; margin-bottom: 2px; }
    .kpi-sub { font-size: 9px; color: ${c.textMuted}; font-variant-numeric: tabular-nums; }
    .section { margin-bottom: 16px; page-break-inside: avoid; }
    .section-title {
      font-size: 12.5px;
      font-weight: 700;
      color: ${c.brandPrimary};
      margin: 0 0 8px 0;
      padding-bottom: 4px;
      border-bottom: 1px solid ${c.borderSubtle};
    }
    table { width: 100%; border-collapse: collapse; font-size: 10px; }
    th {
      background: ${c.bgSubtle};
      color: ${c.textSecondary};
      text-align: left;
      padding: 7px 8px;
      font-weight: 600;
      border-bottom: 1px solid ${c.borderSubtle};
    }
    th.num, td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    th.center, td.center { text-align: center; }
    td { padding: 6px 8px; border-bottom: 1px solid ${c.borderSubtle}; vertical-align: middle; }
    .cell-strong { font-weight: 600; color: ${c.textPrimary}; }
    .cell-sub { font-size: 9px; color: ${c.textSecondary}; margin-top: 1px; }
    .bold { font-weight: 700; }
    .empty { text-align: center; color: ${c.textMuted}; padding: 12px; }
    .pill {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 999px;
      font-size: 9px;
      font-weight: 600;
      white-space: nowrap;
    }
    .footer {
      margin-top: 22px;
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
      <div class="brand">FichApp · Estado de cuenta familiar</div>
      <h1 class="title">${escaparHtmlPdf(academiaNombre)}</h1>
      ${contactoAcademia ? `<p class="subtitle">${contactoAcademia}</p>` : ''}
    </div>
    <div class="meta">
      <div><strong>Generado:</strong> ${escaparHtmlPdf(generadoEn)}</div>
      <div><strong>Tasa BCV:</strong> ${escaparHtmlPdf(tasaTxt)}</div>
      <div><strong>Moneda base:</strong> USD con ref. VES</div>
    </div>
  </div>

  <div class="familia-card">
    <div class="familia-top">
      <div class="familia-name">${escaparHtmlPdf(repNombre)}</div>
      <div class="familia-doc">${escaparHtmlPdf(repDoc)} · ${escaparHtmlPdf(repTelefono)}</div>
    </div>
    <div class="muted">Atletas vinculados al grupo familiar:</div>
    <div class="chips-wrap">${listaAtletas}</div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">Saldo por cobrar</div>
      <div class="kpi-value" style="color:${totalDeudaUsd > 0 ? c.warning : c.success};">${escaparHtmlPdf(formatearUsd(totalDeudaUsd))}</div>
      <div class="kpi-sub">${resumen.total_deuda_ves ? escaparHtmlPdf(formatearVes(resumen.total_deuda_ves)) : 'Al día en USD'}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Total con pronto-pago</div>
      <div class="kpi-value" style="color:${c.brandPrimary};">${escaparHtmlPdf(formatearUsd(totalProntoUsd))}</div>
      <div class="kpi-sub">Pagando antes de fecha límite</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Saldo a favor</div>
      <div class="kpi-value" style="color:${saldoFavorUsd > 0 ? c.success : c.textPrimary};">${escaparHtmlPdf(formatearUsd(saldoFavorUsd))}</div>
      <div class="kpi-sub">Crédito familiar disponible</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Obligaciones</div>
      <div class="kpi-value" style="color:${conteos.vencidas > 0 ? c.danger : c.textPrimary};">${obligaciones.length}</div>
      <div class="kpi-sub">${conteos.pendientes} pend. · ${conteos.vencidas} venc. · ${conteos.pagadas} pag.</div>
    </div>
  </div>

  <div class="section">
    <h2 class="section-title">Detalle de obligaciones</h2>
    <table>
      <thead>
        <tr>
          <th>Atleta y concepto</th>
          <th class="num">Vence</th>
          <th class="center">Estado</th>
          <th class="num">Ordinario</th>
          <th class="num">Cubierto</th>
          <th class="num">Saldo USD</th>
        </tr>
      </thead>
      <tbody>${filasObligaciones}</tbody>
    </table>
  </div>

  <div class="section">
    <h2 class="section-title">Historial de abonos recientes</h2>
    <table>
      <thead>
        <tr>
          <th class="num">Fecha</th>
          <th>Método y referencia</th>
          <th class="center">Estado</th>
          <th class="num">Monto original</th>
          <th class="num">Equivalente USD</th>
        </tr>
      </thead>
      <tbody>${filasPagos}</tbody>
    </table>
  </div>

  <div class="footer">
    <span>FichApp · DMR Stack | Todos los derechos reservados.</span>
    <span>Estado de cuenta emitido para control familiar</span>
  </div>
</body>
</html>`;
}

export async function exportarEstadoCuentaPdf(estadoCuenta, fallbackAcademia = {}) {
  const html = construirHtmlEstadoCuenta(estadoCuenta, fallbackAcademia);
  const nombre = `${estadoCuenta?.representante?.nombre || ''} ${estadoCuenta?.representante?.apellido || ''}`.trim();
  const titulo = nombre ? `Estado de cuenta - ${nombre}` : 'Compartir estado de cuenta';
  return emitirPdfHtml(html, titulo);
}

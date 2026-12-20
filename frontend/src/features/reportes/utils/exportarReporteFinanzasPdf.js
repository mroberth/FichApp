import { LIGHT_COLORS } from '../../../shared/theme/tokens';
import {
  formatearFechaHoraVE,
  formatearFechaVE,
} from '../../../shared/utils/dateFormatter';
import { emitirPdfHtml } from './emitirPdfHtml';
import {
  ETIQUETAS_CATEGORIA_GASTO,
  ETIQUETAS_METODO_PAGO,
  formatearTasa,
  formatearUsd,
  formatearVes,
} from '../../finanzas/validators/finanzasValidator';

const MESES_CORTOS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

function escaparHtml(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function etiquetaMes(item) {
  const idx = Number(item?.mes) - 1;
  const mes = MESES_CORTOS[idx] || String(item?.periodo || '').slice(5, 7);
  return `${mes} ${item?.anio || ''}`.trim();
}

export function construirHtmlReporteFinanzas(reporte) {
  const c = LIGHT_COLORS;
  const academia = reporte?.academia || {};
  const periodo = reporte?.periodo || {};
  const ind = reporte?.indicadores || {};
  const tasa = reporte?.tasa_bcv_vigente || null;
  const porMetodo = reporte?.ingresos_por_metodo || [];
  const porCategoria = reporte?.egresos_por_categoria || [];
  const evolucion = reporte?.evolucion_mensual || [];
  const morosidad = reporte?.top_morosidad || [];
  const comp = reporte?.composicion_cartera || {};

  const maxEvolucion = Math.max(
    1,
    ...evolucion.flatMap((m) => [Number(m.ingresos_usd ?? 0), Number(m.egresos_usd ?? 0)])
  );

  const filasMetodos = porMetodo.length
    ? porMetodo
        .map((m) => {
          const nombre = ETIQUETAS_METODO_PAGO[m.metodo_pago] || m.metodo_pago;
          const orig = m.moneda === 'VES' ? formatearVes(m.total_original) : formatearUsd(m.total_original);
          const pct = Math.max(0, Math.min(100, Number(m.porcentaje ?? 0)));
          return `
            <tr>
              <td>${escaparHtml(nombre)} (${escaparHtml(m.moneda)})</td>
              <td class="num">${escaparHtml(m.operaciones)}</td>
              <td class="num">${escaparHtml(orig)}</td>
              <td class="num bold">${escaparHtml(formatearUsd(m.total_usd))}</td>
              <td class="pct-cell">
                <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${c.brandInteractive};"></div></div>
                <span class="pct-text">${pct.toFixed(1)}%</span>
              </td>
            </tr>`;
        })
        .join('')
    : `<tr><td colspan="5" class="empty">Sin ingresos confirmados en este período.</td></tr>`;

  const filasCategorias = porCategoria.length
    ? porCategoria
        .map((g) => {
          const nombre = ETIQUETAS_CATEGORIA_GASTO[g.categoria] || g.categoria;
          const pct = Math.max(0, Math.min(100, Number(g.porcentaje ?? 0)));
          return `
            <tr>
              <td>${escaparHtml(nombre)}</td>
              <td class="num">${escaparHtml(g.operaciones)}</td>
              <td class="num bold">${escaparHtml(formatearUsd(g.total_usd))}</td>
              <td class="pct-cell">
                <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${c.danger};"></div></div>
                <span class="pct-text">${pct.toFixed(1)}%</span>
              </td>
            </tr>`;
        })
        .join('')
    : `<tr><td colspan="4" class="empty">Sin egresos activos en este período.</td></tr>`;

  const columnasEvolucion = evolucion.length
    ? evolucion
        .map((m) => {
          const ing = Number(m.ingresos_usd ?? 0);
          const egr = Number(m.egresos_usd ?? 0);
          const hIng = ing > 0 ? Math.max(4, Math.round((ing / maxEvolucion) * 90)) : 2;
          const hEgr = egr > 0 ? Math.max(4, Math.round((egr / maxEvolucion) * 90)) : 2;
          return `
            <div class="ev-col">
              <div class="ev-bars">
                <div class="ev-bar" style="height:${hIng}px;background:${ing > 0 ? c.brandInteractive : c.borderSubtle};"></div>
                <div class="ev-bar" style="height:${hEgr}px;background:${egr > 0 ? c.danger : c.borderSubtle};"></div>
              </div>
              <div class="ev-label">${escaparHtml(etiquetaMes(m))}</div>
            </div>`;
        })
        .join('')
    : `<div class="empty">Sin serie mensual disponible.</div>`;

  const filasEvolucion = evolucion.length
    ? evolucion
        .map((m) => {
          const neto = Number(m.flujo_neto_usd ?? 0);
          return `
            <tr>
              <td>${escaparHtml(etiquetaMes(m))}</td>
              <td class="num">${escaparHtml(m.pagos_confirmados)}</td>
              <td class="num">${escaparHtml(formatearUsd(m.ingresos_usd))}</td>
              <td class="num">${escaparHtml(m.gastos_activos)}</td>
              <td class="num">${escaparHtml(formatearUsd(m.egresos_usd))}</td>
              <td class="num bold" style="color:${neto < 0 ? c.danger : c.success};">${escaparHtml(formatearUsd(m.flujo_neto_usd))}</td>
            </tr>`;
        })
        .join('')
    : `<tr><td colspan="6" class="empty">Sin datos mensuales registrados.</td></tr>`;

  const segPagadas = Number(comp?.pagadas?.cantidad ?? 0);
  const segPendientes = Number(comp?.pendientes?.cantidad ?? 0);
  const segParciales = Number(comp?.parciales?.cantidad ?? 0);
  const segVencidas = Number(comp?.vencidas?.cantidad ?? 0);
  const totalSeg = Math.max(1, segPagadas + segPendientes + segParciales + segVencidas);

  const filasMorosidad = morosidad.length
    ? morosidad
        .map((item) => {
          const atleta = `${item.jugador_nombre || ''} ${item.jugador_apellido || ''}`.trim();
          const rep = item.representante_nombre
            ? `${item.representante_nombre}${item.representante_telefono ? ` (${item.representante_telefono})` : ''}`
            : 'Sin representante';
          const venc = item.vencimiento_mas_antiguo ? formatearFechaVE(item.vencimiento_mas_antiguo) : '—';
          return `
            <tr>
              <td>${escaparHtml(atleta)}</td>
              <td>${escaparHtml(rep)}</td>
              <td class="num">${escaparHtml(item.obligaciones_abiertas)} (${escaparHtml(item.obligaciones_vencidas)} venc.)</td>
              <td class="num">${escaparHtml(venc)}</td>
              <td class="num bold" style="color:${Number(item.saldo_vencido_usd) > 0 ? c.danger : c.textPrimary};">${escaparHtml(formatearUsd(item.saldo_pendiente_usd))}</td>
            </tr>`;
        })
        .join('')
    : `<tr><td colspan="5" class="empty">No existen atletas con saldo pendiente al corte.</td></tr>`;

  const docFiscal = academia.documento_fiscal ? ` · RIF: ${escaparHtml(academia.documento_fiscal)}` : '';
  const rangoTexto = `${formatearFechaVE(periodo.fecha_desde)} al ${formatearFechaVE(periodo.fecha_hasta)}`;
  const generadoTexto = formatearFechaHoraVE(reporte?.generado_en || new Date().toISOString());
  const tasaTexto = tasa
    ? `1 USD = ${formatearTasa(tasa.valor_tasa)} (${tasa.fuente})`
    : 'Sin tasa BCV vigente';
  const flujoNegativo = Number(ind.flujo_neto_usd ?? 0) < 0;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Reporte Financiero - ${escaparHtml(academia.nombre || 'FichApp')}</title>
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
      margin-bottom: 18px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
    }
    .brand { font-size: 11px; opacity: 0.85; margin-bottom: 4px; letter-spacing: 0.4px; }
    .title { font-size: 20px; font-weight: 700; margin: 0 0 4px 0; }
    .subtitle { font-size: 11px; opacity: 0.88; margin: 0; }
    .meta { text-align: right; font-size: 10px; opacity: 0.9; line-height: 1.5; }
    .kpi-grid {
      display: table;
      width: 100%;
      table-layout: fixed;
      border-spacing: 8px 0;
      margin: 0 -8px 14px -8px;
    }
    .kpi-card {
      display: table-cell;
      border: 1px solid ${c.borderSubtle};
      border-radius: 10px;
      padding: 11px 12px;
      background: ${c.bgCanvas};
      vertical-align: top;
    }
    .kpi-label { font-size: 10px; color: ${c.textSecondary}; margin-bottom: 4px; }
    .kpi-value { font-size: 17px; font-weight: 700; font-variant-numeric: tabular-nums; margin-bottom: 2px; }
    .kpi-sub { font-size: 9.5px; color: ${c.textMuted}; font-variant-numeric: tabular-nums; }
    .ratios-row {
      display: table;
      width: 100%;
      table-layout: fixed;
      border: 1px solid ${c.borderSubtle};
      border-radius: 10px;
      padding: 9px 12px;
      margin-bottom: 18px;
      background: ${c.bgSurface};
    }
    .ratio-cell { display: table-cell; text-align: center; border-right: 1px solid ${c.borderSubtle}; padding: 0 6px; }
    .ratio-cell:last-child { border-right: none; }
    .ratio-label { font-size: 9.5px; color: ${c.textSecondary}; }
    .ratio-val { font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums; color: ${c.textPrimary}; margin-top: 2px; }
    .section { margin-bottom: 18px; page-break-inside: avoid; }
    .section-title {
      font-size: 13px;
      font-weight: 700;
      color: ${c.brandPrimary};
      margin: 0 0 8px 0;
      padding-bottom: 4px;
      border-bottom: 1px solid ${c.borderSubtle};
    }
    .ev-chart {
      display: flex;
      align-items: flex-end;
      justify-content: space-around;
      height: 120px;
      padding: 12px 10px 6px 10px;
      border: 1px solid ${c.borderSubtle};
      border-radius: 10px;
      background: ${c.bgCanvas};
      margin-bottom: 8px;
    }
    .ev-col { display: flex; flex-direction: column; align-items: center; gap: 6px; flex: 1; }
    .ev-bars { display: flex; align-items: flex-end; gap: 4px; height: 92px; }
    .ev-bar { width: 12px; border-radius: 3px 3px 0 0; }
    .ev-label { font-size: 9.5px; color: ${c.textSecondary}; font-variant-numeric: tabular-nums; }
    .legend { font-size: 9.5px; color: ${c.textSecondary}; margin-bottom: 8px; }
    .dot { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 4px; vertical-align: middle; }
    .stacked {
      display: flex;
      height: 14px;
      border-radius: 999px;
      overflow: hidden;
      background: ${c.bgSubtle};
      margin-bottom: 8px;
    }
    .cartera-grid {
      display: table;
      width: 100%;
      table-layout: fixed;
      border-spacing: 6px 0;
      margin: 0 -6px;
    }
    .cartera-box {
      display: table-cell;
      border: 1px solid ${c.borderSubtle};
      border-radius: 8px;
      padding: 8px;
      background: ${c.bgCanvas};
      font-size: 10px;
    }
    table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
    th {
      background: ${c.bgSubtle};
      color: ${c.textSecondary};
      text-align: left;
      padding: 7px 8px;
      font-weight: 600;
      border-bottom: 1px solid ${c.borderSubtle};
    }
    td { padding: 6px 8px; border-bottom: 1px solid ${c.borderSubtle}; vertical-align: middle; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .bold { font-weight: 700; }
    .empty { text-align: center; color: ${c.textMuted}; padding: 12px; }
    .pct-cell { width: 118px; white-space: nowrap; }
    .bar-track {
      display: inline-block;
      width: 64px;
      height: 7px;
      background: ${c.bgSubtle};
      border-radius: 999px;
      overflow: hidden;
      vertical-align: middle;
      margin-right: 6px;
    }
    .bar-fill { height: 100%; border-radius: 999px; }
    .pct-text { font-size: 9.5px; color: ${c.textSecondary}; font-variant-numeric: tabular-nums; }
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
      <div class="brand">FichApp · Reporte financiero</div>
      <h1 class="title">${escaparHtml(academia.nombre || 'Academia deportiva')}</h1>
      <p class="subtitle">Período analizado: ${escaparHtml(rangoTexto)}${docFiscal}</p>
    </div>
    <div class="meta">
      <div><strong>Generado:</strong> ${escaparHtml(generadoTexto)}</div>
      <div><strong>Tasa BCV:</strong> ${escaparHtml(tasaTexto)}</div>
      <div><strong>Estado:</strong> Cifras en USD con referencia BCV</div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">Ingresos de caja</div>
      <div class="kpi-value" style="color:${c.success};">${escaparHtml(formatearUsd(ind.ingresos_usd))}</div>
      <div class="kpi-sub">${escaparHtml(ind.total_pagos ?? 0)} pagos confirmados</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Egresos operativos</div>
      <div class="kpi-value" style="color:${c.danger};">${escaparHtml(formatearUsd(ind.egresos_usd))}</div>
      <div class="kpi-sub">${escaparHtml(ind.total_gastos ?? 0)} gastos activos</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Flujo neto</div>
      <div class="kpi-value" style="color:${flujoNegativo ? c.danger : c.textPrimary};">${escaparHtml(formatearUsd(ind.flujo_neto_usd))}</div>
      <div class="kpi-sub">Margen neto: ${escaparHtml(ind.margen_neto_pct ?? '0.0')}%</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Cartera por cobrar</div>
      <div class="kpi-value" style="color:${c.warning};">${escaparHtml(formatearUsd(ind.cartera_pendiente_usd))}</div>
      <div class="kpi-sub">${ind.cartera_pendiente_ves ? escaparHtml(formatearVes(ind.cartera_pendiente_ves)) : `${escaparHtml(ind.atletas_morosos ?? 0)} atletas con mora`}</div>
    </div>
  </div>

  <div class="ratios-row">
    <div class="ratio-cell">
      <div class="ratio-label">Tasa de cobranza</div>
      <div class="ratio-val">${escaparHtml(ind.tasa_cobranza_pct ?? '0.0')}%</div>
    </div>
    <div class="ratio-cell">
      <div class="ratio-label">Saldo vencido</div>
      <div class="ratio-val" style="color:${c.danger};">${escaparHtml(formatearUsd(ind.cartera_vencida_usd))}</div>
    </div>
    <div class="ratio-cell">
      <div class="ratio-label">Saldo a favor (ledger)</div>
      <div class="ratio-val">${escaparHtml(formatearUsd(ind.saldo_favor_total_usd))}</div>
    </div>
    <div class="ratio-cell">
      <div class="ratio-label">Pronto-pago obtenidos</div>
      <div class="ratio-val">${escaparHtml(ind.pronto_pago_conseguidos ?? 0)}</div>
    </div>
  </div>

  <div class="section">
    <h2 class="section-title">Evolución mensual (ingresos vs egresos)</h2>
    <div class="legend">
      <span class="dot" style="background:${c.brandInteractive};"></span>Ingresos USD
      &nbsp;&nbsp;&nbsp;
      <span class="dot" style="background:${c.danger};"></span>Egresos USD
    </div>
    <div class="ev-chart">${columnasEvolucion}</div>
    <table>
      <thead>
        <tr>
          <th>Mes</th>
          <th class="num">Pagos</th>
          <th class="num">Ingresos</th>
          <th class="num">Gastos</th>
          <th class="num">Egresos</th>
          <th class="num">Flujo neto</th>
        </tr>
      </thead>
      <tbody>${filasEvolucion}</tbody>
    </table>
  </div>

  <div class="section">
    <h2 class="section-title">Composición actual de cartera</h2>
    <div class="stacked">
      <div style="width:${(segPagadas / totalSeg) * 100}%;background:${c.success};"></div>
      <div style="width:${(segPendientes / totalSeg) * 100}%;background:${c.info};"></div>
      <div style="width:${(segParciales / totalSeg) * 100}%;background:${c.warning};"></div>
      <div style="width:${(segVencidas / totalSeg) * 100}%;background:${c.danger};"></div>
    </div>
    <div class="cartera-grid">
      <div class="cartera-box"><span class="dot" style="background:${c.success};"></span><strong>Pagadas</strong><br/>${escaparHtml(formatearUsd(comp?.pagadas?.monto_usd))} (${segPagadas})</div>
      <div class="cartera-box"><span class="dot" style="background:${c.info};"></span><strong>Pendientes</strong><br/>${escaparHtml(formatearUsd(comp?.pendientes?.monto_usd))} (${segPendientes})</div>
      <div class="cartera-box"><span class="dot" style="background:${c.warning};"></span><strong>Parciales</strong><br/>${escaparHtml(formatearUsd(comp?.parciales?.monto_usd))} (${segParciales})</div>
      <div class="cartera-box"><span class="dot" style="background:${c.danger};"></span><strong>Vencidas</strong><br/>${escaparHtml(formatearUsd(comp?.vencidas?.monto_usd))} (${segVencidas})</div>
    </div>
  </div>

  <div class="section">
    <h2 class="section-title">Ingresos por método de pago</h2>
    <table>
      <thead>
        <tr>
          <th>Método y moneda</th>
          <th class="num">Op.</th>
          <th class="num">Monto original</th>
          <th class="num">Equivalente USD</th>
          <th>Participación</th>
        </tr>
      </thead>
      <tbody>${filasMetodos}</tbody>
    </table>
  </div>

  <div class="section">
    <h2 class="section-title">Egresos por categoría</h2>
    <table>
      <thead>
        <tr>
          <th>Categoría</th>
          <th class="num">Op.</th>
          <th class="num">Total USD</th>
          <th>Participación</th>
        </tr>
      </thead>
      <tbody>${filasCategorias}</tbody>
    </table>
  </div>

  <div class="section">
    <h2 class="section-title">Principales saldos pendientes por atleta</h2>
    <table>
      <thead>
        <tr>
          <th>Atleta</th>
          <th>Representante principal</th>
          <th class="num">Obligaciones</th>
          <th class="num">Venc. más antiguo</th>
          <th class="num">Saldo USD</th>
        </tr>
      </thead>
      <tbody>${filasMorosidad}</tbody>
    </table>
  </div>

  <div class="footer">
    <span>FichApp · DMR Stack | Todos los derechos reservados.</span>
    <span>Documento generado desde Gestión → Reportes → Finanzas</span>
  </div>
</body>
</html>`;
}

export async function exportarReporteFinanzasPdf(reporte) {
  const html = construirHtmlReporteFinanzas(reporte);
  return emitirPdfHtml(html, 'Compartir reporte financiero');
}

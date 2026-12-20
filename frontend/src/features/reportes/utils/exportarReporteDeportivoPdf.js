import { LIGHT_COLORS } from '../../../shared/theme/tokens';
import {
  formatearFechaHoraVE,
  formatearFechaVE,
} from '../../../shared/utils/dateFormatter';
import { emitirPdfHtml, escaparHtmlPdf } from './emitirPdfHtml';

const ETIQUETAS_MEDICO = {
  vigente: 'Vigente',
  por_vencer: 'Por vencer',
  vencido: 'Vencido',
  sin_certificado: 'Sin certificado',
  sin_ficha: 'Sin ficha médica',
};

export function construirHtmlReporteDeportivo(reporte) {
  const c = LIGHT_COLORS;
  const academia = reporte?.academia || {};
  const temp = reporte?.temporada_referencia || null;
  const ind = reporte?.indicadores || {};
  const porCategoria = reporte?.por_categoria || [];
  const porModalidad = reporte?.por_modalidad || [];
  const planteles = reporte?.ocupacion_planteles || [];
  const med = reporte?.cumplimiento_medico || {};
  const alertas = reporte?.alertas_medicas || [];
  const genero = reporte?.por_genero || {};
  const estado = reporte?.por_estado || {};

  const filasCat = porCategoria.length
    ? porCategoria
        .map((cat) => {
          const mod = cat.modalidad === 'futbol_sala' ? 'Sala' : 'Campo';
          const pct = Math.max(0, Math.min(100, Number(cat.porcentaje ?? 0)));
          return `
            <tr>
              <td>${escaparHtmlPdf(cat.categoria_nombre)} (${mod})</td>
              <td class="num">${escaparHtmlPdf(cat.total_equipos)}</td>
              <td class="num">${escaparHtmlPdf(cat.total_base)}</td>
              <td class="num">${escaparHtmlPdf(cat.total_refuerzos)}</td>
              <td class="num bold">${escaparHtmlPdf(cat.total_atletas)}</td>
              <td class="pct-cell">
                <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${c.brandInteractive};"></div></div>
                <span class="pct-text">${pct.toFixed(1)}%</span>
              </td>
            </tr>`;
        })
        .join('')
    : `<tr><td colspan="6" class="empty">Sin categorías con atletas asignados.</td></tr>`;

  const filasMod = porModalidad.length
    ? porModalidad
        .map((m) => {
          const nombre = m.modalidad === 'futbol_sala' ? 'Fútbol sala' : 'Fútbol campo';
          return `
            <tr>
              <td>${escaparHtmlPdf(nombre)}</td>
              <td class="num">${escaparHtmlPdf(m.total_equipos)}</td>
              <td class="num">${escaparHtmlPdf(m.total_base)}</td>
              <td class="num">${escaparHtmlPdf(m.total_refuerzos)}</td>
              <td class="num bold">${escaparHtmlPdf(m.total_atletas)}</td>
              <td class="num">${escaparHtmlPdf(m.porcentaje)}%</td>
            </tr>`;
        })
        .join('')
    : `<tr><td colspan="6" class="empty">Sin datos por modalidad.</td></tr>`;

  const filasPlanteles = planteles.length
    ? planteles
        .map((p) => {
          const mod = p.modalidad === 'futbol_sala' ? 'Sala' : 'Campo';
          return `
            <tr>
              <td>${escaparHtmlPdf(p.equipo_nombre)}</td>
              <td>${escaparHtmlPdf(p.categoria_nombre)} (${mod})</td>
              <td class="num">${escaparHtmlPdf(p.total_entrenadores)}</td>
              <td class="num">${escaparHtmlPdf(p.total_base)} (${escaparHtmlPdf(p.base_pct)}%)</td>
              <td class="num">${escaparHtmlPdf(p.total_refuerzos)} (${escaparHtmlPdf(p.refuerzo_pct)}%)</td>
              <td class="num bold">${escaparHtmlPdf(p.total_atletas)}</td>
            </tr>`;
        })
        .join('')
    : `<tr><td colspan="6" class="empty">Sin planteles conformados en la temporada.</td></tr>`;

  const filasAlertas = alertas.length
    ? alertas
        .map((a) => `
          <tr>
            <td>${escaparHtmlPdf(`${a.jugador_nombre || ''} ${a.jugador_apellido || ''}`.trim())}</td>
            <td>${escaparHtmlPdf(a.equipo_nombre || 'Sin asignar')}</td>
            <td>${escaparHtmlPdf(ETIQUETAS_MEDICO[a.estado_medico] || a.estado_medico)}</td>
            <td class="num">${escaparHtmlPdf(a.fecha_certificado_medico ? formatearFechaVE(a.fecha_certificado_medico) : '—')}</td>
            <td>${escaparHtmlPdf(a.representante_nombre ? `${a.representante_nombre}${a.representante_telefono ? ` (${a.representante_telefono})` : ''}` : '—')}</td>
          </tr>`)
        .join('')
    : `<tr><td colspan="5" class="empty">Todos los atletas filtrados tienen certificado médico vigente.</td></tr>`;

  const docFiscal = academia.documento_fiscal ? ` · RIF: ${escaparHtmlPdf(academia.documento_fiscal)}` : '';
  const tempTexto = temp ? temp.nombre : 'Todas las temporadas';
  const generadoTexto = formatearFechaHoraVE(reporte?.generado_en || new Date().toISOString());

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Reporte Deportivo - ${escaparHtmlPdf(academia.nombre || 'FichApp')}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: ${c.textPrimary}; background: ${c.bgSurface}; margin: 0; padding: 24px 28px; font-size: 11px; line-height: 1.45;
    }
    .header {
      background: ${c.heroBg}; color: ${c.textOnHero}; padding: 18px 22px; border-radius: 12px;
      margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px;
    }
    .brand { font-size: 11px; opacity: 0.85; margin-bottom: 4px; }
    .title { font-size: 20px; font-weight: 700; margin: 0 0 4px 0; }
    .subtitle { font-size: 11px; opacity: 0.88; margin: 0; }
    .meta { text-align: right; font-size: 10px; opacity: 0.9; line-height: 1.5; }
    .kpi-grid { display: table; width: 100%; table-layout: fixed; border-spacing: 8px 0; margin: 0 -8px 16px -8px; }
    .kpi-card { display: table-cell; border: 1px solid ${c.borderSubtle}; border-radius: 10px; padding: 11px 12px; background: ${c.bgCanvas}; vertical-align: top; }
    .kpi-label { font-size: 10px; color: ${c.textSecondary}; margin-bottom: 4px; }
    .kpi-value { font-size: 18px; font-weight: 700; font-variant-numeric: tabular-nums; margin-bottom: 2px; }
    .kpi-sub { font-size: 9.5px; color: ${c.textMuted}; font-variant-numeric: tabular-nums; }
    .ratios-row { display: table; width: 100%; table-layout: fixed; border: 1px solid ${c.borderSubtle}; border-radius: 10px; padding: 9px 12px; margin-bottom: 16px; background: ${c.bgSurface}; }
    .ratio-cell { display: table-cell; text-align: center; border-right: 1px solid ${c.borderSubtle}; padding: 0 6px; }
    .ratio-cell:last-child { border-right: none; }
    .ratio-label { font-size: 9.5px; color: ${c.textSecondary}; }
    .ratio-val { font-size: 12.5px; font-weight: 700; font-variant-numeric: tabular-nums; margin-top: 2px; }
    .section { margin-bottom: 18px; page-break-inside: avoid; }
    .section-title { font-size: 13px; font-weight: 700; color: ${c.brandPrimary}; margin: 0 0 8px 0; padding-bottom: 4px; border-bottom: 1px solid ${c.borderSubtle}; }
    table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
    th { background: ${c.bgSubtle}; color: ${c.textSecondary}; text-align: left; padding: 7px 8px; font-weight: 600; border-bottom: 1px solid ${c.borderSubtle}; }
    td { padding: 6px 8px; border-bottom: 1px solid ${c.borderSubtle}; vertical-align: middle; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .bold { font-weight: 700; }
    .empty { text-align: center; color: ${c.textMuted}; padding: 12px; }
    .pct-cell { width: 118px; white-space: nowrap; }
    .bar-track { display: inline-block; width: 64px; height: 7px; background: ${c.bgSubtle}; border-radius: 999px; overflow: hidden; vertical-align: middle; margin-right: 6px; }
    .bar-fill { height: 100%; border-radius: 999px; }
    .pct-text { font-size: 9.5px; color: ${c.textSecondary}; font-variant-numeric: tabular-nums; }
    .footer { margin-top: 22px; padding-top: 10px; border-top: 1px solid ${c.borderSubtle}; display: flex; justify-content: space-between; font-size: 9.5px; color: ${c.textMuted}; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">FichApp · Reporte deportivo</div>
      <h1 class="title">${escaparHtmlPdf(academia.nombre || 'Academia deportiva')}</h1>
      <p class="subtitle">Temporada de referencia: ${escaparHtmlPdf(tempTexto)}${docFiscal}</p>
    </div>
    <div class="meta">
      <div><strong>Generado:</strong> ${escaparHtmlPdf(generadoTexto)}</div>
      <div><strong>Vigencia médica:</strong> 12 meses desde emisión</div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">Total atletas</div>
      <div class="kpi-value">${escaparHtmlPdf(ind.total_atletas ?? 0)}</div>
      <div class="kpi-sub">${escaparHtmlPdf(ind.activos ?? 0)} activos · ${escaparHtmlPdf(ind.sin_plantel ?? 0)} sin plantel</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Ocupación base</div>
      <div class="kpi-value" style="color:${c.brandInteractive};">${escaparHtmlPdf(ind.total_base ?? 0)}</div>
      <div class="kpi-sub">${escaparHtmlPdf(ind.total_equipos_ocupados ?? 0)} equipos activos</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Refuerzos</div>
      <div class="kpi-value" style="color:${c.info};">${escaparHtmlPdf(ind.total_refuerzos ?? 0)}</div>
      <div class="kpi-sub">${escaparHtmlPdf(ind.total_asignaciones ?? 0)} asignaciones totales</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Salud médica vigente</div>
      <div class="kpi-value" style="color:${Number(ind.cumplimiento_medico_pct ?? 0) >= 80 ? c.success : c.warning};">${escaparHtmlPdf(ind.cumplimiento_medico_pct ?? '0.0')}%</div>
      <div class="kpi-sub">${escaparHtmlPdf(ind.total_alertas_medicas ?? 0)} atletas con alerta</div>
    </div>
  </div>

  <div class="ratios-row">
    <div class="ratio-cell"><div class="ratio-label">Masculino / Femenino</div><div class="ratio-val">${escaparHtmlPdf(genero.masculino?.cantidad ?? 0)} / ${escaparHtmlPdf(genero.femenino?.cantidad ?? 0)}</div></div>
    <div class="ratio-cell"><div class="ratio-label">Act. / Inact. / Ret.</div><div class="ratio-val">${escaparHtmlPdf(estado.activo?.cantidad ?? 0)} / ${escaparHtmlPdf(estado.inactivo?.cantidad ?? 0)} / ${escaparHtmlPdf(estado.retirado?.cantidad ?? 0)}</div></div>
    <div class="ratio-cell"><div class="ratio-label">Sin ficha médica</div><div class="ratio-val" style="color:${c.danger};">${escaparHtmlPdf(med.sin_ficha ?? 0)}</div></div>
    <div class="ratio-cell"><div class="ratio-label">Venc. / Por vencer</div><div class="ratio-val" style="color:${c.warning};">${escaparHtmlPdf(med.vencido ?? 0)} / ${escaparHtmlPdf(med.por_vencer ?? 0)}</div></div>
  </div>

  <div class="section">
    <h2 class="section-title">Distribución por categoría</h2>
    <table>
      <thead><tr><th>Categoría</th><th class="num">Equipos</th><th class="num">Base</th><th class="num">Refuerzos</th><th class="num">Atletas</th><th>%</th></tr></thead>
      <tbody>${filasCat}</tbody>
    </table>
  </div>

  <div class="section">
    <h2 class="section-title">Distribución por modalidad</h2>
    <table>
      <thead><tr><th>Modalidad</th><th class="num">Equipos</th><th class="num">Base</th><th class="num">Refuerzos</th><th class="num">Atletas</th><th class="num">%</th></tr></thead>
      <tbody>${filasMod}</tbody>
    </table>
  </div>

  <div class="section">
    <h2 class="section-title">Ocupación de planteles (base vs refuerzos)</h2>
    <table>
      <thead><tr><th>Equipo</th><th>Categoría</th><th class="num">Técnicos</th><th class="num">Base</th><th class="num">Refuerzos</th><th class="num">Total</th></tr></thead>
      <tbody>${filasPlanteles}</tbody>
    </table>
  </div>

  <div class="section">
    <h2 class="section-title">Alertas de cumplimiento médico</h2>
    <table>
      <thead><tr><th>Atleta</th><th>Equipo</th><th>Estado médico</th><th class="num">Fecha cert.</th><th>Representante</th></tr></thead>
      <tbody>${filasAlertas}</tbody>
    </table>
  </div>

  <div class="footer">
    <span>FichApp · DMR Stack | Todos los derechos reservados.</span>
    <span>Documento generado desde Gestión → Reportes → Deportivo</span>
  </div>
</body>
</html>`;
}

export async function exportarReporteDeportivoPdf(reporte) {
  const html = construirHtmlReporteDeportivo(reporte);
  return emitirPdfHtml(html, 'Compartir reporte deportivo');
}

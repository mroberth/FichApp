import { LIGHT_COLORS } from '../../../shared/theme/tokens';
import {
  formatearFechaHoraVE,
  formatearFechaVE,
} from '../../../shared/utils/dateFormatter';
import { emitirPdfHtml, escaparHtmlPdf } from './emitirPdfHtml';

const ETIQUETAS_ESTADO = {
  asistio: 'Presente',
  no_asistio: 'Falta',
  justificado: 'Justificado',
};

export function construirHtmlReporteAsistencia(reporte) {
  const c = LIGHT_COLORS;
  const academia = reporte?.academia || {};
  const filtros = reporte?.filtros || {};
  const ind = reporte?.indicadores || {};
  const tendencia = reporte?.tendencia || [];
  const porEquipo = reporte?.por_equipo || [];
  const porEntrenador = reporte?.por_entrenador || [];
  const porAtleta = reporte?.por_atleta || [];
  const alertas = reporte?.alertas_ausencias || [];

  const filasTendencia = tendencia.length
    ? tendencia
        .map((t) => `
          <tr>
            <td>${escaparHtmlPdf(t.periodo)}</td>
            <td class="num">${escaparHtmlPdf(t.total_sesiones)}</td>
            <td class="num">${escaparHtmlPdf(t.total_asistio)}</td>
            <td class="num">${escaparHtmlPdf(t.total_no_asistio)}</td>
            <td class="num">${escaparHtmlPdf(t.total_justificado)}</td>
            <td class="num bold" style="color:${Number(t.asistencia_pct) < 75 ? c.danger : c.success};">${escaparHtmlPdf(t.asistencia_pct)}%</td>
          </tr>`)
        .join('')
    : `<tr><td colspan="6" class="empty">Sin sesiones registradas en el período.</td></tr>`;

  const filasEquipo = porEquipo.length
    ? porEquipo
        .map((eq) => {
          const pct = Math.max(0, Math.min(100, Number(eq.asistencia_pct ?? 0)));
          const mod = eq.categoria_modalidad === 'futbol_sala' ? 'Sala' : 'Campo';
          return `
            <tr>
              <td>${escaparHtmlPdf(eq.equipo_nombre)}</td>
              <td>${escaparHtmlPdf(eq.categoria_nombre)} (${mod})</td>
              <td class="num">${escaparHtmlPdf(eq.total_sesiones)}</td>
              <td class="num">${escaparHtmlPdf(eq.total_asistio)} / ${escaparHtmlPdf(eq.total_no_asistio)} / ${escaparHtmlPdf(eq.total_justificado)}</td>
              <td class="pct-cell">
                <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${pct < 75 ? c.danger : c.success};"></div></div>
                <span class="pct-text">${pct.toFixed(1)}%</span>
              </td>
            </tr>`;
        })
        .join('')
    : `<tr><td colspan="5" class="empty">Sin registros por equipo.</td></tr>`;

  const filasEntrenador = porEntrenador.length
    ? porEntrenador
        .map((ent) => `
          <tr>
            <td>${escaparHtmlPdf(`${ent.entrenador_nombre || ''} ${ent.entrenador_apellido || ''}`.trim())}</td>
            <td class="num bold">${escaparHtmlPdf(ent.sesiones_impartidas)}</td>
            <td class="num">${escaparHtmlPdf(ent.equipos_atendidos)}</td>
            <td class="num">${escaparHtmlPdf(ent.total_registros)}</td>
            <td class="num bold">${escaparHtmlPdf(ent.asistencia_pct)}%</td>
          </tr>`)
        .join('')
    : `<tr><td colspan="5" class="empty">Sin sesiones registradas por entrenadores.</td></tr>`;

  const filasAlertas = alertas.length
    ? alertas
        .map((a) => `
          <tr>
            <td>${escaparHtmlPdf(`${a.jugador_nombre || ''} ${a.jugador_apellido || ''}`.trim())}</td>
            <td>${escaparHtmlPdf(a.equipo_nombre || '—')}</td>
            <td>${escaparHtmlPdf(a.representante_nombre ? `${a.representante_nombre}${a.representante_telefono ? ` (${a.representante_telefono})` : ''}` : 'Sin representante')}</td>
            <td class="num bold" style="color:${c.danger};">${escaparHtmlPdf(a.total_no_asistio)}</td>
            <td class="num">${escaparHtmlPdf(a.asistencia_pct)}%</td>
          </tr>`)
        .join('')
    : `<tr><td colspan="5" class="empty">No hay alertas de ausencias recurrentes en el período.</td></tr>`;

  const filasAtletas = porAtleta.length
    ? porAtleta
        .slice(0, 25)
        .map((a) => `
          <tr>
            <td>${escaparHtmlPdf(`${a.jugador_nombre || ''} ${a.jugador_apellido || ''}`.trim())}</td>
            <td>${escaparHtmlPdf(a.equipo_nombre || '—')}</td>
            <td class="num">${escaparHtmlPdf(a.total_asistio)}</td>
            <td class="num">${escaparHtmlPdf(a.total_no_asistio)}</td>
            <td class="num">${escaparHtmlPdf(a.total_justificado)}</td>
            <td class="num bold">${escaparHtmlPdf(a.asistencia_pct)}%</td>
          </tr>`)
        .join('')
    : `<tr><td colspan="6" class="empty">Sin marcas individuales en el período.</td></tr>`;

  const docFiscal = academia.documento_fiscal ? ` · RIF: ${escaparHtmlPdf(academia.documento_fiscal)}` : '';
  const rangoTexto = `${formatearFechaVE(filtros.fecha_desde)} al ${formatearFechaVE(filtros.fecha_hasta)}`;
  const estadoTexto = filtros.estado ? ETIQUETAS_ESTADO[filtros.estado] || filtros.estado : 'Todos';
  const agrupTexto = filtros.agrupacion === 'mensual' ? 'Mensual' : 'Semanal';
  const generadoTexto = formatearFechaHoraVE(reporte?.generado_en || new Date().toISOString());

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Reporte de Asistencia - ${escaparHtmlPdf(academia.nombre || 'FichApp')}</title>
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
      <div class="brand">FichApp · Reporte de asistencia</div>
      <h1 class="title">${escaparHtmlPdf(academia.nombre || 'Academia deportiva')}</h1>
      <p class="subtitle">Período: ${escaparHtmlPdf(rangoTexto)}${docFiscal}</p>
    </div>
    <div class="meta">
      <div><strong>Generado:</strong> ${escaparHtmlPdf(generadoTexto)}</div>
      <div><strong>Agrupación:</strong> ${escaparHtmlPdf(agrupTexto)}</div>
      <div><strong>Estado filtrado:</strong> ${escaparHtmlPdf(estadoTexto)}</div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">Asistencia promedio</div>
      <div class="kpi-value" style="color:${c.success};">${escaparHtmlPdf(ind.asistencia_pct ?? '0.0')}%</div>
      <div class="kpi-sub">${escaparHtmlPdf(ind.total_asistio ?? 0)} presentes</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Faltas registradas</div>
      <div class="kpi-value" style="color:${c.danger};">${escaparHtmlPdf(ind.falta_pct ?? '0.0')}%</div>
      <div class="kpi-sub">${escaparHtmlPdf(ind.total_no_asistio ?? 0)} inasistencias</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Justificadas</div>
      <div class="kpi-value" style="color:${c.warning};">${escaparHtmlPdf(ind.justificado_pct ?? '0.0')}%</div>
      <div class="kpi-sub">${escaparHtmlPdf(ind.total_justificado ?? 0)} justificaciones</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Sesiones impartidas</div>
      <div class="kpi-value" style="color:${c.textPrimary};">${escaparHtmlPdf(ind.total_sesiones ?? 0)}</div>
      <div class="kpi-sub">${escaparHtmlPdf(ind.total_alertas_ausencias ?? 0)} atletas con alerta</div>
    </div>
  </div>

  <div class="section">
    <h2 class="section-title">Tendencia ${escaparHtmlPdf(agrupTexto.toLowerCase())}</h2>
    <table>
      <thead><tr><th>Período</th><th class="num">Sesiones</th><th class="num">Presente</th><th class="num">Falta</th><th class="num">Justif.</th><th class="num">% Asist.</th></tr></thead>
      <tbody>${filasTendencia}</tbody>
    </table>
  </div>

  <div class="section">
    <h2 class="section-title">Asistencia por equipo</h2>
    <table>
      <thead><tr><th>Equipo</th><th>Categoría</th><th class="num">Sesiones</th><th class="num">P / F / J</th><th>% Asistencia</th></tr></thead>
      <tbody>${filasEquipo}</tbody>
    </table>
  </div>

  <div class="section">
    <h2 class="section-title">Sesiones impartidas por entrenador</h2>
    <table>
      <thead><tr><th>Entrenador</th><th class="num">Sesiones</th><th class="num">Equipos</th><th class="num">Marcas</th><th class="num">% Asist.</th></tr></thead>
      <tbody>${filasEntrenador}</tbody>
    </table>
  </div>

  <div class="section">
    <h2 class="section-title">Alertas de ausencias recurrentes</h2>
    <table>
      <thead><tr><th>Atleta</th><th>Equipo</th><th>Representante principal</th><th class="num">Faltas</th><th class="num">% Asist.</th></tr></thead>
      <tbody>${filasAlertas}</tbody>
    </table>
  </div>

  <div class="section">
    <h2 class="section-title">Detalle por atleta (hasta 25)</h2>
    <table>
      <thead><tr><th>Atleta</th><th>Equipo</th><th class="num">Presente</th><th class="num">Falta</th><th class="num">Justif.</th><th class="num">% Asist.</th></tr></thead>
      <tbody>${filasAtletas}</tbody>
    </table>
  </div>

  <div class="footer">
    <span>FichApp · DMR Stack | Todos los derechos reservados.</span>
    <span>Documento generado desde Gestión → Reportes → Asistencia</span>
  </div>
</body>
</html>`;
}

export async function exportarReporteAsistenciaPdf(reporte) {
  const html = construirHtmlReporteAsistencia(reporte);
  return emitirPdfHtml(html, 'Compartir reporte de asistencia');
}

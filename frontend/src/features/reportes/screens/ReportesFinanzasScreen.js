import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  FileText,
  TrendingUp,
} from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { DatePicker } from '../../../shared/components/DatePicker';
import { MetricCard } from '../../../shared/components/MetricCard';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import {
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { formatearFechaVE } from '../../../shared/utils/dateFormatter';
import {
  ETIQUETAS_CATEGORIA_GASTO,
  ETIQUETAS_METODO_PAGO,
  formatearTasa,
  formatearUsd,
  formatearVes,
} from '../../finanzas/validators/finanzasValidator';
import { BarraCarteraView } from '../components/BarraCarteraView';
import { BarrasComparativasView } from '../components/BarrasComparativasView';
import { BarrasHorizontalesView } from '../components/BarrasHorizontalesView';
import { ReporteAsistenciaTab } from '../components/ReporteAsistenciaTab';
import { ReporteDeportivoTab } from '../components/ReporteDeportivoTab';
import { SelectorTabsReporte } from '../components/SelectorTabsReporte';
import { PRESETS_PERIODO, useReporteFinanzas } from '../hooks/useReporteFinanzas';
import { exportarReporteAsistenciaPdf } from '../utils/exportarReporteAsistenciaPdf';
import { exportarReporteDeportivoPdf } from '../utils/exportarReporteDeportivoPdf';
import { exportarReporteFinanzasPdf } from '../utils/exportarReporteFinanzasPdf';

const SUBTITULOS_TAB = {
  finanzas: 'Indicadores financieros y exportación PDF',
  asistencia: 'Asistencia, tendencias y alertas de ausencias',
  deportivo: 'Planteles, modalidades y cumplimiento médico',
};

export function ReportesFinanzasScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const {
    reporte,
    cargando,
    refrescando,
    error,
    recargar,
    preset,
    seleccionarPreset,
    fechaDesde,
    fechaHasta,
    actualizarRangoPersonalizado,
    rangoValido,
  } = useReporteFinanzas({ meses: 6 });

  const [tabActiva, setTabActiva] = useState('finanzas');
  const [estadoAsistencia, setEstadoAsistencia] = useState({ reporte: null, cargando: false });
  const [estadoDeportivo, setEstadoDeportivo] = useState({ reporte: null, cargando: false });
  const [exportando, setExportando] = useState(false);
  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'exito' });

  const onEstadoAsistencia = useCallback((estado) => {
    setEstadoAsistencia(estado);
  }, []);

  const onEstadoDeportivo = useCallback((estado) => {
    setEstadoDeportivo(estado);
  }, []);

  const mostrarToast = (mensaje, variante = 'exito') => {
    setToast({ visible: true, mensaje, variante });
  };

  const reporteActivo =
    tabActiva === 'asistencia'
      ? estadoAsistencia.reporte
      : tabActiva === 'deportivo'
        ? estadoDeportivo.reporte
        : reporte;

  const cargandoActivo =
    tabActiva === 'asistencia'
      ? estadoAsistencia.cargando
      : tabActiva === 'deportivo'
        ? estadoDeportivo.cargando
        : cargando;

  const manejarExportarPdf = async () => {
    if (!reporteActivo || exportando) {
      return;
    }

    setExportando(true);
    try {
      let resultado;
      if (tabActiva === 'asistencia') {
        resultado = await exportarReporteAsistenciaPdf(reporteActivo);
      } else if (tabActiva === 'deportivo') {
        resultado = await exportarReporteDeportivoPdf(reporteActivo);
      } else {
        resultado = await exportarReporteFinanzasPdf(reporteActivo);
      }

      if (resultado.modo === 'web' || resultado.modo === 'impresion') {
        mostrarToast('Vista previa lista para guardar como PDF.', 'info');
      } else if (resultado.compartido) {
        mostrarToast('Reporte exportado en PDF.', 'exito');
      } else {
        mostrarToast('PDF generado correctamente en el dispositivo.', 'exito');
      }
    } catch (err) {
      mostrarToast(
        err?.message || 'No se pudo generar el PDF. Intenta nuevamente.',
        'error'
      );
    } finally {
      setExportando(false);
    }
  };

  const itemsMetodos = useMemo(() => {
    const lista = reporte?.ingresos_por_metodo || [];
    return lista.map((m, idx) => ({
      id: `${m.metodo_pago}-${m.moneda}-${idx}`,
      etiqueta: ETIQUETAS_METODO_PAGO[m.metodo_pago] || m.metodo_pago,
      subtitulo:
        m.moneda === 'VES'
          ? `${m.operaciones} op. · ${formatearVes(m.total_original)}`
          : `${m.operaciones} op. · USD`,
      montoUsd: m.total_usd,
      porcentaje: m.porcentaje,
    }));
  }, [reporte?.ingresos_por_metodo]);

  const itemsCategorias = useMemo(() => {
    const lista = reporte?.egresos_por_categoria || [];
    return lista.map((g, idx) => ({
      id: `${g.categoria}-${idx}`,
      etiqueta: ETIQUETAS_CATEGORIA_GASTO[g.categoria] || g.categoria,
      subtitulo: `${g.operaciones} operaciones`,
      montoUsd: g.total_usd,
      porcentaje: g.porcentaje,
    }));
  }, [reporte?.egresos_por_categoria]);

  const ind = reporte?.indicadores || {};
  const tasa = reporte?.tasa_bcv_vigente || null;
  const morosidad = reporte?.top_morosidad || [];
  const flujoNegativo = Number(ind.flujo_neto_usd ?? 0) < 0;

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        titulo="Reportes"
        subtitulo={SUBTITULOS_TAB[tabActiva]}
        onVolver={() => router.navigate('/(app)/gestion')}
        accionDerecha={
          <Button
            titulo="PDF"
            variante="primario"
            anchoCompleto={false}
            cargando={exportando}
            deshabilitado={!reporteActivo || cargandoActivo}
            onPress={manejarExportarPdf}
            iconoIzquierdo={
              <Download size={16} strokeWidth={1.75} color={colors.textOnPrimary} />
            }
            style={styles.botonHeaderPdf}
          />
        }
      >
        <SelectorTabsReporte tabActiva={tabActiva} onCambiarTab={setTabActiva} />
      </ScreenHeader>

      {tabActiva === 'asistencia' ? (
        <ReporteAsistenciaTab onEstadoExportacion={onEstadoAsistencia} />
      ) : tabActiva === 'deportivo' ? (
        <ReporteDeportivoTab onEstadoExportacion={onEstadoDeportivo} />
      ) : (
        <ScrollView
        contentContainerStyle={styles.contenido}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={recargar}
            tintColor={colors.brandInteractive}
            colors={[colors.brandInteractive]}
          />
        }
      >
        {/* Selector de período */}
        <View style={styles.bloqueFiltros}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filaPresets}
          >
            {PRESETS_PERIODO.map((item) => {
              const activo = preset === item.valor;
              return (
                <Pressable
                  key={item.valor}
                  onPress={() => seleccionarPreset(item.valor)}
                  accessibilityRole="button"
                  style={[
                    styles.pildoraPeriodo,
                    {
                      backgroundColor: activo ? colors.brandPrimarySoft : colors.bgSurface,
                      borderColor: activo ? colors.brandInteractive : colors.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      TYPOGRAPHY.caption,
                      { color: activo ? colors.brandInteractive : colors.textSecondary },
                    ]}
                  >
                    {item.etiqueta}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {preset === 'personalizado' ? (
            <View style={styles.filaFechas}>
              <View style={styles.mitad}>
                <DatePicker
                  etiqueta="Desde"
                  valor={fechaDesde}
                  fechaMaxima={fechaHasta}
                  onSeleccionar={(iso) => actualizarRangoPersonalizado(iso, fechaHasta)}
                  tituloModal="Fecha inicial"
                />
              </View>
              <View style={styles.mitad}>
                <DatePicker
                  etiqueta="Hasta"
                  valor={fechaHasta}
                  fechaMinima={fechaDesde}
                  onSeleccionar={(iso) => actualizarRangoPersonalizado(fechaDesde, iso)}
                  tituloModal="Fecha final"
                />
              </View>
            </View>
          ) : null}

          <View style={styles.filaContextoPeriodo}>
            <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
              Período: {formatearFechaVE(fechaDesde)} al {formatearFechaVE(fechaHasta)}
            </Text>
            {tasa ? (
              <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}>
                BCV {formatearTasa(tasa.valor_tasa)}
              </Text>
            ) : null}
          </View>
        </View>

        {!rangoValido ? (
          <StateView
            estado="error"
            compacto
            titulo="Rango de fechas inválido"
            mensaje="La fecha inicial no puede ser posterior a la fecha final."
          />
        ) : cargando ? (
          <StateView
            estado="loading"
            varianteCarga="dashboard"
            titulo="Calculando reporte financiero..."
          />
        ) : error ? (
          <StateView
            estado="error"
            titulo="No se pudo generar el reporte"
            mensaje={error?.message || 'Verifica tu conexión e intenta nuevamente.'}
            textoAccion="Reintentar"
            onAccion={recargar}
          />
        ) : (
          <>
            {/* KPIs principales 2x2 */}
            <View style={styles.seccion}>
              <View style={styles.filaKpi}>
                <MetricCard
                  etiqueta="Recaudado"
                  valor={formatearUsd(ind.ingresos_usd)}
                  subtitulo={`${ind.total_pagos ?? 0} pagos confirmados`}
                  estado="exito"
                  icono={<ArrowDownLeft size={16} strokeWidth={1.75} color={colors.success} />}
                />
                <MetricCard
                  etiqueta="Egresos"
                  valor={formatearUsd(ind.egresos_usd)}
                  subtitulo={`${ind.total_gastos ?? 0} gastos activos`}
                  estado="peligro"
                  icono={<ArrowUpRight size={16} strokeWidth={1.75} color={colors.danger} />}
                />
              </View>

              <View style={styles.filaKpi}>
                <MetricCard
                  etiqueta="Flujo neto"
                  valor={formatearUsd(ind.flujo_neto_usd)}
                  subtitulo={`Margen: ${ind.margen_neto_pct ?? '0.0'}%`}
                  estado={flujoNegativo ? 'peligro' : 'neutro'}
                  icono={<TrendingUp size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
                />
                <MetricCard
                  etiqueta="Por cobrar"
                  valor={formatearUsd(ind.cartera_pendiente_usd)}
                  subtitulo={
                    ind.cartera_pendiente_ves
                      ? formatearVes(ind.cartera_pendiente_ves)
                      : `${ind.atletas_morosos ?? 0} atletas en mora`
                  }
                  estado={Number(ind.cartera_pendiente_usd ?? 0) > 0 ? 'advertencia' : 'neutro'}
                  icono={<FileText size={16} strokeWidth={1.75} color={colors.warning} />}
                />
              </View>
            </View>

            {/* Indicadores operativos clave */}
            <View
              style={[
                styles.tarjeta,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.filaIndicadores}>
                <View style={styles.indicadorItem}>
                  <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                    Tasa de cobranza
                  </Text>
                  <Text style={[TYPOGRAPHY.sectionTitle, TABULAR_NUMS, { color: colors.textPrimary }]}>
                    {ind.tasa_cobranza_pct ?? '0.0'}%
                  </Text>
                </View>
                <View style={[styles.separadorVertical, { backgroundColor: colors.borderSubtle }]} />
                <View style={styles.indicadorItem}>
                  <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                    Saldo a favor
                  </Text>
                  <Text style={[TYPOGRAPHY.sectionTitle, TABULAR_NUMS, { color: colors.textPrimary }]}>
                    {formatearUsd(ind.saldo_favor_total_usd)}
                  </Text>
                </View>
                <View style={[styles.separadorVertical, { backgroundColor: colors.borderSubtle }]} />
                <View style={styles.indicadorItem}>
                  <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                    Pronto-pago
                  </Text>
                  <Text style={[TYPOGRAPHY.sectionTitle, TABULAR_NUMS, { color: colors.textPrimary }]}>
                    {ind.pronto_pago_conseguidos ?? 0}
                  </Text>
                </View>
              </View>
            </View>

            {/* Gráfico 1: Evolución mensual (6 meses) */}
            <View
              style={[
                styles.tarjeta,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.cabeceraBloque}>
                <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                  Evolución mensual
                </Text>
                <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
                  Últimos 6 meses en USD
                </Text>
              </View>
              <BarrasComparativasView datos={reporte?.evolucion_mensual || []} />
            </View>

            {/* Gráfico 2: Composición de cartera */}
            <View
              style={[
                styles.tarjeta,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.cabeceraBloque}>
                <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                  Estado de cartera
                </Text>
                <Badge
                  etiqueta={`${ind.atletas_morosos ?? 0} en mora`}
                  variante={(ind.atletas_morosos ?? 0) > 0 ? 'peligro' : 'exito'}
                />
              </View>
              <BarraCarteraView composicion={reporte?.composicion_cartera} />
            </View>

            {/* Gráfico 3: Ingresos por método de pago */}
            <View
              style={[
                styles.tarjeta,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.cabeceraBloque}>
                <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                  Ingresos por método
                </Text>
                <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}>
                  {formatearUsd(ind.ingresos_usd)}
                </Text>
              </View>
              <BarrasHorizontalesView
                items={itemsMetodos}
                colorBarra={colors.brandInteractive}
                textoVacio="No hay pagos confirmados en este período."
              />
            </View>

            {/* Gráfico 4: Egresos por categoría */}
            <View
              style={[
                styles.tarjeta,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.cabeceraBloque}>
                <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                  Egresos por categoría
                </Text>
                <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}>
                  {formatearUsd(ind.egresos_usd)}
                </Text>
              </View>
              <BarrasHorizontalesView
                items={itemsCategorias}
                colorBarra={colors.danger}
                textoVacio="No hay gastos operativos en este período."
              />
            </View>

            {/* Top saldos pendientes / morosidad */}
            <View
              style={[
                styles.tarjeta,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.cabeceraBloque}>
                <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                  Atletas con mayor saldo
                </Text>
                <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
                  Top 10
                </Text>
              </View>

              {morosidad.length === 0 ? (
                <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
                  No existen atletas con deuda pendiente al corte.
                </Text>
              ) : (
                <View style={styles.listaMorosidad}>
                  {morosidad.map((item, index) => {
                    const tieneVencido = Number(item.saldo_vencido_usd ?? 0) > 0;
                    return (
                      <View
                        key={item.id_jugador}
                        style={[
                          styles.filaMorosidad,
                          index < morosidad.length - 1 && {
                            borderBottomWidth: 1,
                            borderBottomColor: colors.borderSubtle,
                          },
                        ]}
                      >
                        <View style={styles.morosidadTextos}>
                          <Text
                            style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}
                            numberOfLines={1}
                          >
                            {item.jugador_nombre} {item.jugador_apellido}
                          </Text>
                          <Text
                            style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}
                            numberOfLines={1}
                          >
                            {item.representante_nombre
                              ? `${item.representante_nombre}${item.representante_telefono ? ` · ${item.representante_telefono}` : ''}`
                              : 'Sin representante principal'}
                          </Text>
                          <Text
                            style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}
                          >
                            {item.obligaciones_abiertas} obl. · Venc. {formatearFechaVE(item.vencimiento_mas_antiguo)}
                          </Text>
                        </View>
                        <View style={styles.morosidadMonto}>
                          <Text
                            style={[
                              TYPOGRAPHY.label,
                              TABULAR_NUMS,
                              { color: tieneVencido ? colors.danger : colors.textPrimary },
                            ]}
                          >
                            {formatearUsd(item.saldo_pendiente_usd)}
                          </Text>
                          {tieneVencido ? (
                            <Badge
                              etiqueta={`${item.obligaciones_vencidas} venc.`}
                              variante="peligro"
                            />
                          ) : (
                            <Badge etiqueta="Pend." variante="info" />
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>
      )}

      <Toast
        visible={toast.visible}
        mensaje={toast.mensaje}
        variante={toast.variante}
        onCerrar={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
  },
  botonHeaderPdf: {
    minHeight: 38,
    paddingHorizontal: SPACING.md,
  },
  filaTabs: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  tabActiva: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  contenido: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.base,
    paddingBottom: 130,
    gap: SPACING.base,
  },
  bloqueFiltros: {
    gap: SPACING.sm,
  },
  filaPresets: {
    gap: SPACING.sm,
    paddingVertical: 2,
  },
  pildoraPeriodo: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  filaFechas: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  mitad: {
    flex: 1,
  },
  filaContextoPeriodo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  seccion: {
    gap: SPACING.md,
  },
  filaKpi: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  tarjeta: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.base,
    gap: SPACING.md,
  },
  cabeceraBloque: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  filaIndicadores: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  indicadorItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  separadorVertical: {
    width: 1,
    height: 32,
  },
  listaMorosidad: {
    gap: SPACING.xs,
  },
  filaMorosidad: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  morosidadTextos: {
    flex: 1,
    gap: 2,
  },
  morosidadMonto: {
    alignItems: 'flex-end',
    gap: SPACING.xs,
  },
});

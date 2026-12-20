import React, { useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Filter,
  UserX,
} from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { DatePicker } from '../../../shared/components/DatePicker';
import { MetricCard } from '../../../shared/components/MetricCard';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import {
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { formatearFechaVE } from '../../../shared/utils/dateFormatter';
import { useCatalogosReportes } from '../hooks/useCatalogosReportes';
import {
  OPCIONES_ESTADO_ASISTENCIA,
  useReporteAsistencia,
} from '../hooks/useReporteAsistencia';
import { PRESETS_PERIODO } from '../hooks/useReporteFinanzas';
import { BarraApiladaView } from './BarraApiladaView';
import { BarrasAsistenciaTendenciaView } from './BarrasAsistenciaTendenciaView';

export function ReporteAsistenciaTab({ onEstadoExportacion }) {
  const { colors } = useTheme();
  const [mostrarFiltros, setMostrarFiltros] = useState(false);

  const catalogos = useCatalogosReportes();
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
    idTemporada,
    setIdTemporada,
    idCategoria,
    setIdCategoria,
    idEquipo,
    setIdEquipo,
    idEntrenador,
    setIdEntrenador,
    estado,
    setEstado,
    agrupacion,
    setAgrupacion,
    limpiarFiltros,
    rangoValido,
    filtrosActivosCount,
  } = useReporteAsistencia();

  useEffect(() => {
    onEstadoExportacion?.({ reporte, cargando });
  }, [reporte, cargando, onEstadoExportacion]);

  const ind = reporte?.indicadores || {};
  const porEquipo = reporte?.por_equipo || [];
  const porEntrenador = reporte?.por_entrenador || [];
  const porAtleta = reporte?.por_atleta || [];
  const alertas = reporte?.alertas_ausencias || [];

  const segmentosDistribucion = [
    {
      id: 'asistio',
      etiqueta: 'Presente',
      cantidad: ind.total_asistio ?? 0,
      subtitulo: `${ind.asistencia_pct ?? '0.0'}%`,
      color: colors.success,
    },
    {
      id: 'no_asistio',
      etiqueta: 'Falta',
      cantidad: ind.total_no_asistio ?? 0,
      subtitulo: `${ind.falta_pct ?? '0.0'}%`,
      color: colors.danger,
    },
    {
      id: 'justificado',
      etiqueta: 'Justificado',
      cantidad: ind.total_justificado ?? 0,
      subtitulo: `${ind.justificado_pct ?? '0.0'}%`,
      color: colors.warning,
    },
  ];

  return (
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
      {/* Filtros de fecha y avanzados */}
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
                  styles.pildora,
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
          <View style={styles.filaDos}>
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

        <View style={styles.filaBarraFiltros}>
          <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
            {formatearFechaVE(fechaDesde)} al {formatearFechaVE(fechaHasta)}
          </Text>
          <Pressable
            onPress={() => setMostrarFiltros((prev) => !prev)}
            accessibilityRole="button"
            style={[
              styles.botonFiltros,
              {
                backgroundColor:
                  mostrarFiltros || filtrosActivosCount > 0
                    ? colors.brandPrimarySoft
                    : colors.bgSurface,
                borderColor:
                  mostrarFiltros || filtrosActivosCount > 0
                    ? colors.brandInteractive
                    : colors.borderSubtle,
              },
            ]}
          >
            <Filter
              size={14}
              strokeWidth={1.75}
              color={
                mostrarFiltros || filtrosActivosCount > 0
                  ? colors.brandInteractive
                  : colors.textSecondary
              }
            />
            <Text
              style={[
                TYPOGRAPHY.caption,
                {
                  color:
                    mostrarFiltros || filtrosActivosCount > 0
                      ? colors.brandInteractive
                      : colors.textSecondary,
                },
              ]}
            >
              Filtros{filtrosActivosCount > 0 ? ` (${filtrosActivosCount})` : ''}
            </Text>
          </Pressable>
        </View>

        {mostrarFiltros ? (
          <View
            style={[
              styles.panelFiltros,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <Select
              etiqueta="Temporada"
              valor={idTemporada}
              opciones={catalogos.opcionesTemporada}
              onSeleccionar={setIdTemporada}
              tituloModal="Filtrar por temporada"
            />
            <View style={styles.filaDos}>
              <View style={styles.mitad}>
                <Select
                  etiqueta="Categoría"
                  valor={idCategoria}
                  opciones={catalogos.opcionesCategoria}
                  onSeleccionar={setIdCategoria}
                  tituloModal="Filtrar por categoría"
                />
              </View>
              <View style={styles.mitad}>
                <Select
                  etiqueta="Equipo"
                  valor={idEquipo}
                  opciones={catalogos.opcionesEquipo}
                  onSeleccionar={setIdEquipo}
                  tituloModal="Filtrar por equipo"
                  buscable
                />
              </View>
            </View>
            <View style={styles.filaDos}>
              <View style={styles.mitad}>
                <Select
                  etiqueta="Entrenador"
                  valor={idEntrenador}
                  opciones={catalogos.opcionesEntrenador}
                  onSeleccionar={setIdEntrenador}
                  tituloModal="Filtrar por entrenador"
                  buscable
                />
              </View>
              <View style={styles.mitad}>
                <Select
                  etiqueta="Estado"
                  valor={estado}
                  opciones={OPCIONES_ESTADO_ASISTENCIA}
                  onSeleccionar={setEstado}
                  tituloModal="Filtrar por estado"
                />
              </View>
            </View>
            <Button
              titulo="Limpiar filtros"
              variante="fantasma"
              onPress={limpiarFiltros}
            />
          </View>
        ) : null}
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
          titulo="Calculando reporte de asistencia..."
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
          {/* KPIs 2x2 */}
          <View style={styles.seccion}>
            <View style={styles.filaDos}>
              <MetricCard
                etiqueta="Asistencia"
                valor={`${ind.asistencia_pct ?? '0.0'}%`}
                subtitulo={`${ind.total_asistio ?? 0} presentes`}
                estado="exito"
                icono={<CheckCircle2 size={16} strokeWidth={1.75} color={colors.success} />}
              />
              <MetricCard
                etiqueta="Faltas"
                valor={`${ind.falta_pct ?? '0.0'}%`}
                subtitulo={`${ind.total_no_asistio ?? 0} inasistencias`}
                estado={Number(ind.total_no_asistio ?? 0) > 0 ? 'peligro' : 'neutro'}
                icono={<UserX size={16} strokeWidth={1.75} color={colors.danger} />}
              />
            </View>
            <View style={styles.filaDos}>
              <MetricCard
                etiqueta="Sesiones"
                valor={String(ind.total_sesiones ?? 0)}
                subtitulo={`${ind.total_registros ?? 0} marcas totales`}
                icono={<CalendarDays size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
              />
              <MetricCard
                etiqueta="Alertas"
                valor={String(ind.total_alertas_ausencias ?? 0)}
                subtitulo="Ausencias recurrentes"
                estado={Number(ind.total_alertas_ausencias ?? 0) > 0 ? 'advertencia' : 'neutro'}
                icono={<AlertTriangle size={16} strokeWidth={1.75} color={colors.warning} />}
              />
            </View>
          </View>

          {/* Distribución general */}
          <View style={[styles.tarjeta, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <View style={styles.cabeceraBloque}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Distribución general
              </Text>
              <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                {ind.atletas_evaluados ?? 0} atletas
              </Text>
            </View>
            <BarraApiladaView
              segmentos={segmentosDistribucion}
              textoVacio="Sin marcas de asistencia en este período."
            />
          </View>

          {/* Tendencia semanal / mensual */}
          <View style={[styles.tarjeta, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <View style={styles.cabeceraBloque}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Tendencia de asistencia
              </Text>
              <View style={styles.grupoToggle}>
                {['semanal', 'mensual'].map((op) => {
                  const activo = agrupacion === op;
                  return (
                    <Pressable
                      key={op}
                      onPress={() => setAgrupacion(op)}
                      accessibilityRole="button"
                      style={[
                        styles.chipToggle,
                        {
                          backgroundColor: activo ? colors.brandPrimarySoft : colors.bgSubtle,
                          borderColor: activo ? colors.brandInteractive : colors.borderSubtle,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          TYPOGRAPHY.badge,
                          { color: activo ? colors.brandInteractive : colors.textSecondary },
                        ]}
                      >
                        {op === 'semanal' ? 'Sem.' : 'Mes'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <BarrasAsistenciaTendenciaView datos={reporte?.tendencia || []} />
          </View>

          {/* Por equipo */}
          <View style={[styles.tarjeta, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <View style={styles.cabeceraBloque}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Asistencia por equipo
              </Text>
              <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                {porEquipo.length} equipos
              </Text>
            </View>
            {porEquipo.length === 0 ? (
              <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
                No hay sesiones por equipo en este período.
              </Text>
            ) : (
              <View style={styles.listaFilas}>
                {porEquipo.map((eq, idx) => {
                  const pct = Math.max(0, Math.min(100, Number(eq.asistencia_pct ?? 0)));
                  const colorBarra = pct < 75 ? colors.danger : pct < 85 ? colors.warning : colors.success;
                  return (
                    <View
                      key={eq.id_equipo}
                      style={[
                        styles.filaItem,
                        idx < porEquipo.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: colors.borderSubtle,
                        },
                      ]}
                    >
                      <View style={styles.filaCabecera}>
                        <View style={styles.textosFlex}>
                          <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                            {eq.equipo_nombre}
                          </Text>
                          <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}>
                            {eq.categoria_nombre} · {eq.total_sesiones} sesiones · {eq.total_asistio}/{eq.total_no_asistio}/{eq.total_justificado}
                          </Text>
                        </View>
                        <Text style={[TYPOGRAPHY.label, TABULAR_NUMS, { color: colorBarra }]}>
                          {eq.asistencia_pct}%
                        </Text>
                      </View>
                      <View style={[styles.pista, { backgroundColor: colors.bgSubtle }]}>
                        <View style={[styles.relleno, { width: `${pct}%`, backgroundColor: colorBarra }]} />
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Sesiones impartidas por entrenador */}
          <View style={[styles.tarjeta, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <View style={styles.cabeceraBloque}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Sesiones por entrenador
              </Text>
              <ClipboardCheck size={16} strokeWidth={1.75} color={colors.brandInteractive} />
            </View>
            {porEntrenador.length === 0 ? (
              <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
                Sin sesiones impartidas en el rango seleccionado.
              </Text>
            ) : (
              <View style={styles.listaFilas}>
                {porEntrenador.map((ent, idx) => (
                  <View
                    key={ent.id_entrenador}
                    style={[
                      styles.filaSimple,
                      idx < porEntrenador.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <View style={styles.textosFlex}>
                      <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                        {ent.entrenador_nombre} {ent.entrenador_apellido}
                      </Text>
                      <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}>
                        {ent.equipos_atendidos} equipos · {ent.total_registros} marcas
                      </Text>
                    </View>
                    <View style={styles.derCol}>
                      <Badge etiqueta={`${ent.sesiones_impartidas} ses.`} variante="marca" />
                      <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                        {ent.asistencia_pct}% asist.
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Alertas de ausencias recurrentes */}
          <View style={[styles.tarjeta, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <View style={styles.cabeceraBloque}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Alertas de ausencias
              </Text>
              <Badge
                etiqueta={`${alertas.length} atletas`}
                variante={alertas.length > 0 ? 'peligro' : 'exito'}
              />
            </View>
            {alertas.length === 0 ? (
              <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
                No se detectaron atletas con ausencias recurrentes en este período.
              </Text>
            ) : (
              <View style={styles.listaFilas}>
                {alertas.map((a, idx) => (
                  <View
                    key={a.id_jugador}
                    style={[
                      styles.filaSimple,
                      idx < alertas.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <View style={styles.textosFlex}>
                      <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                        {a.jugador_nombre} {a.jugador_apellido}
                      </Text>
                      <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]} numberOfLines={1}>
                        {a.equipo_nombre || 'Sin equipo'} · {a.representante_nombre || 'Sin representante'}
                      </Text>
                      {a.ultima_falta ? (
                        <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                          Última falta: {formatearFechaVE(a.ultima_falta)}
                        </Text>
                      ) : null}
                    </View>
                    <View style={styles.derCol}>
                      <Badge etiqueta={`${a.total_no_asistio} faltas`} variante="peligro" />
                      <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.danger }]}>
                        {a.asistencia_pct}% asist.
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Resumen por atleta */}
          <View style={[styles.tarjeta, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <View style={styles.cabeceraBloque}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Resumen por atleta
              </Text>
              <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                {porAtleta.length} mostrados
              </Text>
            </View>
            {porAtleta.length === 0 ? (
              <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
                Sin marcas individuales en el período seleccionado.
              </Text>
            ) : (
              <View style={styles.listaFilas}>
                {porAtleta.slice(0, 15).map((a, idx, arr) => (
                  <View
                    key={`atl-${a.id_jugador}`}
                    style={[
                      styles.filaSimple,
                      idx < arr.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <View style={styles.textosFlex}>
                      <Text style={[TYPOGRAPHY.bodyMedium, { color: colors.textPrimary }]} numberOfLines={1}>
                        {a.jugador_nombre} {a.jugador_apellido}
                      </Text>
                      <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                        {a.total_asistio} P · {a.total_no_asistio} F · {a.total_justificado} J
                      </Text>
                    </View>
                    <Text
                      style={[
                        TYPOGRAPHY.label,
                        TABULAR_NUMS,
                        { color: Number(a.asistencia_pct) < 75 ? colors.danger : colors.success },
                      ]}
                    >
                      {a.asistencia_pct}%
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
  pildora: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  filaBarraFiltros: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  botonFiltros: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  panelFiltros: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.base,
    gap: SPACING.md,
  },
  filaDos: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  mitad: {
    flex: 1,
  },
  seccion: {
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
  grupoToggle: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  chipToggle: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  listaFilas: {
    gap: SPACING.xs,
  },
  filaItem: {
    paddingVertical: SPACING.sm + 2,
    gap: SPACING.xs + 2,
  },
  filaCabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  filaSimple: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  textosFlex: {
    flex: 1,
    gap: 2,
  },
  derCol: {
    alignItems: 'flex-end',
    gap: SPACING.xs,
  },
  pista: {
    height: 8,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  relleno: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
});

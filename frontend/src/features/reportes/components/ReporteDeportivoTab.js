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
  Filter,
  HeartPulse,
  ShieldCheck,
  Users,
  UserPlus,
} from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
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
  OPCIONES_ESTADO_ATLETA_REPORTE,
  OPCIONES_ESTADO_MEDICO_REPORTE,
  OPCIONES_MODALIDAD_REPORTE,
  useReporteDeportivo,
} from '../hooks/useReporteDeportivo';
import { BarraApiladaView } from './BarraApiladaView';

const ETIQUETA_MEDICO = {
  vigente: 'Vigente',
  por_vencer: 'Por vencer',
  vencido: 'Vencido',
  sin_certificado: 'Sin cert.',
  sin_ficha: 'Sin ficha',
};

const VARIANTE_MEDICO = {
  vigente: 'exito',
  por_vencer: 'advertencia',
  vencido: 'peligro',
  sin_certificado: 'advertencia',
  sin_ficha: 'peligro',
};

export function ReporteDeportivoTab({ onEstadoExportacion }) {
  const { colors } = useTheme();
  const [mostrarFiltros, setMostrarFiltros] = useState(false);

  const catalogos = useCatalogosReportes();
  const {
    reporte,
    cargando,
    refrescando,
    error,
    recargar,
    idTemporada,
    setIdTemporada,
    idCategoria,
    setIdCategoria,
    modalidad,
    setModalidad,
    idEquipo,
    setIdEquipo,
    estadoAtleta,
    setEstadoAtleta,
    estadoMedico,
    setEstadoMedico,
    limpiarFiltros,
    filtrosActivosCount,
  } = useReporteDeportivo();

  useEffect(() => {
    onEstadoExportacion?.({ reporte, cargando });
  }, [reporte, cargando, onEstadoExportacion]);

  const ind = reporte?.indicadores || {};
  const temp = reporte?.temporada_referencia || null;
  const porCategoria = reporte?.por_categoria || [];
  const porModalidad = reporte?.por_modalidad || [];
  const planteles = reporte?.ocupacion_planteles || [];
  const med = reporte?.cumplimiento_medico || {};
  const alertasMedicas = reporte?.alertas_medicas || [];
  const genero = reporte?.por_genero || {};
  const estado = reporte?.por_estado || {};

  const segmentosGenero = [
    {
      id: 'M',
      etiqueta: 'Masculino',
      cantidad: genero.masculino?.cantidad ?? 0,
      subtitulo: `${genero.masculino?.porcentaje ?? '0.0'}%`,
      color: colors.brandInteractive,
    },
    {
      id: 'F',
      etiqueta: 'Femenino',
      cantidad: genero.femenino?.cantidad ?? 0,
      subtitulo: `${genero.femenino?.porcentaje ?? '0.0'}%`,
      color: colors.brandPrimary,
    },
  ];

  const segmentosEstado = [
    {
      id: 'activo',
      etiqueta: 'Activos',
      cantidad: estado.activo?.cantidad ?? 0,
      subtitulo: `${estado.activo?.porcentaje ?? '0.0'}%`,
      color: colors.success,
    },
    {
      id: 'inactivo',
      etiqueta: 'Inactivos',
      cantidad: estado.inactivo?.cantidad ?? 0,
      subtitulo: `${estado.inactivo?.porcentaje ?? '0.0'}%`,
      color: colors.warning,
    },
    {
      id: 'retirado',
      etiqueta: 'Retirados',
      cantidad: estado.retirado?.cantidad ?? 0,
      subtitulo: `${estado.retirado?.porcentaje ?? '0.0'}%`,
      color: colors.danger,
    },
  ];

  const segmentosMedicos = [
    { id: 'vigente', etiqueta: 'Vigente', cantidad: med.vigente ?? 0, color: colors.success },
    { id: 'por_vencer', etiqueta: 'Por vencer', cantidad: med.por_vencer ?? 0, color: colors.warning },
    { id: 'vencido', etiqueta: 'Vencido', cantidad: med.vencido ?? 0, color: colors.danger },
    { id: 'sin_ficha', etiqueta: 'Sin ficha', cantidad: (med.sin_ficha ?? 0) + (med.sin_certificado ?? 0), subtitulo: `${med.sin_ficha ?? 0} sin ficha · ${med.sin_certificado ?? 0} sin cert.`, color: colors.info },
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
      {/* Barra de contexto + filtros combinables */}
      <View style={styles.bloqueFiltros}>
        <View style={styles.filaBarraFiltros}>
          <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]} numberOfLines={1}>
            {temp ? temp.nombre : 'Todas las temporadas'}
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
            <View style={styles.filaDos}>
              <View style={styles.mitad}>
                <Select
                  etiqueta="Temporada"
                  valor={idTemporada}
                  opciones={catalogos.opcionesTemporada}
                  onSeleccionar={setIdTemporada}
                  tituloModal="Filtrar por temporada"
                />
              </View>
              <View style={styles.mitad}>
                <Select
                  etiqueta="Modalidad"
                  valor={modalidad}
                  opciones={OPCIONES_MODALIDAD_REPORTE}
                  onSeleccionar={setModalidad}
                  tituloModal="Filtrar por modalidad"
                />
              </View>
            </View>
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
                  etiqueta="Estado atleta"
                  valor={estadoAtleta}
                  opciones={OPCIONES_ESTADO_ATLETA_REPORTE}
                  onSeleccionar={setEstadoAtleta}
                  tituloModal="Estado del atleta"
                />
              </View>
              <View style={styles.mitad}>
                <Select
                  etiqueta="Estado médico"
                  valor={estadoMedico}
                  opciones={OPCIONES_ESTADO_MEDICO_REPORTE}
                  onSeleccionar={setEstadoMedico}
                  tituloModal="Estado médico"
                />
              </View>
            </View>
            <Button titulo="Limpiar filtros" variante="fantasma" onPress={limpiarFiltros} />
          </View>
        ) : null}
      </View>

      {cargando ? (
        <StateView
          estado="loading"
          varianteCarga="dashboard"
          titulo="Calculando reporte deportivo..."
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
                etiqueta="Total atletas"
                valor={String(ind.total_atletas ?? 0)}
                subtitulo={`${ind.activos ?? 0} activos · ${ind.sin_plantel ?? 0} sin plantel`}
                icono={<Users size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
              />
              <MetricCard
                etiqueta="Base / Ref."
                valor={`${ind.total_base ?? 0} / ${ind.total_refuerzos ?? 0}`}
                subtitulo={`${ind.total_equipos_ocupados ?? 0} equipos ocupados`}
                icono={<UserPlus size={16} strokeWidth={1.75} color={colors.info} />}
              />
            </View>
            <View style={styles.filaDos}>
              <MetricCard
                etiqueta="Salud vigente"
                valor={`${ind.cumplimiento_medico_pct ?? '0.0'}%`}
                subtitulo={`${med.vigente ?? 0} certificados al día`}
                estado={Number(ind.cumplimiento_medico_pct ?? 0) >= 80 ? 'exito' : 'advertencia'}
                icono={<ShieldCheck size={16} strokeWidth={1.75} color={colors.success} />}
              />
              <MetricCard
                etiqueta="Alertas médicas"
                valor={String(ind.total_alertas_medicas ?? 0)}
                subtitulo="Sin ficha, venc. o por vencer"
                estado={Number(ind.total_alertas_medicas ?? 0) > 0 ? 'peligro' : 'neutro'}
                icono={<HeartPulse size={16} strokeWidth={1.75} color={colors.danger} />}
              />
            </View>
          </View>

          {/* Distribución por género */}
          <View style={[styles.tarjeta, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
              Distribución por género
            </Text>
            <BarraApiladaView
              segmentos={segmentosGenero}
              textoVacio="No hay atletas registrados con los filtros actuales."
            />
          </View>

          {/* Distribución por estado */}
          <View style={[styles.tarjeta, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
              Estado de atletas
            </Text>
            <BarraApiladaView
              segmentos={segmentosEstado}
              textoVacio="No hay atletas registrados con los filtros actuales."
            />
          </View>

          {/* Distribución por categoría */}
          <View style={[styles.tarjeta, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <View style={styles.cabeceraBloque}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Atletas por categoría
              </Text>
              <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                {porCategoria.length} categorías
              </Text>
            </View>
            {porCategoria.length === 0 ? (
              <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
                Sin asignaciones por categoría para los filtros seleccionados.
              </Text>
            ) : (
              <View style={styles.listaFilas}>
                {porCategoria.map((cat, idx) => {
                  const pct = Math.max(0, Math.min(100, Number(cat.porcentaje ?? 0)));
                  const mod = cat.modalidad === 'futbol_sala' ? 'Sala' : 'Campo';
                  return (
                    <View
                      key={cat.id_categoria}
                      style={[
                        styles.filaItem,
                        idx < porCategoria.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: colors.borderSubtle,
                        },
                      ]}
                    >
                      <View style={styles.filaCabecera}>
                        <View style={styles.textosFlex}>
                          <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                            {cat.categoria_nombre}
                          </Text>
                          <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}>
                            {mod} · {cat.total_equipos} eq. · Base {cat.total_base} / Ref. {cat.total_refuerzos}
                          </Text>
                        </View>
                        <Text style={[TYPOGRAPHY.label, TABULAR_NUMS, { color: colors.textPrimary }]}>
                          {cat.total_atletas} ({cat.porcentaje}%)
                        </Text>
                      </View>
                      <View style={[styles.pista, { backgroundColor: colors.bgSubtle }]}>
                        <View
                          style={[
                            styles.relleno,
                            { width: `${pct > 0 ? Math.max(3, pct) : 0}%`, backgroundColor: colors.brandInteractive },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Distribución por modalidad */}
          <View style={[styles.tarjeta, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
              Por modalidad
            </Text>
            {porModalidad.length === 0 ? (
              <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
                Sin atletas asignados por modalidad.
              </Text>
            ) : (
              <BarraApiladaView
                segmentos={porModalidad.map((m) => ({
                  id: m.modalidad,
                  etiqueta: m.modalidad === 'futbol_sala' ? 'Fútbol sala' : 'Fútbol campo',
                  cantidad: m.total_atletas,
                  subtitulo: `${m.total_equipos} eq. · ${m.porcentaje}%`,
                  color: m.modalidad === 'futbol_sala' ? colors.brandPrimary : colors.brandInteractive,
                }))}
              />
            )}
          </View>

          {/* Ocupación de planteles: Base vs Refuerzos */}
          <View style={[styles.tarjeta, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <View style={styles.cabeceraBloque}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Ocupación de planteles
              </Text>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
                Base vs refuerzos
              </Text>
            </View>
            {planteles.length === 0 ? (
              <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
                No hay planteles conformados en la temporada seleccionada.
              </Text>
            ) : (
              <View style={styles.listaFilas}>
                {planteles.map((eq, idx) => {
                  const totalEq = Math.max(1, Number(eq.total_base) + Number(eq.total_refuerzos));
                  return (
                    <View
                      key={eq.id_equipo}
                      style={[
                        styles.filaItem,
                        idx < planteles.length - 1 && {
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
                            {eq.categoria_nombre} · {eq.total_entrenadores} téc. · Base {eq.total_base} · Ref. {eq.total_refuerzos}
                          </Text>
                        </View>
                        <Text style={[TYPOGRAPHY.label, TABULAR_NUMS, { color: colors.textPrimary }]}>
                          {eq.total_atletas}
                        </Text>
                      </View>
                      <View style={[styles.pistaApilada, { backgroundColor: colors.bgSubtle }]}>
                        {eq.total_base > 0 ? (
                          <View
                            style={{
                              flex: Number(eq.total_base) / totalEq,
                              height: '100%',
                              backgroundColor: colors.brandInteractive,
                            }}
                          />
                        ) : null}
                        {eq.total_refuerzos > 0 ? (
                          <View
                            style={{
                              flex: Number(eq.total_refuerzos) / totalEq,
                              height: '100%',
                              backgroundColor: colors.brandPrimary,
                            }}
                          />
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Cumplimiento de ficha médica */}
          <View style={[styles.tarjeta, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <View style={styles.cabeceraBloque}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Cumplimiento médico
              </Text>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
                Vigencia 12 meses
              </Text>
            </View>
            <BarraApiladaView
              segmentos={segmentosMedicos}
              textoVacio="No hay atletas para evaluar cumplimiento médico."
            />
          </View>

          {/* Alertas médicas */}
          <View style={[styles.tarjeta, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <View style={styles.cabeceraBloque}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Alertas médicas
              </Text>
              <Badge
                etiqueta={`${alertasMedicas.length} pendientes`}
                variante={alertasMedicas.length > 0 ? 'peligro' : 'exito'}
              />
            </View>
            {alertasMedicas.length === 0 ? (
              <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
                Todos los atletas filtrados tienen su ficha y certificado al día.
              </Text>
            ) : (
              <View style={styles.listaFilas}>
                {alertasMedicas.map((a, idx) => (
                  <View
                    key={a.id_jugador}
                    style={[
                      styles.filaSimple,
                      idx < alertasMedicas.length - 1 && {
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
                        {a.equipo_nombre || 'Sin asignar'} · {a.representante_nombre || 'Sin representante'}
                      </Text>
                      {a.fecha_certificado_medico ? (
                        <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                          Certificado: {formatearFechaVE(a.fecha_certificado_medico)}
                        </Text>
                      ) : null}
                    </View>
                    <Badge
                      etiqueta={ETIQUETA_MEDICO[a.estado_medico] || a.estado_medico}
                      variante={VARIANTE_MEDICO[a.estado_medico] || 'advertencia'}
                    />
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
  pista: {
    height: 8,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  relleno: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  pistaApilada: {
    height: 10,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
  },
});

import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CheckCheck,
  ClipboardCheck,
  Cloud,
  CloudOff,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { DataCard } from '../../../shared/components/DataCard';
import { DatePicker } from '../../../shared/components/DatePicker';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import { useTourPantalla } from '../../../shared/components/tour/TourContext';
import { TourHelpButton } from '../../../shared/components/tour/TourHelpButton';
import {
  RADIUS,
  SHADOWS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { FilaAtletaAsistencia } from '../components/FilaAtletaAsistencia';
import { MetadatosSesionModal } from '../components/MetadatosSesionModal';
import { useAsistenciaCancha } from '../hooks/useAsistenciaCancha';
import { GUIA_ASISTENCIA, TOUR_ASISTENCIA_ID } from '../tour/asistenciaTour';

const BADGE_SYNC = {
  sincronizado: { etiqueta: 'Sincronizado', variante: 'exito' },
  pendiente: { etiqueta: 'Pendiente', variante: 'advertencia' },
  error: { etiqueta: 'Con error', variante: 'peligro' },
};

export function AsistenciaScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    equipos,
    idEquipoActivo,
    setIdEquipoActivo,
    fecha,
    setFecha,
    plantel,
    marcas,
    metadatos,
    setMetadatos,
    estadoSesionActual,
    ultimoErrorSesion,
    conteosActuales,
    historial,
    pendientesCount,
    enLinea,
    cargandoEquipos,
    cargandoPlantel,
    guardando,
    sincronizando,
    toast,
    cerrarToast,
    marcarAtleta,
    actualizarObservacionAtleta,
    marcarTodosPresentes,
    guardarPaseDeLista,
    sincronizarPendientes,
    recargar,
    abrirSesionDesdeHistorial,
  } = useAsistenciaCancha();

  const [subTab, setSubTab] = useState('pase'); // 'pase' | 'historial'
  const [modalMetaVisible, setModalMetaVisible] = useState(false);
  const [atletaNota, setAtletaNota] = useState(null);
  const [textoNota, setTextoNota] = useState('');

  const { lanzarTourManual } = useTourPantalla({
    idTour: TOUR_ASISTENCIA_ID,
    titulo: GUIA_ASISTENCIA.titulo,
    subtitulo: GUIA_ASISTENCIA.subtitulo,
    items: GUIA_ASISTENCIA.items,
    activo: !cargandoEquipos && equipos.length > 0 && subTab === 'pase',
    autoIniciar: true,
  });

  const opcionesEquipos = useMemo(
    () =>
      equipos.map((eq) => ({
        valor: String(eq.id_equipo || eq.id),
        etiqueta: eq.nombre,
        descripcion: [eq.categoria_nombre, `${eq.total_jugadores ?? 0} atletas`]
          .filter(Boolean)
          .join(' · '),
      })),
    [equipos]
  );

  const abrirModalNota = (jugador) => {
    const idJ = String(jugador.id_jugador || jugador.id);
    setAtletaNota(jugador);
    setTextoNota(marcas[idJ]?.observaciones || '');
  };

  const guardarNotaAtleta = () => {
    if (!atletaNota) {
      return;
    }
    const idJ = String(atletaNota.id_jugador || atletaNota.id);
    actualizarObservacionAtleta(idJ, textoNota.trim());
    setAtletaNota(null);
    setTextoNota('');
  };

  const barraInferiorBottom = Math.max(insets.bottom, SPACING.sm) + 76;

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        indicadorMarca
        titulo="Asistencia"
        subtitulo={enLinea ? 'En línea · Sincronización activa' : 'Modo sin conexión (SQLite local)'}
        accionDerecha={
          <View style={styles.accionesCabecera}>
            <TourHelpButton
              variante="compact"
              onPress={lanzarTourManual}
              accessibilityLabel="Guía de asistencia"
            />
            {pendientesCount > 0 ? (
              <Pressable
                onPress={() => sincronizarPendientes({ silencioso: false })}
                disabled={sincronizando || !enLinea}
                accessibilityRole="button"
                accessibilityLabel="Sincronizar sesiones pendientes"
                style={[
                  styles.botonSync,
                  {
                    backgroundColor: colors.warningBg,
                    borderColor: colors.warningBorder,
                    opacity: !enLinea ? 0.6 : 1,
                  },
                ]}
              >
                <RefreshCw size={14} strokeWidth={2} color={colors.warning} />
                <Text style={[TYPOGRAPHY.badge, TABULAR_NUMS, { color: colors.warning }]}>
                  {sincronizando ? 'Enviando...' : `Sync (${pendientesCount})`}
                </Text>
              </Pressable>
            ) : (
              <View
                style={[
                  styles.indicadorRed,
                  {
                    backgroundColor: enLinea ? colors.successBg : colors.warningBg,
                    borderColor: enLinea ? colors.successBorder : colors.warningBorder,
                  },
                ]}
              >
                {enLinea ? (
                  <Cloud size={15} strokeWidth={1.75} color={colors.success} />
                ) : (
                  <CloudOff size={15} strokeWidth={1.75} color={colors.warning} />
                )}
              </View>
            )}
          </View>
        }
      >
        <View
          style={[
            styles.barraSubTabs,
            {
              backgroundColor: colors.bgSubtle,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          {[
            { id: 'pase', etiqueta: 'Pase de lista' },
            {
              id: 'historial',
              etiqueta:
                pendientesCount > 0 ? `Historial (${pendientesCount} pend.)` : 'Historial',
            },
          ].map((tab) => {
            const activo = subTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setSubTab(tab.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: activo }}
                style={[
                  styles.subTab,
                  activo && {
                    backgroundColor: colors.bgSurface,
                    borderColor: colors.borderSubtle,
                    borderWidth: 1,
                  },
                ]}
              >
                <Text
                  style={[
                    TYPOGRAPHY.label,
                    {
                      color: activo ? colors.brandInteractive : colors.textSecondary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {tab.etiqueta}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScreenHeader>

      {cargandoEquipos ? (
        <StateView estado="loading" titulo="Cargando tus equipos..." />
      ) : equipos.length === 0 ? (
        <View style={styles.estadoCentrado}>
          <StateView
            estado="empty"
            titulo="Sin equipos asignados"
            mensaje={
              enLinea
                ? 'Cuando el administrador te asigne a un equipo, podrás pasar lista aquí.'
                : 'No hay equipos guardados en caché local. Conéctate una vez para descargar tu plantel.'
            }
            icono={<ClipboardCheck size={24} strokeWidth={1.75} color={colors.brandInteractive} />}
          />
        </View>
      ) : subTab === 'pase' ? (
        <>
          <View
            style={[
              styles.barraContexto,
              {
                backgroundColor: colors.bgSurface,
                borderBottomColor: colors.borderSubtle,
              },
            ]}
          >
            <View style={styles.filaSelectores}>
              <View style={styles.colEquipo}>
                <Select
                  valor={idEquipoActivo}
                  opciones={opcionesEquipos}
                  onSeleccionar={setIdEquipoActivo}
                  placeholder="Equipo"
                  tituloModal="Seleccionar equipo"
                />
              </View>
              <View style={styles.colFecha}>
                <DatePicker
                  valor={fecha}
                  onSeleccionar={setFecha}
                  placeholder="Fecha"
                  tituloModal="Fecha de práctica"
                />
              </View>
            </View>

            <View style={styles.filaUtilidades}>
              <Pressable
                onPress={marcarTodosPresentes}
                disabled={plantel.length === 0}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.chipAccion,
                  {
                    backgroundColor: colors.brandPrimarySoft,
                    borderColor: colors.borderSubtle,
                    opacity: plantel.length === 0 ? 0.4 : pressed ? 0.8 : 1,
                  },
                ]}
              >
                <CheckCheck size={15} strokeWidth={1.75} color={colors.brandInteractive} />
                <Text style={[TYPOGRAPHY.caption, { color: colors.brandInteractive }]}>
                  Todos presentes
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setModalMetaVisible(true)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.chipAccion,
                  {
                    backgroundColor: colors.bgSubtle,
                    borderColor: colors.borderSubtle,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <SlidersHorizontal size={15} strokeWidth={1.75} color={colors.textSecondary} />
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  {metadatos.lugar || metadatos.horaInicio ? 'Datos listos' : 'Lugar / hora'}
                </Text>
              </Pressable>

              {estadoSesionActual !== 'nueva' ? (
                <Badge
                  etiqueta={
                    BADGE_SYNC[estadoSesionActual]?.etiqueta || estadoSesionActual
                  }
                  variante={BADGE_SYNC[estadoSesionActual]?.variante || 'neutro'}
                />
              ) : null}
            </View>

            {ultimoErrorSesion ? (
              <Text style={[TYPOGRAPHY.caption, { color: colors.danger }]}>
                Error de sincronización: {ultimoErrorSesion}
              </Text>
            ) : null}
          </View>

          {cargandoPlantel ? (
            <StateView estado="loading" titulo="Cargando plantel..." />
          ) : (
            <FlatList
              data={plantel}
              keyExtractor={(item) => String(item.id_jugador || item.id)}
              contentContainerStyle={styles.listaPase}
              refreshControl={
                <RefreshControl
                  refreshing={cargandoPlantel}
                  onRefresh={recargar}
                  colors={[colors.brandInteractive]}
                />
              }
              ListEmptyComponent={
                <StateView
                  estado="empty"
                  titulo="Plantel sin atletas"
                  mensaje="Este equipo aún no tiene atletas asignados en la temporada actual."
                />
              }
              renderItem={({ item }) => {
                const idJ = String(item.id_jugador || item.id);
                return (
                  <FilaAtletaAsistencia
                    jugador={item}
                    estadoActual={marcas[idJ]?.estado_asistencia || ''}
                    observacion={marcas[idJ]?.observaciones || ''}
                    onMarcar={marcarAtleta}
                    onAbrirNota={abrirModalNota}
                  />
                );
              }}
            />
          )}

          {plantel.length > 0 ? (
            <View
              style={[
                styles.barraResumenFija,
                SHADOWS.floating,
                {
                  bottom: barraInferiorBottom,
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.filaConteos}>
                <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.success }]}>
                  Presentes: {conteosActuales.asistio}
                </Text>
                <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.danger }]}>
                  Faltas: {conteosActuales.noAsistio}
                </Text>
                <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.warning }]}>
                  Justif.: {conteosActuales.justificado}
                </Text>
                <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                  {conteosActuales.marcados}/{conteosActuales.totalPlantel}
                </Text>
              </View>

              <Button
                titulo={
                  enLinea ? 'Guardar y sincronizar' : 'Guardar en dispositivo (offline)'
                }
                variante="primario"
                cargando={guardando || sincronizando}
                deshabilitado={conteosActuales.marcados === 0}
                onPress={guardarPaseDeLista}
              />
            </View>
          ) : null}
        </>
      ) : (
        <FlatList
          data={historial}
          keyExtractor={(item) => `${item.id_equipo}-${item.fecha}-${item.id}`}
          contentContainerStyle={styles.listaHistorial}
          refreshControl={
            <RefreshControl
              refreshing={sincronizando}
              onRefresh={recargar}
              colors={[colors.brandInteractive]}
            />
          }
          ListEmptyComponent={
            <StateView
              estado="empty"
              titulo="Sin sesiones registradas"
              mensaje="Las prácticas guardadas en línea o sin conexión aparecerán aquí."
            />
          }
          renderItem={({ item }) => {
            const badge = BADGE_SYNC[item.estado_sync] || BADGE_SYNC.sincronizado;
            return (
              <DataCard
                titulo={item.equipo_nombre || 'Equipo'}
                subtitulo={[
                  item.fecha,
                  item.hora_inicio ? String(item.hora_inicio).slice(0, 5) : null,
                  item.lugar || null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                badgeEtiqueta={badge.etiqueta}
                badgeVariante={badge.variante}
                datosClave={[
                  {
                    id: 'presentes',
                    etiqueta: 'Presentes',
                    valor: `${item.total_asistio ?? 0}/${item.total_registros ?? 0}`,
                  },
                  {
                    id: 'ausentes',
                    etiqueta: 'Faltas / Justif.',
                    valor: `${item.total_no_asistio ?? 0} / ${item.total_justificado ?? 0}`,
                  },
                ]}
                acciones={[
                  {
                    id: 'abrir',
                    etiqueta: 'Abrir pase de lista',
                    variante: 'primario',
                    onPress: () => {
                      abrirSesionDesdeHistorial(item);
                      setSubTab('pase');
                    },
                  },
                ]}
              />
            );
          }}
        />
      )}

      <MetadatosSesionModal
        visible={modalMetaVisible}
        metadatos={metadatos}
        onGuardar={setMetadatos}
        onCerrar={() => setModalMetaVisible(false)}
      />

      <FormModal
        visible={Boolean(atletaNota)}
        titulo="Observación del atleta"
        subtitulo={
          atletaNota ? `${atletaNota.nombre || ''} ${atletaNota.apellido || ''}`.trim() : ''
        }
        textoGuardar="Guardar nota"
        onGuardar={guardarNotaAtleta}
        onCerrar={() => setAtletaNota(null)}
      >
        <Input
          etiqueta="Observación (opcional)"
          valor={textoNota}
          onChangeText={setTextoNota}
          placeholder="Ej. Molestia en tobillo derecho / permiso escolar"
          regla="Máximo 300 caracteres."
          maxLength={300}
          multiline
          mostrarContador
        />
      </FormModal>

      <Toast
        visible={toast.visible}
        mensaje={toast.mensaje}
        variante={toast.variante}
        onCerrar={cerrarToast}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
  },
  accionesCabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  botonSync: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  indicadorRed: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barraSubTabs: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: 4,
  },
  subTab: {
    flex: 1,
    minHeight: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.sm,
  },
  estadoCentrado: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: 110,
  },
  barraContexto: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    gap: SPACING.sm + 2,
  },
  filaSelectores: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  colEquipo: {
    flex: 1.25,
  },
  colFecha: {
    flex: 1,
  },
  filaUtilidades: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  chipAccion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    minHeight: 34,
  },
  listaPase: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: 230,
    gap: SPACING.sm + 2,
  },
  listaHistorial: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: 130,
    gap: SPACING.md,
  },
  barraResumenFija: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.sm + 2,
  },
  filaConteos: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
});

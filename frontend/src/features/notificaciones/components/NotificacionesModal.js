import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCheck,
  ChevronRight,
  Info,
  X,
} from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { HelpBottomSheet } from '../../../shared/components/HelpBottomSheet';
import { StateView } from '../../../shared/components/StateView';
import { TourHelpButton } from '../../../shared/components/tour/TourHelpButton';
import {
  RADIUS,
  SHADOWS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { GUIA_NOTIFICACIONES } from '../tour/notificacionesTour';

const ETIQUETAS_DOMINIO = {
  finanzas: 'Finanzas',
  deportivo: 'Deportivo',
  asistencia: 'Asistencia',
  estructura: 'Estructura',
  backoffice: 'Backoffice',
};

const VARIANTE_BADGE_NIVEL = {
  peligro: 'peligro',
  advertencia: 'advertencia',
  info: 'info',
};

export function NotificacionesModal({
  visible = false,
  items = [],
  totalNoLeidas = 0,
  cargando = false,
  refrescando = false,
  error = null,
  onRecargar,
  onMarcarLeida,
  onMarcarTodas,
  onCerrar,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [mostrandoGuia, setMostrandoGuia] = useState(false);

  if (!visible) {
    return null;
  }

  const cerrarTodo = () => {
    setMostrandoGuia(false);
    if (typeof onCerrar === 'function') {
      onCerrar();
    }
  };

  const manejarPresionarItem = (item) => {
    if (typeof onMarcarLeida === 'function') {
      onMarcarLeida(item.id);
    }
    cerrarTodo();

    if (!item.ruta) {
      return;
    }

    if (item.parametros && Object.keys(item.parametros).length > 0) {
      router.navigate({
        pathname: item.ruta,
        params: item.parametros,
      });
      return;
    }

    router.navigate(item.ruta);
  };

  const obtenerEstiloNivel = (nivel) => {
    switch (nivel) {
      case 'peligro':
        return {
          fondo: colors.dangerBg,
          color: colors.danger,
          Icono: AlertCircle,
        };
      case 'advertencia':
        return {
          fondo: colors.warningBg,
          color: colors.warning,
          Icono: AlertTriangle,
        };
      case 'info':
      default:
        return {
          fondo: colors.infoBg,
          color: colors.info,
          Icono: Info,
        };
    }
  };

  const subtitulo = cargando
    ? 'Actualizando alertas...'
    : totalNoLeidas > 0
      ? `${totalNoLeidas} sin leer`
      : items.length > 0
        ? 'Todas leídas'
        : 'Sin pendientes';

  return (
    <>
      <Modal
        visible={visible && !mostrandoGuia}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={cerrarTodo}
      >
        <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
          <Pressable
            style={styles.areaCierre}
            onPress={cerrarTodo}
            accessibilityRole="button"
            accessibilityLabel="Cerrar notificaciones"
          />

          <View
            style={[
              styles.sheet,
              SHADOWS.floating,
              {
                backgroundColor: colors.bgSurface,
                borderColor: colors.borderSubtle,
                paddingBottom: Math.max(insets.bottom, SPACING.base) + SPACING.sm,
              },
            ]}
          >
            <View style={styles.handleContenedor}>
              <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />
            </View>

            <View style={[styles.cabecera, { borderBottomColor: colors.borderSubtle }]}>
              <View style={[styles.iconoCabecera, { backgroundColor: colors.brandPrimarySoft }]}>
                <Bell size={20} strokeWidth={1.75} color={colors.brandInteractive} />
              </View>

              <View style={styles.textosCabecera}>
                <Text style={[TYPOGRAPHY.h2, { color: colors.textPrimary }]} numberOfLines={1}>
                  Notificaciones
                </Text>
                <Text
                  style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {subtitulo}
                </Text>
              </View>

              <TourHelpButton
                variante="compact"
                onPress={() => setMostrandoGuia(true)}
                accessibilityLabel="Ayuda de notificaciones"
              />

              <Pressable
                onPress={cerrarTodo}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                style={[styles.botonCerrar, { backgroundColor: colors.bgSubtle }]}
              >
                <X size={18} strokeWidth={1.75} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.lista}
              showsVerticalScrollIndicator={false}
              refreshControl={
                typeof onRecargar === 'function' ? (
                  <RefreshControl
                    refreshing={refrescando}
                    onRefresh={onRecargar}
                    tintColor={colors.brandInteractive}
                    colors={[colors.brandInteractive]}
                  />
                ) : undefined
              }
            >
              {cargando ? (
                <StateView
                  estado="loading"
                  compacto
                  varianteCarga="lista"
                  titulo="Consultando alertas..."
                />
              ) : error && items.length === 0 ? (
                <StateView
                  estado="error"
                  compacto
                  titulo="No se pudieron cargar las notificaciones"
                  mensaje={
                    error?.mensaje ||
                    error?.message ||
                    'Verifica tu conexión e intenta nuevamente.'
                  }
                  textoAccion="Reintentar"
                  onAccion={onRecargar}
                />
              ) : items.length === 0 ? (
                <StateView
                  estado="empty"
                  compacto
                  titulo="Todo al día"
                  mensaje="No tienes alertas pendientes en este momento. Desliza hacia abajo para actualizar."
                />
              ) : (
                items.map((item, indice) => {
                  const estilo = obtenerEstiloNivel(item.nivel);
                  const Icono = estilo.Icono;
                  const esUltima = indice === items.length - 1;
                  const etiquetaDominio = ETIQUETAS_DOMINIO[item.dominio] || item.dominio;
                  const varianteBadge = VARIANTE_BADGE_NIVEL[item.nivel] || 'neutro';

                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => manejarPresionarItem(item)}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.titulo}. ${item.leida ? 'Leída' : 'Sin leer'}`}
                      style={({ pressed }) => [
                        styles.fila,
                        !esUltima && {
                          borderBottomWidth: 1,
                          borderBottomColor: colors.borderSubtle,
                        },
                        pressed && { backgroundColor: colors.bgSubtle },
                      ]}
                    >
                      <View style={[styles.iconoItem, { backgroundColor: estilo.fondo }]}>
                        <Icono size={18} strokeWidth={1.75} color={estilo.color} />
                      </View>

                      <View style={styles.textosItem}>
                        <View style={styles.filaTitulo}>
                          {!item.leida ? (
                            <View
                              style={[
                                styles.puntoNoLeida,
                                { backgroundColor: colors.brandInteractive },
                              ]}
                            />
                          ) : null}
                          <Text
                            style={[
                              TYPOGRAPHY.cardTitle,
                              styles.tituloItem,
                              {
                                color: item.leida ? colors.textSecondary : colors.textPrimary,
                              },
                            ]}
                            numberOfLines={2}
                          >
                            {item.titulo}
                          </Text>
                        </View>

                        <Text
                          style={[
                            TYPOGRAPHY.caption,
                            TABULAR_NUMS,
                            { color: item.leida ? colors.textMuted : colors.textSecondary },
                          ]}
                        >
                          {item.descripcion}
                        </Text>

                        <View style={styles.filaBadges}>
                          <Badge etiqueta={etiquetaDominio} variante="neutro" />
                          {typeof item.contador === 'number' && item.contador > 0 ? (
                            <Badge
                              etiqueta={String(item.contador)}
                              variante={varianteBadge}
                            />
                          ) : null}
                          {item.origen === 'local' ? (
                            <Badge etiqueta="Local" variante="marca" />
                          ) : null}
                        </View>
                      </View>

                      <ChevronRight
                        size={18}
                        strokeWidth={1.75}
                        color={colors.textMuted}
                      />
                    </Pressable>
                  );
                })
              )}
            </ScrollView>

            <View style={[styles.pie, { borderTopColor: colors.borderSubtle }]}>
              {items.length > 0 ? (
                <Button
                  titulo="Marcar todas como leídas"
                  variante="secundario"
                  deshabilitado={totalNoLeidas === 0}
                  iconoIzquierdo={
                    <CheckCheck
                      size={16}
                      strokeWidth={1.75}
                      color={totalNoLeidas === 0 ? colors.textMuted : colors.textPrimary}
                    />
                  }
                  onPress={onMarcarTodas}
                  style={styles.botonPie}
                />
              ) : null}
              <Button
                titulo="Cerrar"
                variante="primario"
                onPress={cerrarTodo}
                style={styles.botonPie}
              />
            </View>
          </View>
        </View>
      </Modal>

      <HelpBottomSheet
        visible={visible && mostrandoGuia}
        titulo={GUIA_NOTIFICACIONES.titulo}
        subtitulo={GUIA_NOTIFICACIONES.subtitulo}
        items={GUIA_NOTIFICACIONES.items}
        notaPie="Toca cualquier alerta en la lista para ir directo a su pantalla."
        textoCerrar="Volver a notificaciones"
        onCerrar={() => setMostrandoGuia(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  areaCierre: {
    flex: 1,
  },
  sheet: {
    maxHeight: '84%',
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: 'hidden',
  },
  handleContenedor: {
    alignItems: 'center',
    paddingTop: SPACING.sm + 2,
    paddingBottom: SPACING.xs,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: RADIUS.full,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md + 2,
    borderBottomWidth: 1,
  },
  iconoCabecera: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textosCabecera: {
    flex: 1,
    gap: 2,
  },
  botonCerrar: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexGrow: 0,
  },
  lista: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.md + 2,
    paddingHorizontal: SPACING.xs,
    borderRadius: RADIUS.sm,
  },
  iconoItem: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  textosItem: {
    flex: 1,
    gap: SPACING.xs,
  },
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
  },
  puntoNoLeida: {
    width: 7,
    height: 7,
    borderRadius: RADIUS.full,
  },
  tituloItem: {
    flex: 1,
  },
  filaBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs + 2,
    marginTop: 2,
  },
  pie: {
    flexDirection: 'column',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
  },
  botonPie: {
    width: '100%',
  },
});

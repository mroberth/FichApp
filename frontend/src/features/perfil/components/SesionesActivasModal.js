import React, { useEffect, useState } from 'react';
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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Globe,
  LogOut,
  MonitorSmartphone,
  Smartphone,
  X,
} from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { ConfirmBottomSheet } from '../../../shared/components/ConfirmBottomSheet';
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
import { formatearFechaHoraVE } from '../../../shared/utils/dateFormatter';
import { authService } from '../../auth/services/authService';
import { GUIA_SESIONES_ACTIVAS } from '../tour/sesionesTour';

const SESIONES_QUERY_KEY = ['auth', 'sesiones'];

export function formatearUserAgent(userAgent) {
  const ua = String(userAgent || '').trim();
  const lower = ua.toLowerCase();

  if (!ua) {
    return { etiqueta: 'Dispositivo no identificado', esMovil: false, esWeb: false };
  }

  if (lower.includes('iphone') || lower.includes('ipad') || lower.includes('darwin') || lower.includes('cfnetwork')) {
    const etiqueta = lower.includes('ipad') ? 'iPad · App / Navegador' : 'iOS · App / iPhone';
    return { etiqueta, esMovil: true, esWeb: false };
  }

  if (lower.includes('okhttp') || lower.includes('expo') || lower.includes('android')) {
    const esNavegadorAndroid =
      lower.includes('mozilla') && lower.includes('chrome') && !lower.includes('expo');
    return {
      etiqueta: esNavegadorAndroid ? 'Android · Navegador web' : 'Android · Expo/App',
      esMovil: true,
      esWeb: esNavegadorAndroid,
    };
  }

  if (lower.includes('edg/')) {
    return { etiqueta: 'Navegador web · Edge', esMovil: false, esWeb: true };
  }
  if (lower.includes('firefox/')) {
    return { etiqueta: 'Navegador web · Firefox', esMovil: false, esWeb: true };
  }
  if (lower.includes('chrome/')) {
    return { etiqueta: 'Navegador web · Chrome', esMovil: false, esWeb: true };
  }
  if (lower.includes('safari/') && !lower.includes('chrome/')) {
    return { etiqueta: 'Navegador web · Safari', esMovil: false, esWeb: true };
  }
  if (lower.includes('mozilla')) {
    return { etiqueta: 'Navegador web', esMovil: false, esWeb: true };
  }
  if (lower.includes('postman')) {
    return { etiqueta: 'Cliente API · Postman', esMovil: false, esWeb: true };
  }

  return { etiqueta: 'Otro dispositivo', esMovil: false, esWeb: false };
}

export function SesionesActivasModal({ visible = false, onCerrar, onNotificar }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [mostrandoGuia, setMostrandoGuia] = useState(false);
  const [sesionACerrar, setSesionACerrar] = useState(null);

  const sesionesQuery = useQuery({
    queryKey: SESIONES_QUERY_KEY,
    queryFn: () => authService.listarSesiones(),
    enabled: Boolean(visible),
    staleTime: 0,
  });

  useEffect(() => {
    if (!visible) {
      setMostrandoGuia(false);
      setSesionACerrar(null);
    }
  }, [visible]);

  const revocarMutation = useMutation({
    mutationFn: (idSesion) => authService.revocarSesion(idSesion),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SESIONES_QUERY_KEY });
      setSesionACerrar(null);
      if (typeof onNotificar === 'function') {
        onNotificar('Sesión remota cerrada correctamente.', 'exito');
      }
    },
    onError: (err) => {
      setSesionACerrar(null);
      if (typeof onNotificar === 'function') {
        onNotificar(
          err?.mensaje || err?.message || 'No se pudo cerrar la sesión seleccionada.',
          'error'
        );
      }
    },
  });

  if (!visible) {
    return null;
  }

  const sesiones = Array.isArray(sesionesQuery.data?.sesiones)
    ? sesionesQuery.data.sesiones
    : [];
  const total = Number(sesionesQuery.data?.total ?? sesiones.length);
  const cargando = sesionesQuery.isLoading && !sesionesQuery.data;
  const refrescando = sesionesQuery.isRefetching && !sesionesQuery.isLoading;

  const mostrarHojaPrincipal = visible && !mostrandoGuia && !sesionACerrar;

  const cerrarTodo = () => {
    if (revocarMutation.isPending) {
      return;
    }
    setMostrandoGuia(false);
    setSesionACerrar(null);
    if (typeof onCerrar === 'function') {
      onCerrar();
    }
  };

  return (
    <>
      <Modal
        visible={mostrarHojaPrincipal}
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
            accessibilityLabel="Cerrar sesiones activas"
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
                <MonitorSmartphone size={20} strokeWidth={1.75} color={colors.brandInteractive} />
              </View>

              <View style={styles.textosCabecera}>
                <Text style={[TYPOGRAPHY.h2, { color: colors.textPrimary }]} numberOfLines={1}>
                  Sesiones activas
                </Text>
                <Text
                  style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {cargando
                    ? 'Consultando accesos...'
                    : total === 1
                      ? '1 dispositivo conectado'
                      : `${total} dispositivos conectados`}
                </Text>
              </View>

              <TourHelpButton
                variante="compact"
                onPress={() => setMostrandoGuia(true)}
                accessibilityLabel="Ayuda de sesiones activas"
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
                <RefreshControl
                  refreshing={refrescando}
                  onRefresh={() => sesionesQuery.refetch()}
                  tintColor={colors.brandInteractive}
                  colors={[colors.brandInteractive]}
                />
              }
            >
              {cargando ? (
                <StateView
                  estado="loading"
                  compacto
                  varianteCarga="lista"
                  titulo="Cargando sesiones activas..."
                />
              ) : sesionesQuery.error && sesiones.length === 0 ? (
                <StateView
                  estado="error"
                  compacto
                  titulo="No se pudieron cargar las sesiones"
                  mensaje={
                    sesionesQuery.error?.mensaje ||
                    sesionesQuery.error?.message ||
                    'Verifica tu conexión e intenta nuevamente.'
                  }
                  textoAccion="Reintentar"
                  onAccion={() => sesionesQuery.refetch()}
                />
              ) : sesiones.length === 0 ? (
                <StateView
                  estado="empty"
                  compacto
                  titulo="Sin sesiones registradas"
                  mensaje="Desliza hacia abajo para actualizar la lista de dispositivos."
                />
              ) : (
                sesiones.map((sesion, indice) => {
                  const infoDisp = formatearUserAgent(sesion.user_agent);
                  const Icono = infoDisp.esMovil
                    ? Smartphone
                    : infoDisp.esWeb
                      ? Globe
                      : MonitorSmartphone;
                  const esUltima = indice === sesiones.length - 1;
                  const fechaActividad = sesion.ultimo_uso_en || sesion.creado_en;
                  const ipTexto = sesion.ip_origen || 'IP no registrada';

                  return (
                    <View
                      key={String(sesion.id)}
                      style={[
                        styles.fila,
                        !esUltima && {
                          borderBottomWidth: 1,
                          borderBottomColor: colors.borderSubtle,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.iconoItem,
                          {
                            backgroundColor: sesion.es_actual
                              ? colors.successBg
                              : colors.brandPrimarySoft,
                          },
                        ]}
                      >
                        <Icono
                          size={18}
                          strokeWidth={1.75}
                          color={sesion.es_actual ? colors.success : colors.brandInteractive}
                        />
                      </View>

                      <View style={styles.textosItem}>
                        <View style={styles.filaTitulo}>
                          <Text
                            style={[TYPOGRAPHY.cardTitle, styles.tituloItem, { color: colors.textPrimary }]}
                            numberOfLines={1}
                          >
                            {infoDisp.etiqueta}
                          </Text>
                        </View>

                        <Text
                          style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}
                          numberOfLines={1}
                        >
                          Último uso: {formatearFechaHoraVE(fechaActividad)}
                        </Text>

                        <View style={styles.filaMeta}>
                          <Text
                            style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}
                            numberOfLines={1}
                          >
                            IP: {ipTexto}
                          </Text>
                          {sesion.es_actual ? (
                            <Badge etiqueta="Este dispositivo" variante="exito" />
                          ) : (
                            <Badge etiqueta="Remota" variante="neutro" />
                          )}
                        </View>
                      </View>

                      {!sesion.es_actual ? (
                        <Button
                          titulo="Cerrar"
                          variante="peligro"
                          anchoCompleto={false}
                          onPress={() => setSesionACerrar({ ...sesion, etiqueta: infoDisp.etiqueta })}
                          iconoIzquierdo={
                            <LogOut size={14} strokeWidth={1.75} color={colors.danger} />
                          }
                          style={styles.botonRevocar}
                        />
                      ) : null}
                    </View>
                  );
                })
              )}
            </ScrollView>

            <View style={[styles.pie, { borderTopColor: colors.borderSubtle }]}>
              <Button titulo="Cerrar" variante="primario" onPress={cerrarTodo} />
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmBottomSheet
        visible={visible && Boolean(sesionACerrar)}
        titulo="Cerrar sesión remota"
        mensaje={`Se revocará el acceso de "${sesionACerrar?.etiqueta || 'este dispositivo'}" (${sesionACerrar?.ip_origen || 'IP no registrada'}). Deberá iniciar sesión nuevamente.`}
        textoConfirmar="Cerrar sesión"
        textoCancelar="Cancelar"
        varianteConfirmar="peligro"
        cargando={revocarMutation.isPending}
        onConfirmar={() => {
          if (sesionACerrar?.id) {
            revocarMutation.mutate(sesionACerrar.id);
          }
        }}
        onCerrar={() => setSesionACerrar(null)}
      />

      <HelpBottomSheet
        visible={visible && mostrandoGuia}
        titulo={GUIA_SESIONES_ACTIVAS.titulo}
        subtitulo={GUIA_SESIONES_ACTIVAS.subtitulo}
        items={GUIA_SESIONES_ACTIVAS.items}
        notaPie="La revocación de sesiones es inmediata y auditable."
        textoCerrar="Volver a sesiones"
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
    gap: SPACING.xs,
  },
  tituloItem: {
    flexShrink: 1,
  },
  filaMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: 2,
  },
  botonRevocar: {
    minHeight: 38,
    paddingHorizontal: SPACING.md,
  },
  pie: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
  },
});

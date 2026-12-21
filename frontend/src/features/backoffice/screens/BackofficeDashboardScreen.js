import React, { useState } from 'react';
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
  AlertTriangle,
  Bell,
  Building2,
  CheckCircle2,
  ChevronRight,
  FileClock,
  LogOut,
  Plus,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { ConfirmBottomSheet } from '../../../shared/components/ConfirmBottomSheet';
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
import { useAuth } from '../../auth/context/AuthContext';
import { NotificacionesModal } from '../../notificaciones/components/NotificacionesModal';
import { useNotificaciones } from '../../notificaciones/hooks/useNotificaciones';
import { useBackofficeResumen } from '../hooks/useBackoffice';
import { BADGE_ESTADO_ACADEMIA } from '../validators/backofficeValidator';

function obtenerSaludoHorario() {
  const hora = new Date().getHours();
  if (hora < 12) {
    return 'Buenos días';
  }
  if (hora < 19) {
    return 'Buenas tardes';
  }
  return 'Buenas noches';
}

export function BackofficeDashboardScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { usuario, cerrarSesion } = useAuth();
  const { totales, academiasRecientes, cargando, refrescando, error, recargar } =
    useBackofficeResumen();
  const notificaciones = useNotificaciones();

  const [mostrarNotificaciones, setMostrarNotificaciones] = useState(false);
  const [mostrarConfirmarSalida, setMostrarConfirmarSalida] = useState(false);
  const [cerrandoSesion, setCerrandoSesion] = useState(false);
  const [toast, setToast] = useState({
    visible: false,
    mensaje: '',
    variante: 'info',
  });

  const nombreCompleto =
    [usuario?.nombre, usuario?.apellido].filter(Boolean).join(' ') || 'Superadministrador';
  const saludoHorario = obtenerSaludoHorario();

  const confirmarSalida = async () => {
    setCerrandoSesion(true);
    try {
      await cerrarSesion();
    } finally {
      setCerrandoSesion(false);
      setMostrarConfirmarSalida(false);
    }
  };

  const recargarTodo = () => {
    recargar();
    notificaciones.recargar();
  };

  const manejarMarcarTodasLeidas = async () => {
    await notificaciones.marcarTodasComoLeidas();
    setToast({
      visible: true,
      mensaje: 'Todas las notificaciones marcadas como leídas.',
      variante: 'exito',
    });
  };

  const alertas = [];
  if ((totales?.academias_sin_admin_activo ?? 0) > 0) {
    alertas.push({
      id: 'sin_admin',
      titulo: `${totales.academias_sin_admin_activo} academia(s) sin administrador activo`,
      descripcion: 'Aprovisiona un administrador para habilitar su operación.',
      ruta: '/(app)/academias',
    });
  }
  if ((totales?.academias_suspendidas ?? 0) > 0) {
    alertas.push({
      id: 'suspendidas',
      titulo: `${totales.academias_suspendidas} academia(s) suspendida(s)`,
      descripcion: 'Revisa el estado de cuentas pausadas en la plataforma.',
      ruta: '/(app)/academias',
    });
  }

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="hero"
        sobretitulo={`${saludoHorario}, ${nombreCompleto}`}
        titulo="FichApp SaaS"
        subtitulo="Backoffice global de academias"
        accionDerecha={
          <View style={styles.accionesHero}>
            <Pressable
              onPress={() => setMostrarNotificaciones(true)}
              accessibilityRole="button"
              accessibilityLabel={
                notificaciones.totalNoLeidas > 0
                  ? `Notificaciones, ${notificaciones.totalNoLeidas} sin leer`
                  : 'Notificaciones'
              }
              style={[styles.botonHeroCircular, { backgroundColor: colors.overlayLight }]}
            >
              <Bell size={18} strokeWidth={1.75} color={colors.textOnHero} />
              {notificaciones.tieneNoLeidas ? (
                <View
                  style={[
                    styles.puntoNotificacion,
                    { backgroundColor: colors.brandAccent },
                  ]}
                />
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => setMostrarConfirmarSalida(true)}
              accessibilityRole="button"
              accessibilityLabel="Cerrar sesión"
              style={[styles.botonHeroCircular, { backgroundColor: colors.overlayLight }]}
            >
              <LogOut size={18} strokeWidth={1.75} color={colors.textOnHero} />
            </Pressable>
          </View>
        }
      >
        <View style={styles.filaPildoraHero}>
          <View style={[styles.pildoraHero, { backgroundColor: colors.overlayLight }]}>
            <ShieldCheck size={14} strokeWidth={1.75} color={colors.brandAccent} />
            <Text style={[TYPOGRAPHY.caption, { color: colors.textOnHero }]}>
              Superadministrador global
            </Text>
          </View>
        </View>
      </ScreenHeader>

      <ScrollView
        contentContainerStyle={styles.contenido}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={recargarTodo}
            colors={[colors.brandInteractive]}
          />
        }
      >
        {cargando ? (
          <StateView
            estado="loading"
            varianteCarga="dashboard"
            titulo="Cargando métricas de la plataforma..."
          />
        ) : error ? (
          <StateView
            estado="error"
            titulo="No se pudo cargar el panel global"
            mensaje={error?.message || 'Verifica tu conexión e intenta de nuevo.'}
            textoAccion="Reintentar"
            onAccion={recargar}
          />
        ) : (
          <>
            <View style={styles.seccion}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Estado de la plataforma
              </Text>

              <View style={styles.filaKpi}>
                <MetricCard
                  etiqueta="Academias activas"
                  valor={String(totales?.academias_activas ?? 0)}
                  subtitulo={`de ${totales?.academias_total ?? 0} registradas`}
                  estado={(totales?.academias_activas ?? 0) > 0 ? 'exito' : 'neutro'}
                  icono={
                    <Building2
                      size={16}
                      strokeWidth={1.75}
                      color={colors.brandInteractive}
                    />
                  }
                  onPress={() => router.navigate('/(app)/academias')}
                />
                <MetricCard
                  etiqueta="Administradores"
                  valor={String(totales?.administradores_activos ?? 0)}
                  subtitulo={`${totales?.entrenadores_activos ?? 0} entrenadores activos`}
                  icono={
                    <ShieldCheck
                      size={16}
                      strokeWidth={1.75}
                      color={colors.brandInteractive}
                    />
                  }
                  onPress={() => router.navigate('/(app)/academias')}
                />
              </View>

              <View style={styles.filaKpi}>
                <MetricCard
                  etiqueta="Atletas activos"
                  valor={String(totales?.jugadores_activos ?? 0)}
                  subtitulo="En todas las academias"
                  icono={
                    <Users size={16} strokeWidth={1.75} color={colors.brandInteractive} />
                  }
                  onPress={() => router.navigate('/(app)/academias')}
                />
                <MetricCard
                  etiqueta="Equipos activos"
                  valor={String(totales?.equipos_activos ?? 0)}
                  subtitulo={`${totales?.usuarios_activos ?? 0} usuarios totales`}
                  icono={
                    <Trophy size={16} strokeWidth={1.75} color={colors.brandInteractive} />
                  }
                  onPress={() => router.navigate('/(app)/academias')}
                />
              </View>
            </View>

            <View style={styles.seccion}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Atención requerida
              </Text>

              <View
                style={[
                  styles.contenedorLista,
                  {
                    backgroundColor: colors.bgSurface,
                    borderColor: colors.borderSubtle,
                  },
                ]}
              >
                {alertas.length === 0 ? (
                  <View style={styles.filaEstadoOk}>
                    <View
                      style={[styles.iconoLista, { backgroundColor: colors.successBg }]}
                    >
                      <CheckCircle2
                        size={18}
                        strokeWidth={1.75}
                        color={colors.success}
                      />
                    </View>
                    <View style={styles.textosLista}>
                      <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                        Plataforma operativa
                      </Text>
                      <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                        Todas las academias activas cuentan con administrador asignado.
                      </Text>
                    </View>
                  </View>
                ) : (
                  alertas.map((alerta, indice) => (
                    <React.Fragment key={alerta.id}>
                      <Pressable
                        onPress={() => router.navigate(alerta.ruta)}
                        accessibilityRole="button"
                        style={({ pressed }) => [
                          styles.filaLista,
                          pressed && { backgroundColor: colors.bgSubtle },
                        ]}
                      >
                        <View
                          style={[
                            styles.iconoLista,
                            { backgroundColor: colors.warningBg },
                          ]}
                        >
                          <AlertTriangle
                            size={18}
                            strokeWidth={1.75}
                            color={colors.warning}
                          />
                        </View>
                        <View style={styles.textosLista}>
                          <Text
                            style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}
                          >
                            {alerta.titulo}
                          </Text>
                          <Text
                            style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}
                          >
                            {alerta.descripcion}
                          </Text>
                        </View>
                        <ChevronRight
                          size={18}
                          strokeWidth={1.75}
                          color={colors.textMuted}
                        />
                      </Pressable>
                      {indice < alertas.length - 1 ? (
                        <View
                          style={[
                            styles.divisor,
                            { backgroundColor: colors.borderSubtle },
                          ]}
                        />
                      ) : null}
                    </React.Fragment>
                  ))
                )}
              </View>
            </View>

            <View style={styles.seccion}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Accesos rápidos
              </Text>

              <View style={styles.filaAccesos}>
                <Pressable
                  onPress={() =>
                    router.navigate({
                      pathname: '/(app)/academias',
                      params: { accion: 'nuevo', ts: String(Date.now()) },
                    })
                  }
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.botonAcceso,
                    {
                      backgroundColor: pressed ? colors.bgSubtle : colors.bgSurface,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconoAcceso,
                      { backgroundColor: colors.brandPrimarySoft },
                    ]}
                  >
                    <Plus
                      size={20}
                      strokeWidth={1.75}
                      color={colors.brandInteractive}
                    />
                  </View>
                  <Text
                    style={[
                      TYPOGRAPHY.label,
                      styles.textoAcceso,
                      { color: colors.textPrimary },
                    ]}
                    numberOfLines={2}
                  >
                    Nueva academia
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => router.navigate('/(app)/academias')}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.botonAcceso,
                    {
                      backgroundColor: pressed ? colors.bgSubtle : colors.bgSurface,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconoAcceso,
                      { backgroundColor: colors.brandPrimarySoft },
                    ]}
                  >
                    <Building2
                      size={20}
                      strokeWidth={1.75}
                      color={colors.brandInteractive}
                    />
                  </View>
                  <Text
                    style={[
                      TYPOGRAPHY.label,
                      styles.textoAcceso,
                      { color: colors.textPrimary },
                    ]}
                    numberOfLines={2}
                  >
                    Directorio
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => router.navigate('/(app)/auditoria-global')}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.botonAcceso,
                    {
                      backgroundColor: pressed ? colors.bgSubtle : colors.bgSurface,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconoAcceso,
                      { backgroundColor: colors.brandPrimarySoft },
                    ]}
                  >
                    <FileClock
                      size={20}
                      strokeWidth={1.75}
                      color={colors.brandInteractive}
                    />
                  </View>
                  <Text
                    style={[
                      TYPOGRAPHY.label,
                      styles.textoAcceso,
                      { color: colors.textPrimary },
                    ]}
                    numberOfLines={2}
                  >
                    Auditoría
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.seccion}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Academias recientes
              </Text>

              {academiasRecientes.length === 0 ? (
                <StateView
                  estado="empty"
                  compacto
                  titulo="Sin academias registradas"
                  mensaje="Crea la primera academia para iniciar el aprovisionamiento SaaS."
                  textoAccion="Crear academia"
                  onAccion={() =>
                    router.navigate({
                      pathname: '/(app)/academias',
                      params: { accion: 'nuevo', ts: String(Date.now()) },
                    })
                  }
                />
              ) : (
                <View
                  style={[
                    styles.contenedorLista,
                    {
                      backgroundColor: colors.bgSurface,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                >
                  {academiasRecientes.map((item, indice) => {
                    const badge = BADGE_ESTADO_ACADEMIA[item.estado] || {
                      etiqueta: item.estado,
                      variante: 'neutro',
                    };
                    return (
                      <React.Fragment key={item.id}>
                        <Pressable
                          onPress={() =>
                            router.navigate({
                              pathname: '/(app)/academia-detalle',
                              params: { id: item.id },
                            })
                          }
                          accessibilityRole="button"
                          style={({ pressed }) => [
                            styles.filaLista,
                            pressed && { backgroundColor: colors.bgSubtle },
                          ]}
                        >
                          <View
                            style={[
                              styles.iconoLista,
                              { backgroundColor: colors.brandPrimarySoft },
                            ]}
                          >
                            <Building2
                              size={18}
                              strokeWidth={1.75}
                              color={colors.brandInteractive}
                            />
                          </View>
                          <View style={styles.textosLista}>
                            <Text
                              style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}
                              numberOfLines={1}
                            >
                              {item.nombre}
                            </Text>
                            <Text
                              style={[
                                TYPOGRAPHY.caption,
                                TABULAR_NUMS,
                                { color: colors.textSecondary },
                              ]}
                              numberOfLines={1}
                            >
                              {item.administradores_activos} admins ·{' '}
                              {item.total_jugadores_activos} atletas
                            </Text>
                          </View>
                          <Badge etiqueta={badge.etiqueta} variante={badge.variante} />
                          <ChevronRight
                            size={18}
                            strokeWidth={1.75}
                            color={colors.textMuted}
                          />
                        </Pressable>
                        {indice < academiasRecientes.length - 1 ? (
                          <View
                            style={[
                              styles.divisor,
                              { backgroundColor: colors.borderSubtle },
                            ]}
                          />
                        ) : null}
                      </React.Fragment>
                    );
                  })}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>

      <NotificacionesModal
        visible={mostrarNotificaciones}
        items={notificaciones.items}
        totalNoLeidas={notificaciones.totalNoLeidas}
        cargando={notificaciones.cargando}
        refrescando={notificaciones.refrescando}
        error={notificaciones.error}
        onRecargar={notificaciones.recargar}
        onMarcarLeida={notificaciones.marcarComoLeida}
        onMarcarTodas={manejarMarcarTodasLeidas}
        onCerrar={() => setMostrarNotificaciones(false)}
      />

      <ConfirmBottomSheet
        visible={mostrarConfirmarSalida}
        titulo="Cerrar sesión"
        mensaje="Se cerrará tu sesión de superadministrador en este dispositivo."
        textoConfirmar="Cerrar sesión"
        textoCancelar="Cancelar"
        varianteConfirmar="peligro"
        cargando={cerrandoSesion}
        onConfirmar={confirmarSalida}
        onCerrar={() => setMostrarConfirmarSalida(false)}
      />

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
  contenido: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 120,
    gap: SPACING.xl,
  },
  accionesHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  botonHeroCircular: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  puntoNotificacion: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
  },
  filaPildoraHero: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pildoraHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
  },
  seccion: {
    gap: SPACING.md,
  },
  filaKpi: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  contenedorLista: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  filaEstadoOk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.base,
  },
  filaLista: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md + 2,
    minHeight: 64,
  },
  iconoLista: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textosLista: {
    flex: 1,
    gap: 2,
  },
  divisor: {
    height: 1,
    marginLeft: 66,
  },
  filaAccesos: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  botonAcceso: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingVertical: SPACING.md + 2,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    minHeight: 96,
  },
  iconoAcceso: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoAcceso: {
    textAlign: 'center',
  },
});

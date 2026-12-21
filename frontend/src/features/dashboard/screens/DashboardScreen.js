import React, { useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Coins,
  CreditCard,
  Info,
  LogOut,
  Shield,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react-native";
import { Badge } from "../../../shared/components/Badge";
import { ConfirmBottomSheet } from "../../../shared/components/ConfirmBottomSheet";
import { MetricCard } from "../../../shared/components/MetricCard";
import { ScreenHeader } from "../../../shared/components/ScreenHeader";
import { StateView } from "../../../shared/components/StateView";
import { Toast } from "../../../shared/components/Toast";
import { useTourPantalla } from "../../../shared/components/tour/TourContext";
import { TourHelpButton } from "../../../shared/components/tour/TourHelpButton";
import {
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from "../../../shared/theme/tokens";
import { useTheme } from "../../../shared/theme/ThemeContext";
import { useAuth } from "../../auth/context/AuthContext";
import { NotificacionesModal } from "../../notificaciones/components/NotificacionesModal";
import { useNotificaciones } from "../../notificaciones/hooks/useNotificaciones";
import { useDashboard } from "../hooks/useDashboard";
import {
  GUIA_DASHBOARD_ADMIN,
  GUIA_DASHBOARD_ENTRENADOR,
  TOUR_DASHBOARD_ADMIN_ID,
  TOUR_DASHBOARD_ENTRENADOR_ID,
} from "../tour/dashboardTour";

const ETIQUETAS_ROL_TECNICO = {
  principal: "Principal",
  asistente: "Asistente",
  preparador_fisico: "Prep. físico",
  entrenador_porteros: "Porteros",
};

const ETIQUETAS_MODALIDAD = {
  campo: "Campo",
  sala: "Sala",
};

function obtenerSaludoHorario() {
  const hora = new Date().getHours();
  if (hora < 12) {
    return "Buenos días";
  }
  if (hora < 19) {
    return "Buenas tardes";
  }
  return "Buenas noches";
}

function FilaNavegable({
  icono,
  titulo,
  subtitulo,
  badge = null,
  onPress,
  mostrarDivisor = false,
}) {
  const { colors } = useTheme();

  return (
    <>
      <Pressable
        onPress={onPress}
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
          {icono}
        </View>
        <View style={styles.textosLista}>
          <Text
            style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {titulo}
          </Text>
          {subtitulo ? (
            <Text
              style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {subtitulo}
            </Text>
          ) : null}
        </View>
        {badge}
        <ChevronRight size={18} strokeWidth={1.75} color={colors.textMuted} />
      </Pressable>
      {mostrarDivisor ? (
        <View
          style={[styles.divisor, { backgroundColor: colors.borderSubtle }]}
        />
      ) : null}
    </>
  );
}

export function DashboardScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { cerrarSesion } = useAuth();
  const {
    usuario,
    esAdmin,
    esSuperadminGlobal,
    datos,
    cargando,
    refrescando,
    error,
    recargar,
  } = useDashboard();

  const notificaciones = useNotificaciones();
  const [mostrarNotificaciones, setMostrarNotificaciones] = useState(false);
  const [mostrarConfirmarSalida, setMostrarConfirmarSalida] = useState(false);
  const [cerrandoSesion, setCerrandoSesion] = useState(false);
  const [toast, setToast] = useState({
    visible: false,
    mensaje: "",
    variante: "info",
  });

  const guiaDashboard = esAdmin ? GUIA_DASHBOARD_ADMIN : GUIA_DASHBOARD_ENTRENADOR;
  const { lanzarTourManual } = useTourPantalla({
    idTour: esAdmin ? TOUR_DASHBOARD_ADMIN_ID : TOUR_DASHBOARD_ENTRENADOR_ID,
    titulo: guiaDashboard.titulo,
    subtitulo: guiaDashboard.subtitulo,
    items: guiaDashboard.items,
    activo: !cargando && !error && !esSuperadminGlobal,
    autoIniciar: true,
  });

  const nombreCompleto =
    [usuario?.nombre, usuario?.apellido].filter(Boolean).join(" ") || "Usuario";
  const saludoHorario = obtenerSaludoHorario();
  const nombreAcademia = usuario?.academia_nombre || "FichApp";
  const temporada = datos?.temporadaActiva || null;

  const recargarTodo = () => {
    recargar();
    notificaciones.recargar();
  };

  const manejarMarcarTodasLeidas = async () => {
    await notificaciones.marcarTodasComoLeidas();
    setToast({
      visible: true,
      mensaje: "Todas las notificaciones marcadas como leídas.",
      variante: "exito",
    });
  };

  const confirmarSalida = async () => {
    setCerrandoSesion(true);
    try {
      await cerrarSesion();
    } finally {
      setCerrandoSesion(false);
      setMostrarConfirmarSalida(false);
    }
  };

  const renderizarCuerpoAdmin = () => {
    if (esSuperadminGlobal) {
      return (
        <StateView
          estado="empty"
          titulo="Sesión global de Superadministrador"
          mensaje="Tu cuenta opera sin una academia fija asignada. Selecciona una cuenta de academia para ver métricas deportivas."
        />
      );
    }

    if (cargando) {
      return (
        <StateView
          estado="loading"
          varianteCarga="dashboard"
          titulo="Cargando resumen del club..."
        />
      );
    }

    if (error) {
      return (
        <StateView
          estado="error"
          titulo="No se pudo cargar el inicio"
          mensaje={
            error?.mensaje ||
            error?.message ||
            "Verifica tu conexión e intenta de nuevo."
          }
          textoAccion="Reintentar"
          onAccion={recargar}
        />
      );
    }

    const alertas = datos?.alertas || [];
    const tasaBcv = datos?.finanzasResumen?.tasa_bcv_vigente || null;

    return (
      <>
        <View style={styles.seccion}>
          <Text
            style={[
              TYPOGRAPHY.sectionTitle,
              styles.tituloSeccion,
              { color: colors.textPrimary },
            ]}
          >
            Pulso del club
          </Text>

          <View style={styles.filaKpi}>
            <MetricCard
              etiqueta="Atletas activos"
              valor={String(datos?.atletasActivos ?? 0)}
              subtitulo={`de ${datos?.atletasTotal ?? 0} registrados`}
              icono={
                <Users
                  size={16}
                  strokeWidth={1.75}
                  color={colors.brandInteractive}
                />
              }
              onPress={() => router.navigate("/(app)/atletas")}
            />
            <MetricCard
              etiqueta="Equipos activos"
              valor={String(datos?.equiposActivos ?? 0)}
              subtitulo={`${datos?.categoriasActivas ?? 0} categorías`}
              icono={
                <Trophy
                  size={16}
                  strokeWidth={1.75}
                  color={colors.brandInteractive}
                />
              }
              onPress={() => router.navigate("/(app)/deportivo")}
            />
          </View>

          <View style={styles.filaKpi}>
            <MetricCard
              etiqueta="Entrenadores"
              valor={String(datos?.entrenadoresActivos ?? 0)}
              subtitulo={`${datos?.personalActivo ?? 0} personal activo`}
              icono={
                <UserCheck
                  size={16}
                  strokeWidth={1.75}
                  color={colors.brandInteractive}
                />
              }
              onPress={() => router.navigate("/(app)/personal")}
            />
            <MetricCard
              etiqueta="Recaudado mes"
              valor={`$${Number(datos?.finanzasResumen?.ingresos?.total_usd ?? 0).toFixed(2)}`}
              subtitulo={`Por cobrar: $${Number(datos?.finanzasResumen?.cartera?.total_pendiente_usd ?? 0).toFixed(2)}`}
              estado={
                Number(datos?.finanzasResumen?.ingresos?.total_usd ?? 0) > 0
                  ? "exito"
                  : "neutro"
              }
              icono={
                <Wallet
                  size={16}
                  strokeWidth={1.75}
                  color={colors.brandInteractive}
                />
              }
              onPress={() => router.navigate("/(app)/finanzas")}
            />
          </View>

          <Pressable
            onPress={() =>
              router.navigate({
                pathname: "/(app)/finanzas-config",
                params: { tab: "tasas" },
              })
            }
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.tarjetaTasaBcv,
              {
                backgroundColor: pressed ? colors.bgSubtle : colors.bgSurface,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <View
              style={[
                styles.iconoLista,
                { backgroundColor: colors.brandPrimarySoft },
              ]}
            >
              <Coins
                size={18}
                strokeWidth={1.75}
                color={colors.brandInteractive}
              />
            </View>
            <View style={styles.textosLista}>
              <Text
                style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                Tasa oficial BCV vigente
              </Text>
              <Text
                style={[
                  TYPOGRAPHY.cardTitle,
                  TABULAR_NUMS,
                  { color: colors.textPrimary },
                ]}
                numberOfLines={1}
              >
                {tasaBcv
                  ? `1 USD = Bs. ${Number(tasaBcv.valor_tasa).toFixed(4)}`
                  : "Sin tasa BCV registrada"}
              </Text>
            </View>
            <Badge
              etiqueta={tasaBcv ? "BCV" : "Pendiente"}
              variante={tasaBcv ? "marca" : "advertencia"}
            />
            <ChevronRight
              size={18}
              strokeWidth={1.75}
              color={colors.textMuted}
            />
          </Pressable>
        </View>

        <View style={styles.seccion}>
          <Text
            style={[
              TYPOGRAPHY.sectionTitle,
              styles.tituloSeccion,
              { color: colors.textPrimary },
            ]}
          >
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
                  style={[
                    styles.iconoLista,
                    { backgroundColor: colors.successBg },
                  ]}
                >
                  <CheckCircle2
                    size={18}
                    strokeWidth={1.75}
                    color={colors.success}
                  />
                </View>
                <View style={styles.textosLista}>
                  <Text
                    style={[
                      TYPOGRAPHY.cardTitle,
                      { color: colors.textPrimary },
                    ]}
                  >
                    Estructura al día
                  </Text>
                  <Text
                    style={[
                      TYPOGRAPHY.caption,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Temporada vigente, equipos y entrenadores listos para
                    operar.
                  </Text>
                </View>
              </View>
            ) : (
              alertas.map((alerta, indice) => {
                const esAdvertencia = alerta.nivel === "advertencia";
                return (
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
                          {
                            backgroundColor: esAdvertencia
                              ? colors.warningBg
                              : colors.infoBg,
                          },
                        ]}
                      >
                        {esAdvertencia ? (
                          <AlertTriangle
                            size={18}
                            strokeWidth={1.75}
                            color={colors.warning}
                          />
                        ) : (
                          <Info
                            size={18}
                            strokeWidth={1.75}
                            color={colors.info}
                          />
                        )}
                      </View>
                      <View style={styles.textosLista}>
                        <Text
                          style={[
                            TYPOGRAPHY.cardTitle,
                            { color: colors.textPrimary },
                          ]}
                        >
                          {alerta.titulo}
                        </Text>
                        <Text
                          style={[
                            TYPOGRAPHY.caption,
                            { color: colors.textSecondary },
                          ]}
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
                );
              })
            )}
          </View>
        </View>

        <View style={styles.seccion}>
          <Text
            style={[
              TYPOGRAPHY.sectionTitle,
              styles.tituloSeccion,
              { color: colors.textPrimary },
            ]}
          >
            Accesos rápidos
          </Text>

          <View style={styles.filaAccesos}>
            <Pressable
              onPress={() =>
                router.navigate({
                  pathname: "/(app)/cobros",
                  params: { accion: "nuevo", ts: String(Date.now()) },
                })
              }
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.botonAccesoRapido,
                {
                  backgroundColor: pressed ? colors.bgSubtle : colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View
                style={[
                  styles.iconoAccesoRapido,
                  { backgroundColor: colors.brandPrimarySoft },
                ]}
              >
                <CreditCard
                  size={20}
                  strokeWidth={1.75}
                  color={colors.brandInteractive}
                />
              </View>
              <Text
                style={[
                  TYPOGRAPHY.label,
                  styles.textoAccesoRapido,
                  { color: colors.textPrimary },
                ]}
                numberOfLines={2}
              >
                Registrar pago
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                router.navigate({
                  pathname: "/(app)/atletas",
                  params: { accion: "nuevo", ts: String(Date.now()) },
                })
              }
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.botonAccesoRapido,
                {
                  backgroundColor: pressed ? colors.bgSubtle : colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View
                style={[
                  styles.iconoAccesoRapido,
                  { backgroundColor: colors.brandPrimarySoft },
                ]}
              >
                <UserPlus
                  size={20}
                  strokeWidth={1.75}
                  color={colors.brandInteractive}
                />
              </View>
              <Text
                style={[
                  TYPOGRAPHY.label,
                  styles.textoAccesoRapido,
                  { color: colors.textPrimary },
                ]}
                numberOfLines={2}
              >
                Nuevo atleta
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.navigate("/(app)/planteles")}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.botonAccesoRapido,
                {
                  backgroundColor: pressed ? colors.bgSubtle : colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View
                style={[
                  styles.iconoAccesoRapido,
                  { backgroundColor: colors.brandPrimarySoft },
                ]}
              >
                <Shield
                  size={20}
                  strokeWidth={1.75}
                  color={colors.brandInteractive}
                />
              </View>
              <Text
                style={[
                  TYPOGRAPHY.label,
                  styles.textoAccesoRapido,
                  { color: colors.textPrimary },
                ]}
                numberOfLines={2}
              >
                Planteles
              </Text>
            </Pressable>
          </View>
        </View>
      </>
    );
  };

  const renderizarCuerpoEntrenador = () => {
    if (cargando) {
      return (
        <StateView
          estado="loading"
          varianteCarga="dashboard"
          titulo="Cargando tus equipos..."
        />
      );
    }

    if (error) {
      return (
        <StateView
          estado="error"
          titulo="No se pudieron cargar tus equipos"
          mensaje={
            error?.mensaje ||
            error?.message ||
            "Verifica tu conexión e intenta de nuevo."
          }
          textoAccion="Reintentar"
          onAccion={recargar}
        />
      );
    }

    const equipos = datos?.equipos || [];

    return (
      <>
        <View style={styles.seccion}>
          <Text
            style={[
              TYPOGRAPHY.sectionTitle,
              styles.tituloSeccion,
              { color: colors.textPrimary },
            ]}
          >
            Resumen técnico
          </Text>

          <View style={styles.filaKpi}>
            <MetricCard
              etiqueta="Mis equipos"
              valor={String(datos?.totalEquipos ?? 0)}
              subtitulo={temporada ? temporada.nombre : "Sin temporada activa"}
              icono={
                <Trophy
                  size={16}
                  strokeWidth={1.75}
                  color={colors.brandInteractive}
                />
              }
              onPress={() => router.navigate("/(app)/deportivo")}
            />
            <MetricCard
              etiqueta="Atletas a cargo"
              valor={String(datos?.totalAtletasAsignados ?? 0)}
              subtitulo="En planteles asignados"
              icono={
                <Users
                  size={16}
                  strokeWidth={1.75}
                  color={colors.brandInteractive}
                />
              }
              onPress={() => router.navigate("/(app)/deportivo")}
            />
          </View>
        </View>

        <View style={styles.seccion}>
          <Text
            style={[
              TYPOGRAPHY.sectionTitle,
              styles.tituloSeccion,
              { color: colors.textPrimary },
            ]}
          >
            Mis equipos asignados
          </Text>

          {equipos.length === 0 ? (
            <StateView
              estado="empty"
              compacto
              titulo="Aún no tienes equipos asignados"
              mensaje="Cuando el administrador te vincule a un equipo en la temporada vigente, aparecerá aquí."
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
              {equipos.map((equipo, indice) => {
                const modalidad =
                  ETIQUETAS_MODALIDAD[equipo.categoria_modalidad] ||
                  equipo.categoria_modalidad ||
                  "";
                const rolTecnico =
                  ETIQUETAS_ROL_TECNICO[equipo.rol_cuerpo_tecnico] ||
                  equipo.rol_cuerpo_tecnico;
                const detalle = [equipo.categoria_nombre, modalidad]
                  .filter(Boolean)
                  .join(", ");

                return (
                  <React.Fragment key={equipo.id_asignacion || equipo.id}>
                    <Pressable
                      onPress={() =>
                        router.navigate({
                          pathname: "/(app)/planteles",
                          params: { idEquipo: equipo.id_equipo || equipo.id },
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
                        <Trophy
                          size={18}
                          strokeWidth={1.75}
                          color={colors.brandInteractive}
                        />
                      </View>
                      <View style={styles.textosLista}>
                        <Text
                          style={[
                            TYPOGRAPHY.cardTitle,
                            { color: colors.textPrimary },
                          ]}
                          numberOfLines={1}
                        >
                          {equipo.nombre}
                        </Text>
                        <Text
                          style={[
                            TYPOGRAPHY.caption,
                            TABULAR_NUMS,
                            { color: colors.textSecondary },
                          ]}
                          numberOfLines={1}
                        >
                          {detalle} ({equipo.total_jugadores} atletas)
                        </Text>
                      </View>
                      {rolTecnico ? (
                        <Badge etiqueta={rolTecnico} variante="marca" />
                      ) : null}
                      <ChevronRight
                        size={18}
                        strokeWidth={1.75}
                        color={colors.textMuted}
                      />
                    </Pressable>
                    {indice < equipos.length - 1 ? (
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

        <View style={styles.seccion}>
          <Text
            style={[
              TYPOGRAPHY.sectionTitle,
              styles.tituloSeccion,
              { color: colors.textPrimary },
            ]}
          >
            Operación en cancha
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
            <FilaNavegable
              icono={
                <ClipboardCheck
                  size={18}
                  strokeWidth={1.75}
                  color={colors.brandInteractive}
                />
              }
              titulo="Pase de asistencia"
              subtitulo="Registro offline-first por sesión de práctica"
              onPress={() => router.navigate("/(app)/asistencia")}
            />
          </View>
        </View>
      </>
    );
  };

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="hero"
        sobretitulo={`${saludoHorario}, ${nombreCompleto}`}
        titulo={nombreAcademia}
        accionDerecha={
          <View style={styles.accionesHero}>
            {!esSuperadminGlobal ? (
              <TourHelpButton
                variante="hero"
                onPress={lanzarTourManual}
                accessibilityLabel="Guía de inicio"
              />
            ) : null}
            <Pressable
              onPress={() => setMostrarNotificaciones(true)}
              accessibilityRole="button"
              accessibilityLabel={
                notificaciones.totalNoLeidas > 0
                  ? `Notificaciones, ${notificaciones.totalNoLeidas} sin leer`
                  : "Notificaciones"
              }
              style={[styles.botonHero, { backgroundColor: colors.overlayLight }]}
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
              style={[styles.botonHero, { backgroundColor: colors.overlayLight }]}
            >
              <LogOut size={18} strokeWidth={1.75} color={colors.textOnHero} />
            </Pressable>
          </View>
        }
      >
        <View
          style={[
            styles.pildoraTemporada,
            { backgroundColor: colors.overlayLight },
          ]}
        >
          <View
            style={[
              styles.puntoEstado,
              {
                backgroundColor: temporada
                  ? colors.brandAccent
                  : colors.warningBorder,
              },
            ]}
          />
          <Calendar size={14} strokeWidth={1.75} color={colors.textOnHero} />
          <Text
            style={[
              TYPOGRAPHY.caption,
              styles.textoTemporada,
              { color: colors.textOnHero },
            ]}
            numberOfLines={1}
          >
            {temporada?.nombre
              ? `Temporada activa: ${temporada.nombre}`
              : "Sin temporada activa configurada"}
          </Text>
        </View>
      </ScreenHeader>

      <ScrollView
        contentContainerStyle={styles.contenido}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={recargarTodo}
            tintColor={colors.brandInteractive}
            colors={[colors.brandInteractive]}
          />
        }
      >
        {esAdmin ? renderizarCuerpoAdmin() : renderizarCuerpoEntrenador()}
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
        mensaje="Se cerrará tu sesión actual en este dispositivo y deberás ingresar tus credenciales nuevamente."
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
  accionesHero: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  botonHero: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.full,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  puntoNotificacion: {
    position: "absolute",
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
  },
  pildoraTemporada: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: SPACING.xs + 2,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
  },
  puntoEstado: {
    width: 7,
    height: 7,
    borderRadius: RADIUS.full,
  },
  textoTemporada: {
    flexShrink: 1,
  },
  contenido: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 120,
    gap: SPACING.xl,
  },
  seccion: {
    gap: SPACING.md,
  },
  tituloSeccion: {
    paddingHorizontal: 2,
  },
  filaKpi: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  tarjetaTasaBcv: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  filaAccesos: {
    flexDirection: "row",
    gap: SPACING.sm + 2,
  },
  botonAccesoRapido: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.base,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: SPACING.sm,
    minHeight: 96,
  },
  iconoAccesoRapido: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
  },
  textoAccesoRapido: {
    textAlign: "center",
  },
  contenedorLista: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  filaLista: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.md + 2,
    minHeight: 62,
  },
  filaEstadoOk: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.md + 2,
  },
  iconoLista: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
  },
  textosLista: {
    flex: 1,
    gap: 2,
  },
  divisor: {
    height: 1,
    marginLeft: 66,
  },
});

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
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Coins,
  Info,
  LogOut,
  Shield,
  Trophy,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react-native";
import { Badge } from "../../../shared/components/Badge";
import { ConfirmBottomSheet } from "../../../shared/components/ConfirmBottomSheet";
import { MetricCard } from "../../../shared/components/MetricCard";
import { ScreenHeader } from "../../../shared/components/ScreenHeader";
import { StateView } from "../../../shared/components/StateView";
import {
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from "../../../shared/theme/tokens";
import { useTheme } from "../../../shared/theme/ThemeContext";
import { useAuth } from "../../auth/context/AuthContext";
import { useDashboard } from "../hooks/useDashboard";

const ETIQUETAS_ROL = {
  administrador: "Administrador",
  superadmin: "Superadministrador",
  entrenador: "Entrenador",
};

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

  const [mostrarConfirmarSalida, setMostrarConfirmarSalida] = useState(false);
  const [cerrandoSesion, setCerrandoSesion] = useState(false);

  const nombreCompleto =
    [usuario?.nombre, usuario?.apellido].filter(Boolean).join(" ") || "Usuario";
  const rolTexto = ETIQUETAS_ROL[usuario?.rol] || "Personal";
  const temporada = datos?.temporadaActiva || null;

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
        <StateView estado="loading" titulo="Cargando resumen del club..." />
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
              onPress={() => router.navigate("/(app)/deportivo")}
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
                <Trophy
                  size={18}
                  strokeWidth={1.75}
                  color={colors.brandInteractive}
                />
              }
              titulo="Hub Deportivo"
              subtitulo="Estructura, atletas, representantes y planteles"
              onPress={() => router.navigate("/(app)/deportivo")}
              mostrarDivisor
            />
            <FilaNavegable
              icono={
                <Shield
                  size={18}
                  strokeWidth={1.75}
                  color={colors.brandInteractive}
                />
              }
              titulo="Gestión del Club"
              subtitulo="Personal, accesos y control operativo"
              onPress={() => router.navigate("/(app)/personal")}
              mostrarDivisor
            />
            <FilaNavegable
              icono={
                <Wallet
                  size={18}
                  strokeWidth={1.75}
                  color={colors.brandInteractive}
                />
              }
              titulo="Finanzas y Cobranzas"
              subtitulo={
                datos?.finanzasResumen?.tasa_bcv_vigente
                  ? `BCV Bs. ${Number(datos.finanzasResumen.tasa_bcv_vigente.valor_tasa).toFixed(2)} · Mensualidades y saldo a favor`
                  : "Tasa BCV, mensualidades y saldo a favor"
              }
              badge={
                Number(
                  datos?.finanzasResumen?.cartera?.obligaciones_vencidas ?? 0,
                ) > 0 ? (
                  <Badge
                    etiqueta={`${datos.finanzasResumen.cartera.obligaciones_vencidas} venc.`}
                    variante="peligro"
                  />
                ) : null
              }
              onPress={() => router.navigate("/(app)/finanzas")}
            />
          </View>
        </View>
      </>
    );
  };

  const renderizarCuerpoEntrenador = () => {
    if (cargando) {
      return <StateView estado="loading" titulo="Cargando tus equipos..." />;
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
        sobretitulo={usuario?.academia_nombre || "FichApp"}
        titulo={`Hola, ${nombreCompleto}!`}
        subtitulo={rolTexto}
        accionDerecha={
          <Pressable
            onPress={() => setMostrarConfirmarSalida(true)}
            accessibilityRole="button"
            accessibilityLabel="Cerrar sesión"
            style={[styles.botonHero, { backgroundColor: colors.overlayLight }]}
          >
            <LogOut size={18} strokeWidth={1.75} color={colors.textOnPrimary} />
          </Pressable>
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
          <Calendar size={14} strokeWidth={1.75} color={colors.textOnPrimary} />
          <Text
            style={[
              TYPOGRAPHY.caption,
              styles.textoTemporada,
              { color: colors.textOnPrimary },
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
            onRefresh={recargar}
            tintColor={colors.brandInteractive}
            colors={[colors.brandInteractive]}
          />
        }
      >
        {esAdmin ? renderizarCuerpoAdmin() : renderizarCuerpoEntrenador()}
      </ScrollView>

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
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
  },
  botonHero: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.full,
    alignItems: "center",
    justifyContent: "center",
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

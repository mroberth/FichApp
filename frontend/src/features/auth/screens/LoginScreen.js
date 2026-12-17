import React, { useRef } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AlertCircle, Lock, ShieldAlert, User } from "lucide-react-native";
import { BrandLogo } from "../../../shared/components/BrandLogo";
import { Button } from "../../../shared/components/Button";
import { Input } from "../../../shared/components/Input";
import { ToggleCheck } from "../../../shared/components/ToggleCheck";
import {
  RADIUS,
  SHADOWS,
  SPACING,
  TYPOGRAPHY,
} from "../../../shared/theme/tokens";
import { useTheme } from "../../../shared/theme/ThemeContext";
import { useLoginForm } from "../hooks/useLoginForm";
import { MAX_CLAVE, MAX_USUARIO } from "../validators/loginValidator";

export function LoginScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const claveRef = useRef(null);

  const {
    nombreUsuario,
    clave,
    recordarUsuario,
    errores,
    alerta,
    intentosFallidos,
    puedeEnviar,
    enviando,
    cambiarNombreUsuario,
    cambiarClave,
    alternarRecordarUsuario,
    enviar,
  } = useLoginForm();

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContenido,
            {
              paddingBottom: Math.max(insets.bottom, SPACING.lg) + SPACING.base,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          <View
            style={[
              styles.hero,
              {
                backgroundColor: colors.heroBg,
                paddingTop: insets.top + SPACING.lg,
              },
            ]}
          >
            <BrandLogo variante="oscuro" tamano="lg" style={styles.logo} />
            <Text
              style={[
                TYPOGRAPHY.h1,
                styles.tituloHero,
                { color: colors.textOnHero },
              ]}
            >
              Bienvenido a FichApp
            </Text>
            <Text
              style={[
                TYPOGRAPHY.bodyMedium,
                styles.subtituloHero,
                { color: colors.headerSubtext },
              ]}
            >
              Gestión deportiva y cobranzas de tu academia
            </Text>
          </View>

          <View style={styles.cuerpo}>
            <View
              style={[
                styles.tarjetaAcceso,
                SHADOWS.card,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.cabeceraTarjeta}>
                <Text style={[TYPOGRAPHY.h2, { color: colors.textPrimary }]}>
                  Iniciar sesión
                </Text>
                <Text
                  style={[
                    TYPOGRAPHY.bodyMedium,
                    styles.descripcionTarjeta,
                    { color: colors.textSecondary },
                  ]}
                >
                  Ingresa tus credenciales para continuar.
                </Text>
              </View>

              {alerta ? (
                <View
                  accessibilityRole="alert"
                  style={[
                    styles.bannerAlerta,
                    {
                      backgroundColor:
                        alerta.tipo === "warning"
                          ? colors.warningBg
                          : colors.dangerBg,
                      borderColor:
                        alerta.tipo === "warning"
                          ? colors.warningBorder
                          : colors.dangerBorder,
                    },
                  ]}
                >
                  {alerta.tipo === "warning" ? (
                    <ShieldAlert
                      size={20}
                      strokeWidth={1.75}
                      color={colors.warning}
                    />
                  ) : (
                    <AlertCircle
                      size={20}
                      strokeWidth={1.75}
                      color={colors.danger}
                    />
                  )}
                  <View style={styles.bannerTextos}>
                    <Text
                      style={[
                        TYPOGRAPHY.label,
                        {
                          color:
                            alerta.tipo === "warning"
                              ? colors.warning
                              : colors.danger,
                        },
                      ]}
                    >
                      {alerta.titulo}
                    </Text>
                    <Text
                      style={[
                        TYPOGRAPHY.caption,
                        styles.bannerMensaje,
                        {
                          color:
                            alerta.tipo === "warning"
                              ? colors.warning
                              : colors.danger,
                        },
                      ]}
                    >
                      {alerta.mensaje}
                    </Text>
                  </View>
                </View>
              ) : null}

              <View style={styles.campos}>
                <Input
                  etiqueta="Nombre de usuario"
                  valor={nombreUsuario}
                  onChangeText={cambiarNombreUsuario}
                  placeholder="Ej. admin.obelisco"
                  error={errores.nombreUsuario}
                  maxLength={MAX_USUARIO}
                  mostrarContador
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="username"
                  textContentType="username"
                  importantForAutofill="yes"
                  returnKeyType="next"
                  deshabilitado={enviando}
                  onSubmitEditing={() => claveRef.current?.focus()}
                  iconoIzquierdo={
                    <User
                      size={20}
                      strokeWidth={1.75}
                      color={colors.textMuted}
                    />
                  }
                />

                <Input
                  inputRef={claveRef}
                  etiqueta="Contraseña"
                  valor={clave}
                  onChangeText={cambiarClave}
                  placeholder="Ingresa tu contraseña"
                  error={errores.clave}
                  maxLength={MAX_CLAVE}
                  mostrarContador
                  seguro
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="current-password"
                  textContentType="password"
                  importantForAutofill="yes"
                  returnKeyType="done"
                  deshabilitado={enviando}
                  onSubmitEditing={enviar}
                  iconoIzquierdo={
                    <Lock
                      size={20}
                      strokeWidth={1.75}
                      color={colors.textMuted}
                    />
                  }
                />
              </View>

              <ToggleCheck
                etiqueta="Recordar mi usuario"
                valor={recordarUsuario}
                onCambiar={alternarRecordarUsuario}
                deshabilitado={enviando}
                style={styles.recordarCheck}
              />

              <Button
                titulo="Iniciar sesión"
                variante="primario"
                onPress={enviar}
                cargando={enviando}
                deshabilitado={!puedeEnviar}
                style={styles.botonAcceso}
              />
            </View>

            {intentosFallidos > 0 ? (
              <View
                style={[
                  styles.avisoSeguridad,
                  {
                    backgroundColor: colors.bgSubtle,
                    borderColor: colors.borderSubtle,
                  },
                ]}
              >
                <ShieldAlert
                  size={16}
                  strokeWidth={1.75}
                  color={colors.textSecondary}
                />
                <Text
                  style={[
                    TYPOGRAPHY.caption,
                    styles.textoSeguridad,
                    { color: colors.textSecondary },
                  ]}
                >
                  Por seguridad, la cuenta se bloquea 15 minutos tras 5 intentos
                  fallidos consecutivos.
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.pieFirma}>
            <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
              DMR Stack | Todos los derechos reservados.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContenido: {
    flexGrow: 1,
  },
  hero: {
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xxl + SPACING.base,
    borderBottomLeftRadius: RADIUS.sheet,
    borderBottomRightRadius: RADIUS.sheet,
  },
  logo: {
    marginBottom: SPACING.xs,
  },
  tituloHero: {
    textAlign: "center",
  },
  subtituloHero: {
    textAlign: "center",
    marginTop: SPACING.xs,
  },
  cuerpo: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    marginTop: -SPACING.xl,
  },
  tarjetaAcceso: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
  },
  cabeceraTarjeta: {
    marginBottom: SPACING.lg,
  },
  descripcionTarjeta: {
    marginTop: SPACING.xs,
  },
  bannerAlerta: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.base,
  },
  bannerTextos: {
    flex: 1,
  },
  bannerMensaje: {
    marginTop: 2,
  },
  campos: {
    gap: SPACING.base,
  },
  recordarCheck: {
    marginTop: SPACING.md,
  },
  botonAcceso: {
    marginTop: SPACING.base,
  },
  avisoSeguridad: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    marginTop: SPACING.base,
  },
  textoSeguridad: {
    flex: 1,
  },
  pieFirma: {
    alignItems: "center",
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.sm,
  },
});

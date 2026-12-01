// src/screens/LoginScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { COLORS, SPACING, RADIUS, SHADOWS, TYPOGRAPHY } from '../theme/tokens';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { BrandLogo } from '../components/BrandLogo';
import { Badge } from '../components/Badge';
import {
  validarNombreUsuario,
  validarClave,
  sanitizarNombreUsuario,
} from '../utils/validators';
import { API_BASE_URL, cambiarApiBaseUrl } from '../services/api';

export const LoginScreen = ({ onLogin, cargando, error, onLimpiarError }) => {
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [clave, setClave] = useState('');

  // Errores y avisos en tiempo real
  const [errorUsuario, setErrorUsuario] = useState(null);
  const [errorClave, setErrorClave] = useState(null);
  const [avisoClave, setAvisoClave] = useState(null);

  // Selector de servidor para depuración en desarrollo
  const [mostrarConfigRed, setMostrarConfigRed] = useState(false);
  const [urlServidor, setUrlServidor] = useState(API_BASE_URL);

  const manejarCambioUsuario = (texto) => {
    if (onLimpiarError) onLimpiarError();

    // Sanitización proactiva: no permitir caracteres prohibidos
    const textoSanitizado = sanitizarNombreUsuario(texto);
    setNombreUsuario(textoSanitizado);

    if (textoSanitizado.length === 0) {
      setErrorUsuario(null);
      return;
    }

    const resultado = validarNombreUsuario(textoSanitizado);
    setErrorUsuario(resultado.valido ? null : resultado.mensaje);
  };

  const manejarCambioClave = (texto) => {
    if (onLimpiarError) onLimpiarError();
    setClave(texto);

    if (texto.length === 0) {
      setErrorClave(null);
      setAvisoClave(null);
      return;
    }

    const resultado = validarClave(texto);
    setErrorClave(resultado.valido ? null : resultado.mensaje);
    setAvisoClave(resultado.aviso || null);
  };

  const formularioEsValido =
    nombreUsuario.trim().length >= 3 &&
    clave.length >= 6 &&
    !errorUsuario &&
    !errorClave;

  const manejarEnvio = async () => {
    if (onLimpiarError) onLimpiarError();

    const resUser = validarNombreUsuario(nombreUsuario);
    const resClave = validarClave(clave);

    if (!resUser.valido) {
      setErrorUsuario(resUser.mensaje);
      return;
    }

    if (!resClave.valido) {
      setErrorClave(resClave.mensaje);
      return;
    }

    await onLogin(nombreUsuario, clave);
  };

  const aplicarNuevaUrl = () => {
    cambiarApiBaseUrl(urlServidor);
    setMostrarConfigRed(false);
    if (onLimpiarError) onLimpiarError();
  };

  return (
    <KeyboardAwareScrollView
      style={styles.contenedorPrincipal}
      contentContainerStyle={styles.scrollContent}
      enableOnAndroid={true}
      enableAutomaticScroll={true}
      extraScrollHeight={Platform.OS === 'ios' ? 24 : 48}
      extraHeight={Platform.OS === 'android' ? 120 : 0}
      keyboardShouldPersistTaps="handled"
      bounces={false}
      showsVerticalScrollIndicator={false}
    >
      <StatusBar barStyle="light-content" backgroundColor={COLORS.brandPrimary} />

        {/* HERO BRANDING SPLIT (30% Institucional #174D50) */}
        <View style={styles.heroContainer}>
          <BrandLogo width={140} height={140} />

          <Badge
            texto="PLATAFORMA DEPORTIVA"
            variante="accent"
            style={styles.badgeKinetic}
          />

          <Text style={styles.subtituloHero}>
            Gestión Integral para Academias y Escuelas Deportivas
          </Text>
        </View>

        {/* CONTENEDOR INFERIOR CURVADO (60% Superficie Orgánica) */}
        <View style={styles.sheetContainer}>
          <View style={styles.cardForm}>
            <Text style={styles.tituloForm}>Iniciar Sesión</Text>
            <Text style={styles.descripcionForm}>
              Ingresa tus credenciales de acceso institucional
            </Text>

            {/* Banner de error devuelto por la API / Red */}
            {Boolean(error) && (
              <View style={styles.bannerError}>
                <Text style={styles.textoBannerError}>{error}</Text>
                {error.includes('No se pudo conectar') && (
                  <TouchableOpacity
                    onPress={() => setMostrarConfigRed(true)}
                    style={styles.botonAjustarRed}
                  >
                    <Text style={styles.textoBotonAjustarRed}>
                      Configurar IP / Servidor backend
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Campo: Nombre de Usuario */}
            <Input
              label="Nombre de Usuario"
              placeholder="ej. admin"
              value={nombreUsuario}
              onChangeText={manejarCambioUsuario}
              error={errorUsuario}
              regla="Mínimo 3 caracteres (letras, números, . _ -)"
              maxLength={50}
              editable={!cargando}
            />

            {/* Campo: Contraseña */}
            <Input
              label="Contraseña"
              placeholder="Mínimo 6 caracteres"
              value={clave}
              onChangeText={manejarCambioClave}
              error={errorClave}
              aviso={avisoClave}
              regla="Mínimo 6 caracteres"
              secureTextEntry
              maxLength={50}
              editable={!cargando}
            />

            <Button
              titulo="Acceder a la Plataforma"
              onPress={manejarEnvio}
              cargando={cargando}
              deshabilitado={!formularioEsValido}
              style={styles.botonAcceso}
            />

            {/* Acceso a configuración rápida de red (exclusivo en desarrollo) */}
            {__DEV__ && (
              <>
                <TouchableOpacity
                  onPress={() => setMostrarConfigRed((prev) => !prev)}
                  style={styles.botonToggleRed}
                >
                  <Text style={styles.textoToggleRed}>
                    [Dev] Servidor: {API_BASE_URL}
                  </Text>
                </TouchableOpacity>

                {mostrarConfigRed && (
                  <View style={styles.cajaConfigRed}>
                    <Input
                      label="URL del Backend (API_BASE_URL)"
                      placeholder="ej. http://192.168.1.100:8080"
                      value={urlServidor}
                      onChangeText={setUrlServidor}
                      autoCapitalize="none"
                    />
                    <Button
                      titulo="Guardar y Reintentar"
                      onPress={aplicarNuevaUrl}
                      variante="outline"
                    />
                  </View>
                )}
              </>
            )}
          </View>

          <Text style={styles.piePagina}>
            FichApp v1.0 • Piloto Obelisco FC
          </Text>
        </View>
      </KeyboardAwareScrollView>
    );
  };

const styles = StyleSheet.create({
  contenedorPrincipal: {
    flex: 1,
    backgroundColor: COLORS.bgCanvas,
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroContainer: {
    backgroundColor: COLORS.brandPrimary,
    paddingTop: Platform.OS === 'ios' ? 70 : 50,
    paddingBottom: 40,
    paddingHorizontal: SPACING.xl,
    alignItems: 'center',
  },
  badgeKinetic: {
    alignSelf: 'center',
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  subtituloHero: {
    ...TYPOGRAPHY.body,
    color: COLORS.brandPrimarySoft,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  sheetContainer: {
    flex: 1,
    backgroundColor: COLORS.bgCanvas,
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    marginTop: -20,
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.xl,
    justifyContent: 'space-between',
  },
  cardForm: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    ...SHADOWS.card,
  },
  tituloForm: {
    ...TYPOGRAPHY.h1,
    color: COLORS.textPrimary,
  },
  descripcionForm: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    marginBottom: SPACING.lg,
    lineHeight: 20,
  },
  bannerError: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.borderError,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.base,
  },
  textoBannerError: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.danger,
    lineHeight: 18,
  },
  botonAjustarRed: {
    marginTop: SPACING.xs,
  },
  textoBotonAjustarRed: {
    color: COLORS.brandPrimary,
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  botonAcceso: {
    marginTop: SPACING.sm,
  },
  botonToggleRed: {
    marginTop: SPACING.base,
    alignItems: 'center',
  },
  textoToggleRed: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  cajaConfigRed: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  piePagina: {
    textAlign: 'center',
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: SPACING.xl,
  },
});

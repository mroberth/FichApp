// App.js
import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from './src/hooks/useAuth';
import { LoginScreen } from './src/screens/LoginScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { PersonalScreen } from './src/screens/PersonalScreen';
import { EstructuraClubScreen } from './src/screens/EstructuraClubScreen';
import { AtletasScreen } from './src/screens/AtletasScreen';
import { BottomNavBar } from './src/components/BottomNavBar';
import { Button } from './src/components/Button';
import { ConfirmBottomSheet } from './src/components/ConfirmBottomSheet';
import { ScreenHeader } from './src/components/ScreenHeader';
import { Badge } from './src/components/Badge';
import { COLORS, SPACING, RADIUS, SHADOWS, TYPOGRAPHY } from './src/theme/tokens';

function ContenidoPrincipal() {
  const [tabActiva, setTabActiva] = useState('inicio');
  const [tabsVisitadas, setTabsVisitadas] = useState(new Set(['inicio']));
  const [sheetLogoutVisible, setSheetLogoutVisible] = useState(false);

  const cambiarTab = useCallback((nuevaTab) => {
    setTabActiva(nuevaTab);
    setTabsVisitadas((prev) => {
      if (prev.has(nuevaTab)) return prev;
      const nuevo = new Set(prev);
      nuevo.add(nuevaTab);
      return nuevo;
    });
  }, []);

  const volverInicio = useCallback(() => cambiarTab('inicio'), [cambiarTab]);
  const abrirSheetLogout = useCallback(() => setSheetLogoutVisible(true), []);

  const {
    usuario,
    cargando,
    inicializando,
    error,
    estaAutenticado,
    login,
    logout,
    limpiarError,
    actualizarUsuarioLocal,
  } = useAuth();

  if (inicializando) {
    return (
      <View style={styles.pantallaCarga}>
        <ActivityIndicator size="large" color={COLORS.brandPrimary} />
      </View>
    );
  }

  if (!estaAutenticado) {
    return (
      <LoginScreen
        onLogin={login}
        cargando={cargando}
        error={error}
        onLimpiarError={limpiarError}
      />
    );
  }

  return (
    <SafeAreaView style={styles.contenedorApp} edges={['top', 'left', 'right']}>
      <StatusBar style="light" />
      <View style={styles.areaContenido}>
        {/* Pestaña: Inicio / Dashboard */}
        <View style={[styles.contenedorTab, tabActiva === 'inicio' ? styles.tabActiva : styles.tabInactiva]}>
          <DashboardScreen
            usuario={usuario}
            esVisible={tabActiva === 'inicio'}
            onNavegar={cambiarTab}
            onCerrarSesion={abrirSheetLogout}
          />
        </View>

        {/* Pestaña: Estructura del Club */}
        <View style={[styles.contenedorTab, tabActiva === 'club' ? styles.tabActiva : styles.tabInactiva]}>
          {tabsVisitadas.has('club') && (
            <EstructuraClubScreen
              usuarioActual={usuario}
              onVolver={volverInicio}
              onCerrarSesion={abrirSheetLogout}
            />
          )}
        </View>

        {/* Pestaña: Atletas & Ficha Médica */}
        <View style={[styles.contenedorTab, tabActiva === 'atletas' ? styles.tabActiva : styles.tabInactiva]}>
          {tabsVisitadas.has('atletas') && (
            <AtletasScreen
              usuarioActual={usuario}
              onVolver={volverInicio}
              onCerrarSesion={abrirSheetLogout}
            />
          )}
        </View>

        {/* Pestaña: Personal & Accesos */}
        <View style={[styles.contenedorTab, tabActiva === 'personal' ? styles.tabActiva : styles.tabInactiva]}>
          {tabsVisitadas.has('personal') && (
            <PersonalScreen
              usuarioActual={usuario}
              onVolver={volverInicio}
              onUsuarioActualizado={actualizarUsuarioLocal}
              onCerrarSesion={abrirSheetLogout}
            />
          )}
        </View>

        {/* Pestaña: Perfil del Usuario */}
        <View style={[styles.contenedorTab, tabActiva === 'perfil' ? styles.tabActiva : styles.tabInactiva]}>
          <ScreenHeader
            variante="compact"
            titulo="Mi Perfil"
            subtitulo={usuario?.academia_nombre || 'Obelisco FC'}
            onVolver={volverInicio}
            onCerrarSesion={abrirSheetLogout}
          />

          <ScrollView contentContainerStyle={styles.contenidoPerfil}>
            <View style={styles.tarjetaUsuario}>
              <Badge
                texto={usuario?.rol?.toUpperCase() || 'USUARIO'}
                variante="primary"
                style={styles.badgeRol}
              />

              <Text style={styles.nombreUsuario}>
                {usuario?.nombre} {usuario?.apellido}
              </Text>
              <Text style={styles.usuarioHandle}>@{usuario?.nombre_usuario}</Text>

              <View style={styles.separador} />

              <View style={styles.filaDato}>
                <Text style={styles.etiquetaDato}>Academia:</Text>
                <Text style={styles.valorDato}>{usuario?.academia_nombre || 'Obelisco FC'}</Text>
              </View>

              <View style={styles.filaDato}>
                <Text style={styles.etiquetaDato}>Identificación:</Text>
                <Text style={styles.valorDato}>
                  {usuario?.tipo_cedula}-{usuario?.cedula}
                </Text>
              </View>

              {Boolean(usuario?.correo) && (
                <View style={styles.filaDato}>
                  <Text style={styles.etiquetaDato}>Correo:</Text>
                  <Text style={styles.valorDato}>{usuario.correo}</Text>
                </View>
              )}

              {Boolean(usuario?.telefono) && (
                <View style={styles.filaDato}>
                  <Text style={styles.etiquetaDato}>Teléfono:</Text>
                  <Text style={styles.valorDato}>{usuario.telefono}</Text>
                </View>
              )}

              <Button
                titulo="Cerrar Sesión"
                onPress={() => setSheetLogoutVisible(true)}
                cargando={cargando}
                variante="outline"
                style={styles.botonLogout}
              />
            </View>
          </ScrollView>
        </View>
      </View>

      <BottomNavBar
        tabActiva={tabActiva}
        onCambiarTab={cambiarTab}
        rol={usuario?.rol}
      />

      {/* Confirmación Institucional de Cierre de Sesión */}
      <ConfirmBottomSheet
        visible={sheetLogoutVisible}
        titulo="¿Cerrar sesión en FichApp?"
        mensaje="Se finalizará tu sesión de trabajo de forma segura en este dispositivo."
        textoConfirmar="Cerrar Sesión"
        esDestructivo={true}
        cargando={cargando}
        onConfirmar={async () => {
          setSheetLogoutVisible(false);
          setTabsVisitadas(new Set(['inicio']));
          setTabActiva('inicio');
          await logout();
        }}
        onCancelar={() => setSheetLogoutVisible(false)}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ContenidoPrincipal />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  pantallaCarga: {
    flex: 1,
    backgroundColor: COLORS.bgCanvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contenedorApp: {
    flex: 1,
    backgroundColor: COLORS.brandPrimary,
  },
  areaContenido: {
    flex: 1,
    backgroundColor: COLORS.bgCanvas,
  },
  contenedorTab: {
    flex: 1,
  },
  tabActiva: {
    display: 'flex',
  },
  tabInactiva: {
    display: 'none',
  },
  contenidoPerfil: {
    flexGrow: 1,
    padding: SPACING.base,
    paddingBottom: 110,
    justifyContent: 'center',
  },
  tarjetaUsuario: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    ...SHADOWS.card,
  },
  badgeRol: {
    marginBottom: SPACING.md,
  },
  nombreUsuario: {
    ...TYPOGRAPHY.h1,
    color: COLORS.textPrimary,
  },
  usuarioHandle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  separador: {
    height: 1,
    backgroundColor: COLORS.borderSubtle,
    marginVertical: SPACING.base,
  },
  filaDato: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  etiquetaDato: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  valorDato: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  botonLogout: {
    marginTop: SPACING.xl,
  },
});

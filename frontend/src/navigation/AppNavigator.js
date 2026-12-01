// src/navigation/AppNavigator.js
import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../hooks/useAuth';
import { LoginScreen } from '../screens/LoginScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { PersonalScreen } from '../screens/PersonalScreen';
import { EstructuraClubScreen } from '../screens/EstructuraClubScreen';
import { AtletasScreen } from '../screens/AtletasScreen';
import { RepresentantesScreen } from '../screens/RepresentantesScreen';
import { PlantelesScreen } from '../screens/PlantelesScreen';
import { PerfilScreen } from '../screens/PerfilScreen';
import { BottomNavBar } from '../components/BottomNavBar';
import { ConfirmBottomSheet } from '../components/ConfirmBottomSheet';
import { COLORS } from '../theme/tokens';

const TABS_BARRA = new Set(['inicio', 'club', 'atletas', 'personal', 'perfil']);

export const AppNavigator = () => {
  const [rutaActiva, setRutaActiva] = useState('inicio');
  const [tabPadre, setTabPadre] = useState('inicio');
  const [rutasVisitadas, setRutasVisitadas] = useState(new Set(['inicio']));
  const [sheetLogoutVisible, setSheetLogoutVisible] = useState(false);

  const navegarA = useCallback((nuevaRuta) => {
    setRutaActiva((actual) => {
      if (TABS_BARRA.has(nuevaRuta)) {
        setTabPadre(nuevaRuta);
      } else if (TABS_BARRA.has(actual)) {
        setTabPadre(actual);
      }
      return nuevaRuta;
    });

    setRutasVisitadas((prev) => {
      if (prev.has(nuevaRuta)) return prev;
      const nuevo = new Set(prev);
      nuevo.add(nuevaRuta);
      return nuevo;
    });
  }, []);

  const volver = useCallback(() => {
    setRutaActiva((actual) => {
      if (!TABS_BARRA.has(actual) && TABS_BARRA.has(tabPadre)) {
        return tabPadre;
      }
      setTabPadre('inicio');
      return 'inicio';
    });
  }, [tabPadre]);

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

  const esAdmin = usuario?.rol === 'administrador' || usuario?.rol === 'superadmin';
  const tabBarraActiva = TABS_BARRA.has(rutaActiva) ? rutaActiva : tabPadre;

  return (
    <SafeAreaView style={styles.contenedorApp} edges={['top', 'left', 'right']}>
      <StatusBar style="light" />
      <View style={styles.areaContenido}>
        {/* Pestaña: Inicio / Dashboard */}
        <View style={[styles.contenedorTab, rutaActiva === 'inicio' ? styles.tabActiva : styles.tabInactiva]}>
          <DashboardScreen
            usuario={usuario}
            esVisible={rutaActiva === 'inicio'}
            onNavegar={navegarA}
            onCerrarSesion={abrirSheetLogout}
          />
        </View>

        {/* Pestaña: Estructura del Club */}
        <View style={[styles.contenedorTab, rutaActiva === 'club' ? styles.tabActiva : styles.tabInactiva]}>
          {rutasVisitadas.has('club') && (
            <EstructuraClubScreen
              usuarioActual={usuario}
              onVolver={volver}
              onCerrarSesion={abrirSheetLogout}
            />
          )}
        </View>

        {/* Pestaña: Atletas & Ficha Médica */}
        <View style={[styles.contenedorTab, rutaActiva === 'atletas' ? styles.tabActiva : styles.tabInactiva]}>
          {rutasVisitadas.has('atletas') && (
            <AtletasScreen
              usuarioActual={usuario}
              onVolver={volver}
              onCerrarSesion={abrirSheetLogout}
            />
          )}
        </View>

        {/* Pestaña: Personal & Accesos */}
        <View style={[styles.contenedorTab, rutaActiva === 'personal' ? styles.tabActiva : styles.tabInactiva]}>
          {rutasVisitadas.has('personal') && (
            <PersonalScreen
              usuarioActual={usuario}
              onVolver={volver}
              onUsuarioActualizado={actualizarUsuarioLocal}
              onCerrarSesion={abrirSheetLogout}
            />
          )}
        </View>

        {/* Pestaña: Perfil del Usuario */}
        <View style={[styles.contenedorTab, rutaActiva === 'perfil' ? styles.tabActiva : styles.tabInactiva]}>
          {rutasVisitadas.has('perfil') && (
            <PerfilScreen
              usuario={usuario}
              cargando={cargando}
              onVolver={volver}
              onCerrarSesion={abrirSheetLogout}
            />
          )}
        </View>

        {/* Ruta Secundaria (solo Admin): Representantes y Vínculos Familiares */}
        {esAdmin && (
          <View style={[styles.contenedorTab, rutaActiva === 'representantes' ? styles.tabActiva : styles.tabInactiva]}>
            {rutasVisitadas.has('representantes') && (
              <RepresentantesScreen
                onVolver={volver}
                onCerrarSesion={abrirSheetLogout}
              />
            )}
          </View>
        )}

        {/* Ruta Secundaria (solo Admin): Asignación de Planteles y Cuerpo Técnico */}
        {esAdmin && (
          <View style={[styles.contenedorTab, rutaActiva === 'planteles' ? styles.tabActiva : styles.tabInactiva]}>
            {rutasVisitadas.has('planteles') && (
              <PlantelesScreen
                onVolver={volver}
                onCerrarSesion={abrirSheetLogout}
              />
            )}
          </View>
        )}
      </View>

      <BottomNavBar
        tabActiva={tabBarraActiva}
        onCambiarTab={navegarA}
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
          setRutasVisitadas(new Set(['inicio']));
          setTabPadre('inicio');
          setRutaActiva('inicio');
          await logout();
        }}
        onCancelar={() => setSheetLogoutVisible(false)}
      />
    </SafeAreaView>
  );
};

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
});

import React, { useMemo } from 'react';
import { Tabs, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Building2,
  ClipboardCheck,
  FileClock,
  Home,
  SlidersHorizontal,
  Trophy,
  User,
  Wallet,
} from 'lucide-react-native';
import { BottomNavBar } from '../../src/shared/components/BottomNavBar';
import { useTheme } from '../../src/shared/theme/ThemeContext';
import { useAuth } from '../../src/features/auth/context/AuthContext';

const MAPA_PADRES_RUTA = {
  personal: 'gestion',
  'asistencia-global': 'gestion',
  auditoria: 'gestion',
  reportes: 'gestion',
  estructura: 'deportivo',
  atletas: 'deportivo',
  representantes: 'deportivo',
  planteles: 'deportivo',
  'finanzas-config': 'finanzas',
  obligaciones: 'finanzas',
  cobros: 'finanzas',
  egresos: 'finanzas',
  'academia-detalle': 'academias',
};

export default function AppTabsLayout() {
  const { colors, esOscuro } = useTheme();
  const { usuario } = useAuth();
  const segments = useSegments();

  const esSuperadminGlobal = usuario?.rol === 'superadmin' && !usuario?.id_academia;
  const esAdmin =
    !esSuperadminGlobal &&
    (usuario?.rol === 'administrador' || usuario?.rol === 'superadmin');
  const ultimoSegmento = segments[segments.length - 1];
  const enDashboardHero = !ultimoSegmento || ultimoSegmento === '(app)' || ultimoSegmento === 'index';

  const destinos = useMemo(() => {
    if (esSuperadminGlobal) {
      return [
        { ruta: 'index', href: '/(app)', etiqueta: 'Inicio', Icono: Home },
        { ruta: 'academias', href: '/(app)/academias', etiqueta: 'Academias', Icono: Building2 },
        { ruta: 'auditoria-global', href: '/(app)/auditoria-global', etiqueta: 'Auditoría', Icono: FileClock },
        { ruta: 'perfil', href: '/(app)/perfil', etiqueta: 'Perfil', Icono: User },
      ];
    }

    if (esAdmin) {
      return [
        { ruta: 'index', href: '/(app)', etiqueta: 'Inicio', Icono: Home },
        { ruta: 'deportivo', href: '/(app)/deportivo', etiqueta: 'Deportivo', Icono: Trophy },
        { ruta: 'finanzas', href: '/(app)/finanzas', etiqueta: 'Finanzas', Icono: Wallet },
        { ruta: 'gestion', href: '/(app)/gestion', etiqueta: 'Gestión', Icono: SlidersHorizontal },
        { ruta: 'perfil', href: '/(app)/perfil', etiqueta: 'Perfil', Icono: User },
      ];
    }

    return [
      { ruta: 'index', href: '/(app)', etiqueta: 'Inicio', Icono: Home },
      { ruta: 'deportivo', href: '/(app)/deportivo', etiqueta: 'Planteles', Icono: Trophy },
      { ruta: 'asistencia', href: '/(app)/asistencia', etiqueta: 'Asistencia', Icono: ClipboardCheck },
      { ruta: 'perfil', href: '/(app)/perfil', etiqueta: 'Perfil', Icono: User },
    ];
  }, [esAdmin, esSuperadminGlobal]);

  return (
    <>
      <StatusBar style={enDashboardHero || esOscuro ? 'light' : 'dark'} />
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.bgCanvas },
        }}
        tabBar={(props) => (
          <BottomNavBar {...props} destinos={destinos} mapaPadres={MAPA_PADRES_RUTA} />
        )}
      >
        <Tabs.Screen name="index" options={{ title: 'Inicio' }} />
        <Tabs.Screen
          name="deportivo"
          options={{
            title: esAdmin ? 'Deportivo' : 'Planteles',
            href: esSuperadminGlobal ? null : undefined,
          }}
        />
        <Tabs.Screen
          name="estructura"
          options={{ title: 'Estructura', href: null }}
        />
        <Tabs.Screen
          name="atletas"
          options={{ title: 'Atletas', href: null }}
        />
        <Tabs.Screen
          name="representantes"
          options={{ title: 'Representantes', href: null }}
        />
        <Tabs.Screen
          name="planteles"
          options={{ title: 'Planteles', href: null }}
        />
        <Tabs.Screen
          name="finanzas"
          options={{ title: 'Finanzas', href: esAdmin ? undefined : null }}
        />
        <Tabs.Screen
          name="finanzas-config"
          options={{ title: 'Configuración financiera', href: null }}
        />
        <Tabs.Screen
          name="obligaciones"
          options={{ title: 'Obligaciones', href: null }}
        />
        <Tabs.Screen
          name="cobros"
          options={{ title: 'Cobros', href: null }}
        />
        <Tabs.Screen
          name="egresos"
          options={{ title: 'Egresos', href: null }}
        />
        <Tabs.Screen
          name="gestion"
          options={{ title: 'Gestión', href: esAdmin ? undefined : null }}
        />
        <Tabs.Screen
          name="personal"
          options={{ title: 'Personal', href: null }}
        />
        <Tabs.Screen
          name="asistencia-global"
          options={{ title: 'Asistencia global', href: null }}
        />
        <Tabs.Screen
          name="auditoria"
          options={{ title: 'Auditoría', href: null }}
        />
        <Tabs.Screen
          name="reportes"
          options={{ title: 'Reportes', href: null }}
        />
        <Tabs.Screen
          name="asistencia"
          options={{
            title: 'Asistencia',
            href: !esAdmin && !esSuperadminGlobal ? undefined : null,
          }}
        />
        <Tabs.Screen
          name="academias"
          options={{
            title: 'Academias',
            href: esSuperadminGlobal ? undefined : null,
          }}
        />
        <Tabs.Screen
          name="academia-detalle"
          options={{ title: 'Ficha de academia', href: null }}
        />
        <Tabs.Screen
          name="auditoria-global"
          options={{
            title: 'Auditoría global',
            href: esSuperadminGlobal ? undefined : null,
          }}
        />
        <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
      </Tabs>
    </>
  );
}

import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
  JetBrainsMono_700Bold,
} from '@expo-google-fonts/jetbrains-mono';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../src/shared/api/queryClient';
import { ThemeProvider, useTheme } from '../src/shared/theme/ThemeContext';
import { TourOverlay } from '../src/shared/components/tour/TourOverlay';
import { TourProvider } from '../src/shared/components/tour/TourContext';
import { AuthProvider, useAuth } from '../src/features/auth/context/AuthContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

function NavegadorRaiz({ fuentesListas }) {
  const { estaAutenticado, cargandoSesion } = useAuth();
  const { colors } = useTheme();
  const segments = useSegments();
  const router = useRouter();

  const listo = fuentesListas && !cargandoSesion;

  useEffect(() => {
    if (listo) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [listo]);

  useEffect(() => {
    if (!listo) {
      return;
    }

    const enGrupoAuth = segments[0] === '(auth)';

    if (!estaAutenticado && !enGrupoAuth) {
      router.replace('/(auth)/login');
    } else if (estaAutenticado && enGrupoAuth) {
      router.replace('/(app)');
    }
  }, [listo, estaAutenticado, segments, router]);

  if (!listo) {
    return (
      <View style={[styles.carga, { backgroundColor: colors.bgCanvas }]}>
        <ActivityIndicator size="large" color={colors.brandInteractive} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bgCanvas },
      }}
    />
  );
}

export default function RootLayout() {
  const [fuentesCargadas, errorFuentes] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
  });

  const fuentesListas = fuentesCargadas || Boolean(errorFuentes);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <TourProvider>
              <NavegadorRaiz fuentesListas={fuentesListas} />
              <TourOverlay />
            </TourProvider>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  carga: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

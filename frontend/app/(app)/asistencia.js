import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ClipboardCheck } from 'lucide-react-native';
import { ScreenHeader } from '../../src/shared/components/ScreenHeader';
import { StateView } from '../../src/shared/components/StateView';
import { SPACING } from '../../src/shared/theme/tokens';
import { useTheme } from '../../src/shared/theme/ThemeContext';

export default function AsistenciaRoute() {
  const { colors } = useTheme();

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        indicadorMarca
        titulo="Asistencia"
        subtitulo="Pase de lista offline-first en cancha"
      />
      <View style={styles.cuerpo}>
        <StateView
          estado="empty"
          titulo="Módulo reservado para Fase 4"
          mensaje="Permitirá registrar sesiones de práctica sin conexión y sincronizar con el servidor."
          icono={<ClipboardCheck size={24} strokeWidth={1.75} color={colors.brandInteractive} />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
  },
  cuerpo: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
    paddingBottom: 110,
  },
});

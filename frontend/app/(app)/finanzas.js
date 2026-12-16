import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Wallet } from 'lucide-react-native';
import { ScreenHeader } from '../../src/shared/components/ScreenHeader';
import { StateView } from '../../src/shared/components/StateView';
import { SPACING } from '../../src/shared/theme/tokens';
import { useTheme } from '../../src/shared/theme/ThemeContext';

export default function FinanzasRoute() {
  const { colors } = useTheme();

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        indicadorMarca
        titulo="Finanzas"
        subtitulo="Cobranzas USD / VES, tasa BCV y saldo a favor"
      />
      <View style={styles.cuerpo}>
        <StateView
          estado="empty"
          titulo="Módulo reservado para Fase 5"
          mensaje="Gestionará obligaciones, pagos familiares bimonetarios, pronto-pago y egresos."
          icono={<Wallet size={24} strokeWidth={1.75} color={colors.brandInteractive} />}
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

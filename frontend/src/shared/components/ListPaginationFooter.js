import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';

export function ListPaginationFooter({
  cargados = 0,
  total = 0,
  cargandoMas = false,
  tieneMas = false,
}) {
  const { colors } = useTheme();

  if (!cargandoMas && cargados === 0) {
    return null;
  }

  const totalMostrar = Math.max(total, cargados);

  return (
    <View style={styles.contenedor}>
      {cargandoMas ? (
        <View style={styles.filaCarga}>
          <ActivityIndicator size="small" color={colors.brandInteractive} />
          <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
            Cargando más registros...
          </Text>
        </View>
      ) : null}

      <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
        Mostrando {cargados} de {totalMostrar}
        {!tieneMas && cargados > 0 && totalMostrar > 0 ? ' · Fin de la lista' : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    gap: SPACING.xs + 2,
  },
  filaCarga: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
});

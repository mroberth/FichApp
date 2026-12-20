import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { formatearUsd } from '../../finanzas/validators/finanzasValidator';

export function BarrasHorizontalesView({
  items = [],
  colorBarra = null,
  textoVacio = 'No hay registros en este período.',
}) {
  const { colors } = useTheme();
  const rellenoColor = colorBarra || colors.brandInteractive;

  if (!items.length) {
    return (
      <View style={styles.vacio}>
        <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>{textoVacio}</Text>
      </View>
    );
  }

  return (
    <View style={styles.lista}>
      {items.map((item) => {
        const pct = Math.max(0, Math.min(100, Number(item.porcentaje ?? 0)));
        const anchoBarra = pct > 0 ? Math.max(3, pct) : 0;

        return (
          <View key={item.id} style={styles.fila}>
            <View style={styles.cabeceraFila}>
              <View style={styles.etiquetaGrupo}>
                <Text
                  style={[TYPOGRAPHY.bodyMedium, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {item.etiqueta}
                </Text>
                {item.subtitulo ? (
                  <Text
                    style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}
                    numberOfLines={1}
                  >
                    {item.subtitulo}
                  </Text>
                ) : null}
              </View>

              <View style={styles.valorGrupo}>
                <Text style={[TYPOGRAPHY.label, TABULAR_NUMS, { color: colors.textPrimary }]}>
                  {formatearUsd(item.montoUsd)}
                </Text>
                <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                  {Number(item.porcentaje ?? 0).toFixed(1)}%
                </Text>
              </View>
            </View>

            <View style={[styles.pista, { backgroundColor: colors.bgSubtle }]}>
              <View
                style={[
                  styles.relleno,
                  {
                    width: `${anchoBarra}%`,
                    backgroundColor: rellenoColor,
                  },
                ]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  lista: {
    gap: SPACING.md,
  },
  vacio: {
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  fila: {
    gap: SPACING.xs + 2,
  },
  cabeceraFila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  etiquetaGrupo: {
    flex: 1,
    gap: 1,
  },
  valorGrupo: {
    alignItems: 'flex-end',
    gap: 1,
  },
  pista: {
    height: 9,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  relleno: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
});

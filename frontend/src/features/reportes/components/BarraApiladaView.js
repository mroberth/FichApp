import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';

export function BarraApiladaView({
  segmentos = [],
  textoVacio = 'Sin registros disponibles para graficar.',
}) {
  const { colors } = useTheme();
  const total = segmentos.reduce((acc, seg) => acc + Number(seg.cantidad ?? 0), 0);

  if (total <= 0) {
    return (
      <View style={styles.vacio}>
        <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>{textoVacio}</Text>
      </View>
    );
  }

  return (
    <View style={styles.contenedor}>
      <View style={[styles.barra, { backgroundColor: colors.bgSubtle }]}>
        {segmentos
          .filter((s) => Number(s.cantidad ?? 0) > 0)
          .map((s) => (
            <View
              key={s.id}
              style={{
                flex: Number(s.cantidad),
                height: '100%',
                backgroundColor: s.color,
              }}
            />
          ))}
      </View>

      <View style={styles.cuadricula}>
        {segmentos.map((s) => {
          const cant = Number(s.cantidad ?? 0);
          const pct = ((cant / total) * 100).toFixed(1);
          return (
            <View
              key={s.id}
              style={[
                styles.celda,
                {
                  backgroundColor: colors.bgSubtle,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.filaTitulo}>
                <View style={[styles.punto, { backgroundColor: s.color }]} />
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]} numberOfLines={1}>
                  {s.etiqueta}
                </Text>
              </View>
              <Text style={[TYPOGRAPHY.cardTitle, TABULAR_NUMS, { color: colors.textPrimary }]}>
                {cant}
              </Text>
              <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                {s.subtitulo || `${pct}% del total`}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: SPACING.md,
  },
  vacio: {
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  barra: {
    height: 14,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
  },
  cuadricula: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  celda: {
    width: '48%',
    flexGrow: 1,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: 2,
  },
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
  },
  punto: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
  },
});

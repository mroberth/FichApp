import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';

export function MetricCard({
  etiqueta,
  valor,
  subtitulo,
  icono = null,
  estado = 'neutro',
  onPress,
  style,
}) {
  const { colors } = useTheme();

  const colorAcento =
    {
      neutro: colors.brandInteractive,
      exito: colors.success,
      advertencia: colors.warning,
      peligro: colors.danger,
      info: colors.info,
    }[estado] || colors.brandInteractive;

  const cuerpo = (
    <View
      style={[
        styles.tarjeta,
        {
          backgroundColor: colors.bgSurface,
          borderColor: colors.borderSubtle,
        },
        style,
      ]}
    >
      <View style={styles.filaSuperior}>
        <Text
          style={[TYPOGRAPHY.caption, styles.etiqueta, { color: colors.textSecondary }]}
          numberOfLines={1}
        >
          {etiqueta}
        </Text>
        {icono ? (
          <View style={[styles.cajaIcono, { backgroundColor: colors.bgSubtle }]}>
            {icono}
          </View>
        ) : null}
      </View>

      <Text
        style={[
          TYPOGRAPHY.h1,
          TABULAR_NUMS,
          styles.valor,
          { color: estado === 'neutro' ? colors.textPrimary : colorAcento },
        ]}
        numberOfLines={1}
      >
        {valor}
      </Text>

      {subtitulo ? (
        <Text
          style={[TYPOGRAPHY.caption, styles.subtitulo, { color: colors.textMuted }]}
          numberOfLines={1}
        >
          {subtitulo}
        </Text>
      ) : null}
    </View>
  );

  if (typeof onPress === 'function') {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [styles.flex, pressed && styles.presionado]}
      >
        {cuerpo}
      </Pressable>
    );
  }

  return <View style={styles.flex}>{cuerpo}</View>;
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  presionado: {
    opacity: 0.85,
  },
  tarjeta: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md + 2,
    justifyContent: 'space-between',
    minHeight: 108,
  },
  filaSuperior: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  etiqueta: {
    flex: 1,
  },
  cajaIcono: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valor: {
    marginTop: SPACING.sm,
  },
  subtitulo: {
    marginTop: SPACING.xs,
  },
});

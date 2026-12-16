import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACING, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';

export function Badge({ etiqueta, variante = 'neutro', onPress, style }) {
  const { colors } = useTheme();

  const paletas = {
    neutro: {
      fondo: colors.bgSubtle,
      borde: colors.borderSubtle,
      texto: colors.textSecondary,
    },
    marca: {
      fondo: colors.brandPrimarySoft,
      borde: colors.borderSubtle,
      texto: colors.brandInteractive,
    },
    acento: {
      fondo: colors.brandAccent,
      borde: colors.brandAccent,
      texto: colors.textOnAccent,
    },
    exito: {
      fondo: colors.successBg,
      borde: colors.successBorder,
      texto: colors.success,
    },
    advertencia: {
      fondo: colors.warningBg,
      borde: colors.warningBorder,
      texto: colors.warning,
    },
    peligro: {
      fondo: colors.dangerBg,
      borde: colors.dangerBorder,
      texto: colors.danger,
    },
    info: {
      fondo: colors.infoBg,
      borde: colors.infoBorder,
      texto: colors.info,
    },
  };

  const paleta = paletas[variante] || paletas.neutro;

  const contenido = (
    <View
      style={[
        styles.caja,
        {
          backgroundColor: paleta.fondo,
          borderColor: paleta.borde,
        },
        style,
      ]}
    >
      <Text style={[TYPOGRAPHY.badge, { color: paleta.texto }]} numberOfLines={1}>
        {etiqueta}
      </Text>
    </View>
  );

  if (typeof onPress === 'function') {
    return (
      <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button">
        {contenido}
      </Pressable>
    );
  }

  return contenido;
}

const styles = StyleSheet.create({
  caja: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
});

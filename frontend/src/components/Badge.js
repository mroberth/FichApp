// src/components/Badge.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '../theme/tokens';
import { Icono } from './Icons';

const VARIANTES = {
  success: {
    fondo: COLORS.successBg,
    texto: COLORS.asistioText,
  },
  warning: {
    fondo: COLORS.warningBg,
    texto: COLORS.warningText,
  },
  danger: {
    fondo: COLORS.dangerBg,
    texto: COLORS.noAsistioText,
  },
  primary: {
    fondo: COLORS.brandPrimarySoft,
    texto: COLORS.brandPrimary,
  },
  accent: {
    fondo: COLORS.brandAccent,
    texto: COLORS.textOnAccent,
  },
  neutral: {
    fondo: COLORS.bgSubtle,
    texto: COLORS.textSecondary,
  },
};

/**
 * Etiqueta de estado institucional. Si recibe `onPress`, actúa como control táctil
 * para acciones secundarias como activar o inactivar registros.
 */
export const Badge = ({
  texto,
  variante = 'neutral',
  icono = null,
  onPress = null,
  accessibilityLabel,
  style,
}) => {
  const esquema = VARIANTES[variante] || VARIANTES.neutral;

  const contenido = (
    <>
      {Boolean(icono) && (
        <Icono nombre={icono} size={13} color={esquema.texto} />
      )}
      <Text style={[styles.texto, { color: esquema.texto }]} numberOfLines={1}>
        {texto}
      </Text>
    </>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        style={[styles.base, { backgroundColor: esquema.fondo }, style]}
        onPress={onPress}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || texto}
      >
        {contenido}
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.base, { backgroundColor: esquema.fondo }, style]}>
      {contenido}
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.sm,
  },
  texto: {
    ...TYPOGRAPHY.badge,
  },
});

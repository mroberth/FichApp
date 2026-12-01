// src/components/FloatingActionButton.js
import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, RADIUS, SHADOWS } from '../theme/tokens';
import { IconoMas } from './Icons';

/**
 * Botón flotante único de creación en Verde Lima Cinético (#B9E44A).
 * Posicionado a bottom: 112 para evitar solaparse con BottomNavBar en Android.
 */
export const FloatingActionButton = ({
  onPress,
  accessibilityLabel = 'Crear nuevo registro',
  deshabilitado = false,
  style,
}) => {
  return (
    <TouchableOpacity
      style={[styles.fab, deshabilitado && styles.deshabilitado, style]}
      onPress={onPress}
      disabled={deshabilitado}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <IconoMas size={26} color={COLORS.textOnAccent} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 112,
    width: 56,
    height: 56,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.brandAccent,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 90,
    ...SHADOWS.floating,
  },
  deshabilitado: {
    opacity: 0.5,
  },
});

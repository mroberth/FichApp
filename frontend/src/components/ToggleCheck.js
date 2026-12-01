// src/components/ToggleCheck.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS } from '../theme/tokens';
import { IconoCheck } from './Icons';

/**
 * Casilla booleana ergonómica para formularios dentro de FormModal.
 */
export const ToggleCheck = ({
  etiqueta,
  descripcion = null,
  valor = false,
  onCambiar,
  deshabilitado = false,
  style,
}) => {
  return (
    <TouchableOpacity
      style={[styles.fila, deshabilitado && styles.deshabilitado, style]}
      onPress={() => !deshabilitado && onCambiar && onCambiar(!valor)}
      activeOpacity={0.75}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: valor, disabled: deshabilitado }}
    >
      <View style={[styles.caja, valor && styles.cajaActiva]}>
        {valor && <IconoCheck size={14} color={COLORS.textOnPrimary} />}
      </View>

      <View style={styles.columnaTexto}>
        <Text style={styles.etiqueta}>{etiqueta}</Text>
        {Boolean(descripcion) && <Text style={styles.descripcion}>{descripcion}</Text>}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  deshabilitado: {
    opacity: 0.6,
  },
  caja: {
    width: 22,
    height: 22,
    borderRadius: RADIUS.xs,
    borderWidth: 1.5,
    borderColor: COLORS.borderSubtle,
    backgroundColor: COLORS.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cajaActiva: {
    backgroundColor: COLORS.brandPrimary,
    borderColor: COLORS.brandPrimary,
  },
  columnaTexto: {
    flex: 1,
  },
  etiqueta: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  descripcion: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});

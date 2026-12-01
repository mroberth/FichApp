// src/components/MetricCard.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS, SHADOWS, TYPOGRAPHY } from '../theme/tokens';
import { Icono } from './Icons';

const COLORES_VALOR = {
  default: COLORS.brandPrimary,
  success: COLORS.success,
  warning: COLORS.warning,
  danger: COLORS.danger,
  accent: COLORS.textPrimary,
};

/**
 * Tarjeta uniforme para KPIs y contadores operativos.
 * Debe colocarse siempre dentro del área scrollable, nunca dentro de ScreenHeader.
 */
export const MetricCard = ({
  etiqueta,
  valor,
  detalle = null,
  variante = 'default',
  icono = null,
  centrado = false,
  style,
}) => {
  const colorValor = COLORES_VALOR[variante] || COLORES_VALOR.default;

  return (
    <View style={[styles.tarjeta, centrado && styles.tarjetaCentrada, style]}>
      <View style={[styles.filaValor, centrado && styles.filaCentrada]}>
        {Boolean(icono) && <Icono nombre={icono} size={18} color={colorValor} />}
        <Text style={[styles.valor, { color: colorValor }]} numberOfLines={1}>
          {valor}
        </Text>
      </View>

      <Text style={[styles.etiqueta, centrado && styles.textoCentrado]} numberOfLines={2}>
        {etiqueta}
      </Text>

      {Boolean(detalle) && (
        <Text style={[styles.detalle, centrado && styles.textoCentrado]} numberOfLines={1}>
          {detalle}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  tarjeta: {
    flex: 1,
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    ...SHADOWS.sm,
  },
  tarjetaCentrada: {
    alignItems: 'center',
  },
  filaValor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  filaCentrada: {
    justifyContent: 'center',
  },
  valor: {
    fontSize: 19,
    fontWeight: '800',
  },
  etiqueta: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  detalle: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
  },
  textoCentrado: {
    textAlign: 'center',
  },
});

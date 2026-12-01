// src/components/StateView.js
import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '../theme/tokens';
import { Icono } from './Icons';
import { Button } from './Button';

/**
 * Vista unificada para estados de carga inicial, lista vacía o error recuperable.
 */
export const StateView = ({
  tipo = 'empty', // 'loading' | 'empty' | 'error'
  titulo,
  mensaje = null,
  icono = null,
  textoAccion = null,
  onAccion = null,
  compacto = false,
  style,
}) => {
  if (tipo === 'loading') {
    return (
      <View style={[styles.contenedor, compacto && styles.compacto, style]}>
        <ActivityIndicator size="large" color={COLORS.brandPrimary} />
        {Boolean(titulo) && <Text style={styles.textoCarga}>{titulo}</Text>}
      </View>
    );
  }

  const esError = tipo === 'error';
  const iconoEfectivo = icono || (esError ? 'alerta' : 'vacio');
  const colorIcono = esError ? COLORS.danger : COLORS.textMuted;

  return (
    <View
      style={[
        styles.contenedor,
        compacto ? styles.tarjetaCompacta : styles.pantallaCompleta,
        style,
      ]}
    >
      <View style={[styles.circuloIcono, esError && styles.circuloIconoError]}>
        <Icono nombre={iconoEfectivo} size={28} color={colorIcono} />
      </View>

      <Text style={styles.titulo}>{titulo}</Text>

      {Boolean(mensaje) && <Text style={styles.mensaje}>{mensaje}</Text>}

      {Boolean(textoAccion && onAccion) && (
        <Button
          titulo={textoAccion}
          onPress={onAccion}
          variante="outline"
          style={styles.botonAccion}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  contenedor: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  pantallaCompleta: {
    flex: 1,
    paddingVertical: SPACING.xxl,
  },
  compacto: {
    paddingVertical: SPACING.lg,
  },
  tarjetaCompacta: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  circuloIcono: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  circuloIconoError: {
    backgroundColor: COLORS.dangerBg,
  },
  textoCarga: {
    marginTop: SPACING.md,
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  titulo: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  mensaje: {
    marginTop: SPACING.xs,
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  botonAccion: {
    marginTop: SPACING.base,
    minHeight: 42,
    paddingHorizontal: SPACING.lg,
  },
});

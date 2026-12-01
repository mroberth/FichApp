// src/components/Button.js
import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS } from '../theme/tokens';

export const Button = ({
  titulo,
  onPress,
  cargando = false,
  deshabilitado = false,
  variante = 'primary',
  style,
}) => {
  const estaInactivo = deshabilitado || cargando;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        variante === 'primary' && styles.primario,
        variante === 'outline' && styles.outline,
        estaInactivo && styles.deshabilitado,
        style,
      ]}
      onPress={onPress}
      disabled={estaInactivo}
      activeOpacity={0.8}
    >
      {cargando ? (
        <ActivityIndicator
          size="small"
          color={variante === 'primary' ? COLORS.brandAccent : COLORS.brandPrimary}
        />
      ) : (
        <Text
          style={[
            styles.texto,
            variante === 'primary' && styles.textoPrimario,
            variante === 'outline' && styles.textoOutline,
            estaInactivo && styles.textoDeshabilitado,
          ]}
        >
          {titulo}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.base,
    flexDirection: 'row',
  },
  primario: {
    backgroundColor: COLORS.brandPrimary,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: COLORS.brandPrimary,
  },
  deshabilitado: {
    backgroundColor: COLORS.bgSubtle,
    borderColor: COLORS.borderSubtle,
  },
  texto: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  textoPrimario: {
    color: COLORS.textOnPrimary,
  },
  textoOutline: {
    color: COLORS.brandPrimary,
  },
  textoDeshabilitado: {
    color: COLORS.textMuted,
  },
});

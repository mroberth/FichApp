// src/components/Toast.js
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../theme/tokens';

export const Toast = ({
  visible,
  mensaje,
  tipo = 'success',
  duracion = 3500,
  onCerrar,
}) => {
  const animacionY = useRef(new Animated.Value(-100)).current;
  const opacidad = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let timer;
    if (visible) {
      Animated.parallel([
        Animated.spring(animacionY, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 4,
        }),
        Animated.timing(opacidad, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      timer = setTimeout(() => {
        ocultar();
      }, duracion);
    } else {
      ocultar();
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [visible]);

  const ocultar = () => {
    Animated.parallel([
      Animated.timing(animacionY, {
        toValue: -100,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacidad, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (onCerrar) onCerrar();
    });
  };

  if (!visible && opacidad._value === 0) {
    return null;
  }

  const obtenerColorBorde = () => {
    switch (tipo) {
      case 'success':
        return COLORS.success;
      case 'error':
        return COLORS.danger;
      case 'warning':
        return COLORS.warning;
      case 'info':
      default:
        return COLORS.brandPrimary;
    }
  };

  const obtenerIcono = () => {
    switch (tipo) {
      case 'success':
        return '✓';
      case 'error':
        return '✕';
      case 'warning':
        return '⚠';
      case 'info':
      default:
        return 'ℹ';
    }
  };

  return (
    <Animated.View
      style={[
        styles.contenedor,
        {
          transform: [{ translateY: animacionY }],
          opacity: opacidad,
        },
      ]}
      pointerEvents={visible ? 'auto' : 'none'}
    >
      <View style={[styles.tarjetaToast, { borderLeftColor: obtenerColorBorde() }]}>
        <View style={[styles.iconoCirculo, { backgroundColor: obtenerColorBorde() }]}>
          <Text style={styles.textoIcono}>{obtenerIcono()}</Text>
        </View>

        <Text style={styles.textoMensaje} numberOfLines={2}>
          {mensaje}
        </Text>

        <TouchableOpacity onPress={ocultar} style={styles.botonCerrar}>
          <Text style={styles.textoCerrar}>✕</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  contenedor: {
    position: 'absolute',
    top: 50,
    left: SPACING.base,
    right: SPACING.base,
    zIndex: 9999,
  },
  tarjetaToast: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderLeftWidth: 4,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.base,
    flexDirection: 'row',
    alignItems: 'center',
    ...SHADOWS.floating,
  },
  iconoCirculo: {
    width: 24,
    height: 24,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  textoIcono: {
    color: COLORS.textOnPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  textoMensaje: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  botonCerrar: {
    paddingLeft: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  textoCerrar: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
});

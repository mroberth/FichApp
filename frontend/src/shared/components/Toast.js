import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react-native';
import { RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';

export function Toast({ visible, mensaje, variante = 'info', duracion = 3500, onCerrar }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!visible || !duracion) {
      return undefined;
    }
    const timer = setTimeout(() => {
      onCerrar?.();
    }, duracion);
    return () => clearTimeout(timer);
  }, [visible, duracion, onCerrar]);

  if (!visible || !mensaje) {
    return null;
  }

  const configuracion = {
    success: {
      fondo: colors.successBg,
      borde: colors.successBorder,
      tinta: colors.success,
      Icono: CheckCircle2,
    },
    error: {
      fondo: colors.dangerBg,
      borde: colors.dangerBorder,
      tinta: colors.danger,
      Icono: AlertCircle,
    },
    warning: {
      fondo: colors.warningBg,
      borde: colors.warningBorder,
      tinta: colors.warning,
      Icono: TriangleAlert,
    },
    info: {
      fondo: colors.infoBg,
      borde: colors.infoBorder,
      tinta: colors.info,
      Icono: Info,
    },
  }[variante] || {
    fondo: colors.infoBg,
    borde: colors.infoBorder,
    tinta: colors.info,
    Icono: Info,
  };

  const { Icono } = configuracion;

  return (
    <View
      style={[styles.envoltura, { top: insets.top + SPACING.md }]}
      pointerEvents="box-none"
    >
      <View
        style={[
          styles.caja,
          SHADOWS.floating,
          {
            backgroundColor: configuracion.fondo,
            borderColor: configuracion.borde,
          },
        ]}
      >
        <Icono size={20} strokeWidth={1.75} color={configuracion.tinta} />
        <Text style={[TYPOGRAPHY.bodyMedium, styles.texto, { color: configuracion.tinta }]}>
          {mensaje}
        </Text>
        <Pressable
          onPress={onCerrar}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Cerrar aviso"
          style={styles.botonCerrar}
        >
          <X size={16} strokeWidth={2} color={configuracion.tinta} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  envoltura: {
    position: 'absolute',
    left: SPACING.base,
    right: SPACING.base,
    zIndex: 999,
    elevation: 20,
  },
  caja: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  texto: {
    flex: 1,
  },
  botonCerrar: {
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

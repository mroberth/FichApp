import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { RADIUS, SPACING, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';

export function ToggleCheck({
  etiqueta,
  descripcion,
  valor = false,
  onCambiar,
  deshabilitado = false,
  style,
}) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={() => {
        if (!deshabilitado) {
          onCambiar?.(!valor);
        }
      }}
      disabled={deshabilitado}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: Boolean(valor), disabled: deshabilitado }}
      accessibilityLabel={etiqueta}
      style={({ pressed }) => [
        styles.fila,
        pressed && !deshabilitado && styles.presionado,
        deshabilitado && styles.deshabilitado,
        style,
      ]}
    >
      <View
        style={[
          styles.caja,
          {
            backgroundColor: valor ? colors.brandInteractive : colors.bgSurface,
            borderColor: valor ? colors.brandInteractive : colors.borderStrong,
          },
        ]}
      >
        {valor ? <Check size={14} strokeWidth={2.5} color={colors.textOnPrimary} /> : null}
      </View>

      <View style={styles.textos}>
        <Text style={[TYPOGRAPHY.bodyMedium, { color: colors.textPrimary }]}>{etiqueta}</Text>
        {descripcion ? (
          <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
            {descripcion}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    gap: SPACING.sm + 2,
  },
  presionado: {
    opacity: 0.78,
  },
  deshabilitado: {
    opacity: 0.5,
  },
  caja: {
    width: 22,
    height: 22,
    borderRadius: RADIUS.xs,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: {
    flex: 1,
    gap: 2,
  },
});

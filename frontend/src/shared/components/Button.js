import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACING, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';

export function Button({
  titulo,
  onPress,
  variante = 'primario',
  cargando = false,
  deshabilitado = false,
  iconoIzquierdo = null,
  anchoCompleto = true,
  style,
}) {
  const { colors } = useTheme();
  const inactivo = deshabilitado || cargando;

  const obtenerColores = (presionado) => {
    switch (variante) {
      case 'secundario':
        return {
          fondo: presionado ? colors.bgSubtle : colors.bgSurface,
          borde: colors.borderStrong,
          texto: colors.textPrimary,
          grosorBorde: 1,
        };
      case 'acento':
        return {
          fondo: presionado ? colors.brandPrimaryDark : colors.brandAccent,
          borde: colors.brandAccent,
          texto: colors.textOnAccent,
          grosorBorde: 0,
        };
      case 'fantasma':
        return {
          fondo: presionado ? colors.brandPrimarySoft : 'transparent',
          borde: 'transparent',
          texto: colors.brandInteractive,
          grosorBorde: 0,
        };
      case 'peligro':
        return {
          fondo: presionado ? colors.dangerBg : colors.bgSurface,
          borde: colors.dangerBorder,
          texto: colors.danger,
          grosorBorde: 1,
        };
      case 'primario':
      default:
        return {
          fondo: presionado ? colors.brandPrimaryDark : colors.brandPrimary,
          borde: colors.brandPrimary,
          texto: colors.textOnPrimary,
          grosorBorde: 0,
        };
    }
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={inactivo}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      style={({ pressed }) => {
        const paleta = obtenerColores(pressed && !inactivo);
        return [
          styles.boton,
          anchoCompleto && styles.anchoCompleto,
          {
            backgroundColor: paleta.fondo,
            borderColor: paleta.borde,
            borderWidth: paleta.grosorBorde,
            opacity: inactivo ? 0.55 : 1,
          },
          style,
        ];
      }}
    >
      {({ pressed }) => {
        const paleta = obtenerColores(pressed && !inactivo);
        return (
          <View style={styles.contenido}>
            {cargando ? (
              <ActivityIndicator size="small" color={paleta.texto} />
            ) : (
              <>
                {iconoIzquierdo ? <View style={styles.icono}>{iconoIzquierdo}</View> : null}
                <Text style={[TYPOGRAPHY.label, styles.texto, { color: paleta.texto }]}>
                  {titulo}
                </Text>
              </>
            )}
          </View>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  anchoCompleto: {
    width: '100%',
  },
  contenido: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icono: {
    marginRight: SPACING.sm,
  },
  texto: {
    fontSize: 15,
    lineHeight: 20,
  },
});

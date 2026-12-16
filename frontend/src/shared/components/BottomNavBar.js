import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONT_FAMILIES, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';

export function BottomNavBar({ state, navigation, destinos = [], mapaPadres = {} }) {
  const { colors, esOscuro } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const rutaActiva = state?.routes?.[state.index]?.name;
  const rutaPadreActiva = mapaPadres[rutaActiva] || rutaActiva;
  const colorActivo = esOscuro ? colors.brandAccent : colors.brandInteractive;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.envoltura,
        { paddingBottom: Math.max(insets.bottom, SPACING.sm) + SPACING.xs },
      ]}
    >
      <View
        style={[
          styles.barra,
          SHADOWS.floating,
          {
            backgroundColor: colors.bgSurface,
            borderColor: colors.borderSubtle,
          },
        ]}
      >
        {destinos.map((destino) => {
          const estaActiva = rutaPadreActiva === destino.ruta;
          const estaExactamenteEnDestino = rutaActiva === destino.ruta;
          const Icono = destino.Icono;

          const manejarToque = () => {
            if (estaExactamenteEnDestino) {
              return;
            }

            if (destino.href) {
              router.navigate(destino.href);
              return;
            }

            if (typeof navigation?.navigate === 'function') {
              navigation.navigate(destino.ruta);
            }
          };

          return (
            <Pressable
              key={destino.ruta}
              onPress={manejarToque}
              accessibilityRole="tab"
              accessibilityState={{ selected: estaActiva }}
              accessibilityLabel={destino.etiqueta}
              style={styles.celda}
            >
              <View
                style={[
                  styles.pildora,
                  estaActiva && { backgroundColor: colors.brandPrimarySoft },
                ]}
              >
                <Icono
                  size={20}
                  strokeWidth={estaActiva ? 2 : 1.75}
                  color={estaActiva ? colorActivo : colors.textMuted}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.etiqueta,
                    {
                      color: estaActiva ? colorActivo : colors.textMuted,
                      fontFamily: estaActiva ? FONT_FAMILIES.bold : FONT_FAMILIES.medium,
                    },
                  ]}
                >
                  {destino.etiqueta}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  envoltura: {
    position: 'absolute',
    left: SPACING.base,
    right: SPACING.base,
    bottom: 0,
  },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    paddingHorizontal: SPACING.xs + 2,
    paddingVertical: SPACING.xs + 2,
  },
  celda: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  pildora: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xs + 2,
    paddingHorizontal: SPACING.xs,
    borderRadius: 20,
    overflow: 'hidden',
    gap: 3,
  },
  etiqueta: {
    fontSize: 11,
    lineHeight: 13,
  },
});

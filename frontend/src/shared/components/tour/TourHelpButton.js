import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { HelpCircle } from 'lucide-react-native';
import { RADIUS } from '../../theme/tokens';
import { useTheme } from '../../theme/ThemeContext';

export function TourHelpButton({
  onPress,
  variante = 'compact',
  accessibilityLabel = 'Abrir ayuda interactiva',
}) {
  const { colors } = useTheme();
  const esHero = variante === 'hero';

  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.boton,
        esHero
          ? { backgroundColor: colors.overlayLight }
          : {
              backgroundColor: colors.bgSubtle,
              borderColor: colors.borderSubtle,
              borderWidth: 1,
            },
        pressed && styles.presionado,
      ]}
    >
      <HelpCircle
        size={18}
        strokeWidth={1.75}
        color={esHero ? colors.textOnHero : colors.textPrimary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presionado: {
    opacity: 0.78,
  },
});

import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';
import { RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';

export function FloatingActionButton({ onPress, accessibilityLabel = 'Crear nuevo registro', style }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.fab,
        SHADOWS.floating,
        {
          backgroundColor: colors.brandAccent,
          bottom: Math.max(insets.bottom, SPACING.sm) + 92,
          opacity: pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        },
        style,
      ]}
    >
      <Plus size={24} strokeWidth={2.25} color={colors.textOnAccent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: SPACING.lg,
    width: 56,
    height: 56,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 40,
  },
});

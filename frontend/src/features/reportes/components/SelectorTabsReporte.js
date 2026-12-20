import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';

const TABS = [
  { id: 'finanzas', etiqueta: 'Finanzas' },
  { id: 'asistencia', etiqueta: 'Asistencia' },
  { id: 'deportivo', etiqueta: 'Deportivo' },
];

export function SelectorTabsReporte({ tabActiva, onCambiarTab }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.contenedor, { backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle }]}>
      {TABS.map((tab) => {
        const activa = tabActiva === tab.id;
        return (
          <Pressable
            key={tab.id}
            onPress={() => onCambiarTab(tab.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: activa }}
            style={[
              styles.tab,
              activa && {
                backgroundColor: colors.bgSurface,
                borderColor: colors.borderSubtle,
                borderWidth: 1,
              },
            ]}
          >
            <Text
              style={[
                TYPOGRAPHY.label,
                { color: activa ? colors.brandInteractive : colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {tab.etiqueta}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    gap: 4,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xs + 3,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.full,
    minHeight: 36,
  },
});

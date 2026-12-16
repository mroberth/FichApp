import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { RADIUS, SPACING, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';

export function SearchFilterBar({
  busqueda = '',
  onCambiarBusqueda,
  placeholder = 'Buscar...',
  filtros = [],
  filtroActivo,
  onCambiarFiltro,
  filtroExtra = null,
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.banda,
        {
          backgroundColor: colors.bgSurface,
          borderBottomColor: colors.borderSubtle,
        },
      ]}
    >
      <View style={styles.filaSuperior}>
        <View
          style={[
            styles.cajaBusqueda,
            {
              backgroundColor: colors.bgSubtle,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          <Search size={18} strokeWidth={1.75} color={colors.textMuted} />
          <TextInput
            value={busqueda}
            onChangeText={onCambiarBusqueda}
            placeholder={placeholder}
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={[TYPOGRAPHY.bodyMedium, styles.inputBusqueda, { color: colors.textPrimary }]}
          />
          {busqueda ? (
            <Pressable
              onPress={() => onCambiarBusqueda?.('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
              style={styles.botonLimpiar}
            >
              <X size={16} strokeWidth={2} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {filtroExtra ? <View style={styles.filtroExtra}>{filtroExtra}</View> : null}
      </View>

      {filtros.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filaPildoras}
        >
          {filtros.map((item) => {
            const activo = item.valor === filtroActivo;
            return (
              <Pressable
                key={String(item.valor)}
                onPress={() => onCambiarFiltro?.(item.valor)}
                accessibilityRole="button"
                accessibilityState={{ selected: activo }}
                style={[
                  styles.pildora,
                  {
                    backgroundColor: activo ? colors.brandPrimarySoft : colors.bgSurface,
                    borderColor: activo ? colors.brandInteractive : colors.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    TYPOGRAPHY.caption,
                    {
                      color: activo ? colors.brandInteractive : colors.textSecondary,
                    },
                  ]}
                >
                  {item.etiqueta}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banda: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    gap: SPACING.sm + 2,
  },
  filaSuperior: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  cajaBusqueda: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
  },
  inputBusqueda: {
    flex: 1,
    minHeight: 42,
    paddingVertical: SPACING.xs,
  },
  botonLimpiar: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filtroExtra: {
    width: 126,
  },
  filaPildoras: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  pildora: {
    minHeight: 34,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

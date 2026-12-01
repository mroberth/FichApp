// src/components/SearchFilterBar.js
import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '../theme/tokens';
import { Input } from './Input';
import { Select } from './Select';

/**
 * Banda fija de búsqueda y filtros ubicada debajo de ScreenHeader.
 * Soporta buscador sin contador, selectores múltiples en fila y filtros tipo píldora.
 */
export const SearchFilterBar = ({
  busqueda = '',
  onCambiarBusqueda = null,
  placeholder = 'Buscar...',
  selectores = [],
  filtrosPildora = [],
  filtroActivo = null,
  onSeleccionarFiltro = null,
  style,
}) => {
  const tieneFiltrosDebajo = selectores.length > 0 || filtrosPildora.length > 0;
  const usarScrollHorizontal = filtrosPildora.length > 4;

  if (!onCambiarBusqueda && !tieneFiltrosDebajo) {
    return null;
  }

  const renderPildora = (f) => {
    const activo = filtroActivo === f.id;
    return (
      <TouchableOpacity
        key={f.id}
        style={[
          styles.pildora,
          activo && styles.pildoraActiva,
          usarScrollHorizontal && styles.pildoraConMargen,
        ]}
        onPress={() => onSeleccionarFiltro && onSeleccionarFiltro(f.id)}
        activeOpacity={0.75}
      >
        <Text
          style={[styles.pildoraTexto, activo && styles.pildoraTextoActivo]}
          numberOfLines={1}
        >
          {f.etiqueta}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[
        styles.contenedor,
        onCambiarBusqueda && !tieneFiltrosDebajo && styles.soloBuscador,
        style,
      ]}
    >
      {Boolean(onCambiarBusqueda) && (
        <Input
          placeholder={placeholder}
          value={busqueda}
          onChangeText={onCambiarBusqueda}
          mostrarContador={false}
        />
      )}

      {selectores.length > 0 && (
        <View style={styles.filaSelectores}>
          {selectores.map((sel, idx) => (
            <View key={sel.etiqueta || idx} style={styles.columnaSelector}>
              {Boolean(sel.etiqueta) && (
                <Text style={styles.etiquetaSelector}>{sel.etiqueta}</Text>
              )}
              <Select
                valor={sel.valor}
                opciones={sel.opciones}
                onSeleccionar={sel.onSeleccionar}
                tituloModal={sel.tituloModal || sel.etiqueta || 'Filtrar'}
              />
            </View>
          ))}
        </View>
      )}

      {filtrosPildora.length > 0 &&
        (usarScrollHorizontal ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollPildoras}
          >
            {filtrosPildora.map(renderPildora)}
          </ScrollView>
        ) : (
          <View style={styles.filaPildoras}>{filtrosPildora.map(renderPildora)}</View>
        ))}
    </View>
  );
};

const styles = StyleSheet.create({
  contenedor: {
    backgroundColor: COLORS.bgSurface,
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  soloBuscador: {
    // Input ya incorpora marginBottom: SPACING.base
    paddingBottom: 0,
  },
  filaSelectores: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  columnaSelector: {
    flex: 1,
  },
  etiquetaSelector: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  filaPildoras: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  scrollPildoras: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pildora: {
    paddingVertical: SPACING.xs + 2,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bgCanvas,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  pildoraConMargen: {
    marginRight: SPACING.sm,
  },
  pildoraActiva: {
    backgroundColor: COLORS.brandPrimary,
    borderColor: COLORS.brandPrimary,
  },
  pildoraTexto: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  pildoraTextoActivo: {
    color: COLORS.textOnPrimary,
  },
});

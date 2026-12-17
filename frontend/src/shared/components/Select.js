import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronDown, Search, X } from 'lucide-react-native';
import { RADIUS, SHADOWS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';

export function Select({
  etiqueta,
  valor,
  opciones = [],
  onSeleccionar,
  placeholder = 'Seleccionar',
  error,
  regla,
  deshabilitado = false,
  tituloModal,
  buscable = false,
  placeholderBusqueda = 'Buscar opción...',
  filtrosModal = [],
  filtrarPorChip,
  textoSinResultados = 'No se encontraron coincidencias.',
  style,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: altoVentana } = useWindowDimensions();

  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [chipActivo, setChipActivo] = useState(() =>
    filtrosModal.length > 0 ? filtrosModal[0].valor : 'todos'
  );
  const [alturaTeclado, setAlturaTeclado] = useState(0);

  useEffect(() => {
    if (!abierto) {
      setBusqueda('');
      setChipActivo(filtrosModal.length > 0 ? filtrosModal[0].valor : 'todos');
      setAlturaTeclado(0);
      return undefined;
    }

    if (!buscable) {
      return undefined;
    }

    const eventoMostrar = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const eventoOcultar = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const subMostrar = Keyboard.addListener(eventoMostrar, (evento) => {
      setAlturaTeclado(evento?.endCoordinates?.height || 0);
    });
    const subOcultar = Keyboard.addListener(eventoOcultar, () => setAlturaTeclado(0));

    return () => {
      subMostrar.remove();
      subOcultar.remove();
    };
  }, [abierto, buscable]);

  const opcionActiva = opciones.find((op) => op.valor === valor) || null;
  const tieneError = Boolean(error);

  const opcionesFiltradas = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return opciones.filter((opcion) => {
      if (
        filtrosModal.length > 0 &&
        typeof filtrarPorChip === 'function' &&
        !filtrarPorChip(opcion, chipActivo)
      ) {
        return false;
      }

      if (!termino) {
        return true;
      }

      const textoBase = [
        opcion.etiqueta || '',
        opcion.descripcion || '',
        opcion.textoBusqueda || '',
      ]
        .join(' ')
        .toLowerCase();

      return textoBase.includes(termino);
    });
  }, [opciones, busqueda, chipActivo, filtrosModal.length, filtrarPorChip]);

  const tecladoVisible = alturaTeclado > 0;
  const paddingInferiorAndroid = Platform.OS === 'android' ? alturaTeclado : 0;
  const altoMaximoHoja = tecladoVisible
    ? Math.max(260, altoVentana - alturaTeclado - insets.top - SPACING.md)
    : Math.round(altoVentana * (buscable ? 0.82 : 0.72));

  return (
    <View style={[styles.contenedor, style]}>
      {etiqueta ? (
        <Text style={[TYPOGRAPHY.label, styles.etiqueta, { color: colors.textSecondary }]}>
          {etiqueta}
        </Text>
      ) : null}

      <Pressable
        onPress={() => {
          if (!deshabilitado) {
            setAbierto(true);
          }
        }}
        disabled={deshabilitado}
        accessibilityRole="button"
        accessibilityLabel={etiqueta || placeholder}
        style={[
          styles.disparador,
          {
            backgroundColor: deshabilitado ? colors.bgSubtle : colors.bgSurface,
            borderColor: tieneError ? colors.borderError : colors.borderStrong,
            borderWidth: tieneError ? 1.5 : 1,
          },
        ]}
      >
        <Text
          numberOfLines={1}
          style={[
            TYPOGRAPHY.body,
            styles.textoValor,
            {
              color: opcionActiva
                ? deshabilitado
                  ? colors.textMuted
                  : colors.textPrimary
                : colors.textMuted,
            },
          ]}
        >
          {opcionActiva ? opcionActiva.etiqueta : placeholder}
        </Text>
        <ChevronDown size={18} strokeWidth={1.75} color={colors.textMuted} />
      </Pressable>

      {tieneError ? (
        <Text style={[TYPOGRAPHY.caption, styles.ayuda, { color: colors.danger }]}>{error}</Text>
      ) : regla ? (
        <Text style={[TYPOGRAPHY.caption, styles.ayuda, { color: colors.textMuted }]}>{regla}</Text>
      ) : null}

      <Modal
        visible={abierto}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setAbierto(false)}
      >
        <View
          style={[
            styles.fondo,
            {
              backgroundColor: colors.overlay,
              paddingBottom: paddingInferiorAndroid,
            },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setAbierto(false)} />

          <View
            style={[
              styles.hoja,
              SHADOWS.floating,
              {
                backgroundColor: colors.bgElevated,
                maxHeight: altoMaximoHoja,
                paddingBottom: tecladoVisible
                  ? SPACING.sm
                  : Math.max(insets.bottom, SPACING.base) + SPACING.lg,
              },
            ]}
          >
            <View style={[styles.indicador, { backgroundColor: colors.borderStrong }]} />

            <View style={[styles.cabeceraModal, { borderBottomColor: colors.borderSubtle }]}>
              <View style={styles.tituloBloque}>
                <Text style={[TYPOGRAPHY.h2, { color: colors.textPrimary }]} numberOfLines={1}>
                  {tituloModal || etiqueta || placeholder}
                </Text>
                {buscable ? (
                  <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}>
                    {opcionesFiltradas.length} de {opciones.length} disponibles
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={() => setAbierto(false)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Cerrar selector"
                style={styles.botonCerrar}
              >
                <X size={20} strokeWidth={1.75} color={colors.textMuted} />
              </Pressable>
            </View>

            {buscable ? (
              <View
                style={[
                  styles.bandaBusqueda,
                  {
                    backgroundColor: colors.bgElevated,
                    borderBottomColor: colors.borderSubtle,
                  },
                ]}
              >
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
                    onChangeText={setBusqueda}
                    placeholder={placeholderBusqueda}
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="search"
                    style={[
                      TYPOGRAPHY.bodyMedium,
                      styles.inputBusqueda,
                      { color: colors.textPrimary },
                    ]}
                  />
                  {busqueda ? (
                    <Pressable
                      onPress={() => setBusqueda('')}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel="Limpiar búsqueda"
                      style={styles.botonLimpiar}
                    >
                      <X size={16} strokeWidth={2} color={colors.textMuted} />
                    </Pressable>
                  ) : null}
                </View>

                {filtrosModal.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.filaChips}
                  >
                    {filtrosModal.map((chip) => {
                      const activo = chip.valor === chipActivo;
                      return (
                        <Pressable
                          key={String(chip.valor)}
                          onPress={() => setChipActivo(chip.valor)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: activo }}
                          style={[
                            styles.chip,
                            {
                              backgroundColor: activo
                                ? colors.brandPrimarySoft
                                : colors.bgSurface,
                              borderColor: activo
                                ? colors.brandInteractive
                                : colors.borderSubtle,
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
                            {chip.etiqueta}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : null}
              </View>
            ) : null}

            <FlatList
              data={opcionesFiltradas}
              keyExtractor={(opcion) => String(opcion.valor)}
              style={styles.lista}
              keyboardShouldPersistTaps="handled"
              initialNumToRender={16}
              maxToRenderPerBatch={20}
              ItemSeparatorComponent={() => (
                <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />
              )}
              ListEmptyComponent={
                <View style={styles.estadoVacio}>
                  <Text
                    style={[
                      TYPOGRAPHY.bodyMedium,
                      styles.textoVacio,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {textoSinResultados}
                  </Text>
                  {busqueda ||
                  (filtrosModal.length > 0 && chipActivo !== filtrosModal[0].valor) ? (
                    <Pressable
                      onPress={() => {
                        setBusqueda('');
                        if (filtrosModal.length > 0) {
                          setChipActivo(filtrosModal[0].valor);
                        }
                      }}
                      hitSlop={8}
                      style={styles.botonRestablecer}
                    >
                      <Text style={[TYPOGRAPHY.label, { color: colors.brandInteractive }]}>
                        Limpiar filtros
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              }
              renderItem={({ item: opcion }) => {
                const seleccionada = opcion.valor === valor;
                return (
                  <Pressable
                    onPress={() => {
                      onSeleccionar?.(opcion.valor);
                      setAbierto(false);
                    }}
                    style={({ pressed }) => [
                      styles.filaOpcion,
                      seleccionada && { backgroundColor: colors.brandPrimarySoft },
                      pressed && !seleccionada && { backgroundColor: colors.bgSubtle },
                    ]}
                  >
                    <View style={styles.textoOpcionBloque}>
                      <Text
                        style={[
                          TYPOGRAPHY.body,
                          {
                            color: seleccionada ? colors.brandInteractive : colors.textPrimary,
                          },
                        ]}
                      >
                        {opcion.etiqueta}
                      </Text>
                      {opcion.descripcion ? (
                        <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                          {opcion.descripcion}
                        </Text>
                      ) : null}
                    </View>
                    {seleccionada ? (
                      <Check size={18} strokeWidth={2} color={colors.brandInteractive} />
                    ) : null}
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    width: '100%',
  },
  etiqueta: {
    marginBottom: SPACING.xs + 2,
  },
  disparador: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
  },
  textoValor: {
    flex: 1,
  },
  ayuda: {
    marginTop: SPACING.xs,
  },
  fondo: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  hoja: {
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    overflow: 'hidden',
    flexShrink: 1,
  },
  indicador: {
    width: 40,
    height: 4,
    borderRadius: RADIUS.full,
    alignSelf: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  cabeceraModal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    gap: SPACING.md,
  },
  tituloBloque: {
    flex: 1,
    gap: 2,
  },
  botonCerrar: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bandaBusqueda: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    gap: SPACING.sm,
  },
  cajaBusqueda: {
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
  filaChips: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  chip: {
    minHeight: 34,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lista: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    flexShrink: 1,
  },
  estadoVacio: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  textoVacio: {
    textAlign: 'center',
  },
  botonRestablecer: {
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
  },
  filaOpcion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md + 2,
    borderRadius: RADIUS.md,
    minHeight: 50,
    gap: SPACING.md,
  },
  textoOpcionBloque: {
    flex: 1,
    gap: 2,
  },
  divisor: {
    height: 1,
    marginHorizontal: SPACING.sm,
  },
});

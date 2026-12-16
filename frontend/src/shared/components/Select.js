import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronDown, X } from 'lucide-react-native';
import { RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/tokens';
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
  style,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [abierto, setAbierto] = useState(false);

  const opcionActiva = opciones.find((op) => op.valor === valor) || null;
  const tieneError = Boolean(error);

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
        <View style={[styles.fondo, { backgroundColor: colors.overlay }]}>
          <Pressable style={styles.areaCierre} onPress={() => setAbierto(false)} />

          <View
            style={[
              styles.hoja,
              SHADOWS.floating,
              {
                backgroundColor: colors.bgElevated,
                paddingBottom: Math.max(insets.bottom, SPACING.base) + SPACING.lg,
              },
            ]}
          >
            <View style={[styles.indicador, { backgroundColor: colors.borderStrong }]} />

            <View style={[styles.cabeceraModal, { borderBottomColor: colors.borderSubtle }]}>
              <Text style={[TYPOGRAPHY.h2, { color: colors.textPrimary }]}>
                {tituloModal || etiqueta || placeholder}
              </Text>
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

            <ScrollView style={styles.lista} keyboardShouldPersistTaps="handled">
              {opciones.map((opcion, indice) => {
                const seleccionada = opcion.valor === valor;
                return (
                  <React.Fragment key={String(opcion.valor)}>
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
                    {indice < opciones.length - 1 ? (
                      <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />
                    ) : null}
                  </React.Fragment>
                );
              })}
            </ScrollView>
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
  areaCierre: {
    flex: 1,
  },
  hoja: {
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    maxHeight: '72%',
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
  },
  botonCerrar: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lista: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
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

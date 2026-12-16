import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertTriangle, X } from 'lucide-react-native';
import { RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';
import { Button } from './Button';

export function ConfirmBottomSheet({
  visible,
  titulo,
  mensaje,
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  varianteConfirmar = 'peligro',
  cargando = false,
  onConfirmar,
  onCerrar,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={Boolean(visible)}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={cargando ? undefined : onCerrar}
    >
      <View style={[styles.fondo, { backgroundColor: colors.overlay }]}>
        <Pressable
          style={styles.areaCierre}
          onPress={cargando ? undefined : onCerrar}
          accessibilityLabel="Cerrar confirmación"
        />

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

          <View style={styles.cabecera}>
            <View
              style={[
                styles.cajaIcono,
                {
                  backgroundColor:
                    varianteConfirmar === 'peligro' ? colors.dangerBg : colors.warningBg,
                },
              ]}
            >
              <AlertTriangle
                size={20}
                strokeWidth={1.75}
                color={varianteConfirmar === 'peligro' ? colors.danger : colors.warning}
              />
            </View>

            <View style={styles.bloqueTitulo}>
              <Text style={[TYPOGRAPHY.h2, { color: colors.textPrimary }]}>{titulo}</Text>
            </View>

            <Pressable
              onPress={cargando ? undefined : onCerrar}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              style={styles.botonCerrar}
            >
              <X size={20} strokeWidth={1.75} color={colors.textMuted} />
            </Pressable>
          </View>

          {mensaje ? (
            <Text style={[TYPOGRAPHY.body, styles.mensaje, { color: colors.textSecondary }]}>
              {mensaje}
            </Text>
          ) : null}

          <View style={styles.acciones}>
            <Button
              titulo={textoCancelar}
              variante="secundario"
              onPress={onCerrar}
              deshabilitado={cargando}
              style={styles.boton}
            />
            <Button
              titulo={textoConfirmar}
              variante={varianteConfirmar}
              onPress={onConfirmar}
              cargando={cargando}
              style={styles.boton}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  indicador: {
    width: 40,
    height: 4,
    borderRadius: RADIUS.full,
    alignSelf: 'center',
    marginBottom: SPACING.base,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  cajaIcono: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloqueTitulo: {
    flex: 1,
  },
  botonCerrar: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mensaje: {
    marginTop: SPACING.md,
    marginBottom: SPACING.xl,
  },
  acciones: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  boton: {
    flex: 1,
  },
});

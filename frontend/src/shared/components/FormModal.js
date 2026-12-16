import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, X } from 'lucide-react-native';
import { RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';
import { Button } from './Button';

export function FormModal({
  visible,
  titulo,
  subtitulo,
  errorGeneral,
  textoGuardar = 'Guardar',
  textoCancelar = 'Cancelar',
  guardando = false,
  puedeGuardar = true,
  onGuardar,
  onCerrar,
  children,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={Boolean(visible)}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={guardando ? undefined : onCerrar}
    >
      <KeyboardAvoidingView
        style={[styles.fondo, { backgroundColor: colors.overlay }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable
          style={styles.areaCierre}
          onPress={guardando ? undefined : onCerrar}
          accessibilityLabel="Cerrar formulario"
        />

        <View
          style={[
            styles.hoja,
            SHADOWS.floating,
            {
              backgroundColor: colors.bgElevated,
              maxHeight: '90%',
            },
          ]}
        >
          <View style={[styles.indicador, { backgroundColor: colors.borderStrong }]} />

          <View style={[styles.cabecera, { borderBottomColor: colors.borderSubtle }]}>
            <View style={styles.textosCabecera}>
              <Text style={[TYPOGRAPHY.h2, { color: colors.textPrimary }]}>{titulo}</Text>
              {subtitulo ? (
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  {subtitulo}
                </Text>
              ) : null}
            </View>

            <Pressable
              onPress={guardando ? undefined : onCerrar}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Cerrar formulario"
              style={styles.botonCerrar}
            >
              <X size={20} strokeWidth={1.75} color={colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.cuerpo}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {errorGeneral ? (
              <View
                accessibilityRole="alert"
                style={[
                  styles.bannerError,
                  {
                    backgroundColor: colors.dangerBg,
                    borderColor: colors.dangerBorder,
                  },
                ]}
              >
                <AlertCircle size={18} strokeWidth={1.75} color={colors.danger} />
                <Text style={[TYPOGRAPHY.caption, styles.textoError, { color: colors.danger }]}>
                  {errorGeneral}
                </Text>
              </View>
            ) : null}

            {children}
          </ScrollView>

          <View
            style={[
              styles.pie,
              {
                borderTopColor: colors.borderSubtle,
                backgroundColor: colors.bgElevated,
                paddingBottom: Math.max(insets.bottom, SPACING.base) + SPACING.lg,
              },
            ]}
          >
            <Button
              titulo={textoCancelar}
              variante="secundario"
              onPress={onCerrar}
              deshabilitado={guardando}
              style={styles.botonPie}
            />
            <Button
              titulo={textoGuardar}
              variante="primario"
              onPress={onGuardar}
              cargando={guardando}
              deshabilitado={!puedeGuardar}
              style={styles.botonPie}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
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
    overflow: 'hidden',
  },
  indicador: {
    width: 40,
    height: 4,
    borderRadius: RADIUS.full,
    alignSelf: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
  },
  textosCabecera: {
    flex: 1,
    gap: 2,
  },
  botonCerrar: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cuerpo: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.base,
    paddingBottom: SPACING.lg,
    gap: SPACING.base,
  },
  bannerError: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  textoError: {
    flex: 1,
  },
  pie: {
    flexDirection: 'row',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
  },
  botonPie: {
    flex: 1,
  },
});

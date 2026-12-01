// src/components/FormModal.js
import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { COLORS, SPACING, RADIUS, SHADOWS, TYPOGRAPHY } from '../theme/tokens';
import { Button } from './Button';
import { IconoCerrar } from './Icons';

/**
 * Molde único de formulario modal (Bottom Sheet) para creación y edición.
 */
export const FormModal = ({
  visible,
  titulo,
  subtitulo = null,
  textoGuardar = 'Guardar',
  textoCancelar = 'Cancelar',
  cargando = false,
  deshabilitadoGuardar = false,
  errorGeneral = null,
  onGuardar,
  onCerrar,
  children,
}) => {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onCerrar}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.areaExterior}
          activeOpacity={1}
          onPress={onCerrar}
        />

        <View style={styles.sheet}>
          <View style={styles.contenedorArrastre}>
            <View style={styles.pildoraArrastre} />
          </View>

          <View style={styles.cabecera}>
            <View style={styles.columnaTitulos}>
              <Text style={styles.titulo}>{titulo}</Text>
              {Boolean(subtitulo) && (
                <Text style={styles.subtitulo}>{subtitulo}</Text>
              )}
            </View>

            <TouchableOpacity
              onPress={onCerrar}
              style={styles.botonCerrar}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Cerrar formulario"
            >
              <IconoCerrar size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          {Boolean(errorGeneral) && (
            <View style={styles.bannerError}>
              <Text style={styles.textoError}>{errorGeneral}</Text>
            </View>
          )}

          <KeyboardAwareScrollView
            style={styles.scrollCuerpo}
            contentContainerStyle={styles.scrollContenido}
            enableOnAndroid={true}
            extraScrollHeight={24}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </KeyboardAwareScrollView>

          <View style={styles.pie}>
            <Button
              titulo={textoCancelar}
              onPress={onCerrar}
              variante="outline"
              deshabilitado={cargando}
              style={styles.botonPie}
            />
            <Button
              titulo={textoGuardar}
              onPress={onGuardar}
              cargando={cargando}
              deshabilitado={deshabilitadoGuardar}
              style={styles.botonPie}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  areaExterior: {
    flex: 1,
  },
  sheet: {
    backgroundColor: COLORS.bgSurface,
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    maxHeight: '92%',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
    ...SHADOWS.floating,
  },
  contenedorArrastre: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  pildoraArrastre: {
    width: 44,
    height: 5,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.borderSubtle,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  columnaTitulos: {
    flex: 1,
  },
  titulo: {
    ...TYPOGRAPHY.h2,
    color: COLORS.textPrimary,
  },
  subtitulo: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  botonCerrar: {
    padding: SPACING.xs,
  },
  bannerError: {
    backgroundColor: COLORS.dangerBg,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    marginBottom: SPACING.md,
  },
  textoError: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.danger,
  },
  scrollCuerpo: {
    flexGrow: 0,
  },
  scrollContenido: {
    paddingBottom: SPACING.sm,
  },
  pie: {
    flexDirection: 'row',
    gap: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  botonPie: {
    flex: 1,
  },
});

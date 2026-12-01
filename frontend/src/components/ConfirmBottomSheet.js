// src/components/ConfirmBottomSheet.js
import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../theme/tokens';
import { Button } from './Button';

export const ConfirmBottomSheet = ({
  visible,
  titulo,
  mensaje,
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  esDestructivo = false,
  cargando = false,
  onConfirmar,
  onCancelar,
}) => {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onCancelar}
    >
      <View style={styles.fondoTranslucido}>
        <TouchableOpacity
          style={styles.areaExterior}
          activeOpacity={1}
          onPress={onCancelar}
        />

        <View style={styles.hojaInferior}>
          {/* Píldora de arrastre superior */}
          <View style={styles.contenedorArrastre}>
            <View style={styles.pildoraArrastre} />
          </View>

          {/* Insignia visual */}
          <View
            style={[
              styles.circuloInsignia,
              esDestructivo ? styles.insigniaPeligro : styles.insigniaInformativa,
            ]}
          >
            <Text
              style={[
                styles.textoInsignia,
                esDestructivo ? styles.textoPeligro : styles.textoInformativo,
              ]}
            >
              {esDestructivo ? '⚠' : 'ℹ'}
            </Text>
          </View>

          <Text style={styles.titulo}>{titulo}</Text>
          <Text style={styles.mensaje}>{mensaje}</Text>

          <View style={styles.filaBotones}>
            <Button
              titulo={textoCancelar}
              onPress={onCancelar}
              variante="outline"
              deshabilitado={cargando}
              style={styles.boton}
            />

            <Button
              titulo={textoConfirmar}
              onPress={onConfirmar}
              cargando={cargando}
              style={[
                styles.boton,
                esDestructivo && styles.botonDestructivo,
              ]}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fondoTranslucido: {
    flex: 1,
    backgroundColor: 'rgba(28, 36, 32, 0.65)',
    justifyContent: 'flex-end',
  },
  areaExterior: {
    flex: 1,
  },
  hojaInferior: {
    backgroundColor: COLORS.bgSurface,
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
    alignItems: 'center',
    ...SHADOWS.floating,
  },
  contenedorArrastre: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
    marginBottom: SPACING.md,
  },
  pildoraArrastre: {
    width: 44,
    height: 5,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.borderSubtle,
  },
  circuloInsignia: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  insigniaPeligro: {
    backgroundColor: COLORS.noAsistioBg,
  },
  insigniaInformativa: {
    backgroundColor: COLORS.brandPrimarySoft,
  },
  textoInsignia: {
    fontSize: 22,
    fontWeight: '800',
  },
  textoPeligro: {
    color: COLORS.danger,
  },
  textoInformativo: {
    color: COLORS.brandPrimary,
  },
  titulo: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  mensaje: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: SPACING.xl,
    paddingHorizontal: SPACING.sm,
  },
  filaBotones: {
    flexDirection: 'row',
    gap: SPACING.md,
    width: '100%',
  },
  boton: {
    flex: 1,
  },
  botonDestructivo: {
    backgroundColor: COLORS.danger,
  },
});

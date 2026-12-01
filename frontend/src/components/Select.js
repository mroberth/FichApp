// src/components/Select.js
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../theme/tokens';

function IconoChevronAbajo({ color = COLORS.textSecondary }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 9L12 15L18 9"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function IconoCheck({ color = COLORS.brandPrimary }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M20 6L9 17L4 12"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export const Select = ({
  valor,
  opciones = [],
  onSeleccionar,
  tituloModal = 'Seleccionar una opción',
  placeholder = 'Seleccionar',
  anchoBoton = null,
  deshabilitado = false,
  style,
}) => {
  const [modalVisible, setModalVisible] = useState(false);

  // Normalizar opciones: soporta array de strings o array de objetos { valor, etiqueta, etiquetaCorta }
  const opcionesNormalizadas = opciones.map((op) => {
    if (typeof op === 'string') {
      return { valor: op, etiqueta: op, etiquetaCorta: op };
    }
    return {
      valor: op.valor,
      etiqueta: op.etiqueta || op.valor,
      descripcion: op.descripcion || null,
      etiquetaCorta: op.etiquetaCorta || op.valor,
    };
  });

  const opcionSeleccionada = opcionesNormalizadas.find((op) => op.valor === valor);
  const textoBoton = opcionSeleccionada
    ? (opcionSeleccionada.etiquetaCorta || opcionSeleccionada.valor)
    : placeholder;

  const handleSeleccionar = (val) => {
    setModalVisible(false);
    if (onSeleccionar) {
      onSeleccionar(val);
    }
  };

  return (
    <>
      <TouchableOpacity
        style={[
          styles.botonTrigger,
          anchoBoton ? { width: anchoBoton } : styles.anchoFlexible,
          deshabilitado && styles.botonDeshabilitado,
          style,
        ]}
        onPress={() => !deshabilitado && setModalVisible(true)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={tituloModal}
      >
        <Text
          style={[
            styles.textoTrigger,
            !opcionSeleccionada && styles.textoPlaceholder,
          ]}
          numberOfLines={1}
        >
          {textoBoton}
        </Text>
        <View style={styles.iconoChevron}>
          <IconoChevronAbajo color={COLORS.textSecondary} />
        </View>
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.overlayModal}>
          <TouchableOpacity
            style={styles.areaExterior}
            activeOpacity={1}
            onPress={() => setModalVisible(false)}
          />

          <View style={styles.contenedorDialogo}>
            {/* Cabecera del diálogo */}
            <View style={styles.cabeceraDialogo}>
              <Text style={styles.tituloDialogo}>{tituloModal}</Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.botonCerrar}
                activeOpacity={0.7}
              >
                <Text style={styles.textoCerrar}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Listado de Opciones */}
            <ScrollView style={styles.scrollOpciones} bounces={false}>
              {opcionesNormalizadas.map((item, index) => {
                const esActivo = item.valor === valor;
                return (
                  <TouchableOpacity
                    key={`${item.valor}-${index}`}
                    style={[
                      styles.filaOpcion,
                      esActivo && styles.filaOpcionActiva,
                    ]}
                    onPress={() => handleSeleccionar(item.valor)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.columnaTextoOpcion}>
                      <Text
                        style={[
                          styles.textoOpcionEtiqueta,
                          esActivo && styles.textoOpcionEtiquetaActiva,
                        ]}
                      >
                        {item.etiqueta}
                      </Text>
                      {Boolean(item.descripcion) && (
                        <Text style={styles.textoOpcionDescripcion}>
                          {item.descripcion}
                        </Text>
                      )}
                    </View>

                    {esActivo && <IconoCheck color={COLORS.brandPrimary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  anchoFlexible: {
    width: '100%',
  },
  botonTrigger: {
    height: 48,
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    gap: SPACING.xs,
  },
  botonDeshabilitado: {
    backgroundColor: COLORS.bgSubtle,
    opacity: 0.6,
  },
  textoTrigger: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  iconoChevron: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textoPlaceholder: {
    color: COLORS.textMuted,
    fontWeight: '400',
  },
  overlayModal: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.base,
  },
  areaExterior: {
    ...StyleSheet.absoluteFillObject,
  },
  contenedorDialogo: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
    maxHeight: '75%',
    ...SHADOWS.card,
  },
  cabeceraDialogo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    marginBottom: SPACING.xs,
  },
  tituloDialogo: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  botonCerrar: {
    padding: SPACING.xs,
  },
  textoCerrar: {
    fontSize: 16,
    color: COLORS.textMuted,
    fontWeight: '700',
  },
  scrollOpciones: {
    marginTop: SPACING.xs,
  },
  filaOpcion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    marginVertical: 2,
  },
  filaOpcionActiva: {
    backgroundColor: COLORS.brandPrimarySoft,
  },
  columnaTextoOpcion: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  textoOpcionEtiqueta: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  textoOpcionEtiquetaActiva: {
    fontWeight: '700',
    color: COLORS.brandPrimary,
  },
  textoOpcionDescripcion: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});

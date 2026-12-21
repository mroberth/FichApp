import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HelpCircle, X } from 'lucide-react-native';
import { RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';
import { Button } from './Button';

export function HelpBottomSheet({
  visible = false,
  titulo = 'Guía rápida',
  subtitulo = '',
  items = [],
  notaPie = 'Puedes volver a abrir esta guía tocando el botón (?) en la cabecera.',
  textoCerrar = 'Entendido',
  onCerrar,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCerrar}
    >
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable
          style={styles.areaCierre}
          onPress={onCerrar}
          accessibilityRole="button"
          accessibilityLabel="Cerrar guía"
        />

        <View
          style={[
            styles.sheet,
            SHADOWS.floating,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderSubtle,
              paddingBottom: Math.max(insets.bottom, SPACING.base) + SPACING.sm,
            },
          ]}
        >
          <View style={styles.handleContenedor}>
            <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />
          </View>

          <View style={[styles.cabecera, { borderBottomColor: colors.borderSubtle }]}>
            <View style={[styles.iconoCabecera, { backgroundColor: colors.brandPrimarySoft }]}>
              <HelpCircle size={20} strokeWidth={1.75} color={colors.brandInteractive} />
            </View>

            <View style={styles.textosCabecera}>
              <Text style={[TYPOGRAPHY.h2, { color: colors.textPrimary }]} numberOfLines={1}>
                {titulo}
              </Text>
              {subtitulo ? (
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]} numberOfLines={2}>
                  {subtitulo}
                </Text>
              ) : null}
            </View>

            <Pressable
              onPress={onCerrar}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              style={[styles.botonCerrar, { backgroundColor: colors.bgSubtle }]}
            >
              <X size={18} strokeWidth={1.75} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.lista}
            showsVerticalScrollIndicator={false}
          >
            {items.map((item, indice) => {
              const Icono = item.Icono || HelpCircle;
              const esUltimo = indice === items.length - 1;
              return (
                <View
                  key={item.id || String(indice)}
                  style={[
                    styles.fila,
                    !esUltimo && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.borderSubtle,
                    },
                  ]}
                >
                  <View style={[styles.iconoItem, { backgroundColor: colors.brandPrimarySoft }]}>
                    <Icono size={18} strokeWidth={1.75} color={colors.brandInteractive} />
                  </View>
                  <View style={styles.textosItem}>
                    <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                      {item.titulo}
                    </Text>
                    <Text style={[TYPOGRAPHY.bodyMedium, { color: colors.textSecondary }]}>
                      {item.descripcion}
                    </Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          <View style={[styles.pie, { borderTopColor: colors.borderSubtle }]}>
            {notaPie ? (
              <Text style={[TYPOGRAPHY.caption, styles.notaPie, { color: colors.textMuted }]}>
                {notaPie}
              </Text>
            ) : null}
            <Button
              titulo={textoCerrar}
              variante="primario"
              onPress={onCerrar}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  areaCierre: {
    flex: 1,
  },
  sheet: {
    maxHeight: '82%',
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: 'hidden',
  },
  handleContenedor: {
    alignItems: 'center',
    paddingTop: SPACING.sm + 2,
    paddingBottom: SPACING.xs,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: RADIUS.full,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md + 2,
    borderBottomWidth: 1,
  },
  iconoCabecera: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textosCabecera: {
    flex: 1,
    gap: 2,
  },
  botonCerrar: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexGrow: 0,
  },
  lista: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xs,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    paddingVertical: SPACING.md + 2,
  },
  iconoItem: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  textosItem: {
    flex: 1,
    gap: 3,
  },
  pie: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    gap: SPACING.sm + 2,
  },
  notaPie: {
    textAlign: 'center',
  },
});

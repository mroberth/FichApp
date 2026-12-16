import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { AlertCircle, Inbox } from 'lucide-react-native';
import { RADIUS, SPACING, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';
import { Button } from './Button';

export function StateView({
  estado = 'empty',
  titulo,
  mensaje,
  textoAccion,
  onAccion,
  icono = null,
  compacto = false,
}) {
  const { colors } = useTheme();

  if (estado === 'loading') {
    return (
      <View style={[styles.contenedor, compacto && styles.compacto]}>
        <ActivityIndicator size="large" color={colors.brandInteractive} />
        {titulo ? (
          <Text style={[TYPOGRAPHY.bodyMedium, styles.tituloCarga, { color: colors.textSecondary }]}>
            {titulo}
          </Text>
        ) : null}
      </View>
    );
  }

  const esError = estado === 'error';
  const IconoDefecto = esError ? AlertCircle : Inbox;
  const colorIcono = esError ? colors.danger : colors.textMuted;
  const fondoIcono = esError ? colors.dangerBg : colors.bgSubtle;

  return (
    <View
      style={[
        styles.contenedor,
        styles.tarjeta,
        compacto && styles.compacto,
        {
          backgroundColor: colors.bgSurface,
          borderColor: esError ? colors.dangerBorder : colors.borderSubtle,
        },
      ]}
    >
      <View style={[styles.circuloIcono, { backgroundColor: fondoIcono }]}>
        {icono || <IconoDefecto size={24} strokeWidth={1.75} color={colorIcono} />}
      </View>

      {titulo ? (
        <Text style={[TYPOGRAPHY.sectionTitle, styles.centrado, { color: colors.textPrimary }]}>
          {titulo}
        </Text>
      ) : null}

      {mensaje ? (
        <Text
          style={[
            TYPOGRAPHY.bodyMedium,
            styles.centrado,
            styles.mensaje,
            { color: colors.textSecondary },
          ]}
        >
          {mensaje}
        </Text>
      ) : null}

      {textoAccion && typeof onAccion === 'function' ? (
        <Button
          titulo={textoAccion}
          variante={esError ? 'secundario' : 'primario'}
          onPress={onAccion}
          anchoCompleto={false}
          style={styles.boton}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxl,
    paddingHorizontal: SPACING.xl,
  },
  compacto: {
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
  },
  tarjeta: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  circuloIcono: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  tituloCarga: {
    marginTop: SPACING.md,
  },
  centrado: {
    textAlign: 'center',
  },
  mensaje: {
    marginTop: SPACING.xs,
  },
  boton: {
    marginTop: SPACING.lg,
  },
});

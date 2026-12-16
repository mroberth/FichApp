import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACING, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';
import { Badge } from './Badge';

export function DataCard({
  iniciales,
  titulo,
  subtitulo,
  badgeEtiqueta,
  badgeVariante = 'neutro',
  onBadgePress,
  datosClave = [],
  acciones = [],
  style,
}) {
  const { colors } = useTheme();
  const accionesVisibles = acciones.slice(0, 2);
  const datosVisibles = datosClave.slice(0, 2);

  return (
    <View
      style={[
        styles.tarjeta,
        {
          backgroundColor: colors.bgSurface,
          borderColor: colors.borderSubtle,
        },
        style,
      ]}
    >
      <View style={styles.cabecera}>
        {iniciales ? (
          <View style={[styles.avatar, { backgroundColor: colors.brandPrimarySoft }]}>
            <Text style={[TYPOGRAPHY.label, { color: colors.brandInteractive }]}>
              {iniciales}
            </Text>
          </View>
        ) : null}

        <View style={styles.textosCabecera}>
          <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {titulo}
          </Text>
          {subtitulo ? (
            <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]} numberOfLines={1}>
              {subtitulo}
            </Text>
          ) : null}
        </View>

        {badgeEtiqueta ? (
          <Badge
            etiqueta={badgeEtiqueta}
            variante={badgeVariante}
            onPress={onBadgePress}
          />
        ) : null}
      </View>

      {datosVisibles.length > 0 ? (
        <View style={styles.cuerpo}>
          {datosVisibles.map((dato, indice) => (
            <View key={dato.id || String(indice)} style={styles.filaDato}>
              {dato.icono ? <View style={styles.iconoDato}>{dato.icono}</View> : null}
              <Text
                style={[TYPOGRAPHY.caption, styles.textoDato, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {dato.etiqueta ? `${dato.etiqueta}: ` : ''}
                <Text style={[TYPOGRAPHY.caption, { color: colors.textPrimary }]}>
                  {dato.valor}
                </Text>
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {accionesVisibles.length > 0 ? (
        <View style={[styles.pie, { borderTopColor: colors.borderSubtle }]}>
          {accionesVisibles.map((accion, indice) => {
            const esPeligro = accion.variante === 'peligro';
            const esPrimaria = accion.variante === 'primario';
            const colorTexto = esPeligro
              ? colors.danger
              : esPrimaria
                ? colors.brandInteractive
                : colors.textPrimary;

            return (
              <React.Fragment key={accion.id || String(indice)}>
                <Pressable
                  onPress={accion.onPress}
                  disabled={accion.deshabilitado}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.botonPie,
                    pressed && { backgroundColor: colors.bgSubtle },
                    accion.deshabilitado && styles.deshabilitado,
                  ]}
                >
                  {accion.icono ? <View style={styles.iconoAccion}>{accion.icono}</View> : null}
                  <Text style={[TYPOGRAPHY.label, { color: colorTexto }]} numberOfLines={1}>
                    {accion.etiqueta}
                  </Text>
                </Pressable>
                {indice === 0 && accionesVisibles.length === 2 ? (
                  <View style={[styles.separadorPie, { backgroundColor: colors.borderSubtle }]} />
                ) : null}
              </React.Fragment>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.base,
    paddingBottom: SPACING.md,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textosCabecera: {
    flex: 1,
    gap: 2,
  },
  cuerpo: {
    paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.md,
    gap: SPACING.xs + 2,
  },
  filaDato: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  iconoDato: {
    width: 16,
    alignItems: 'center',
  },
  textoDato: {
    flex: 1,
  },
  pie: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
  },
  botonPie: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs + 2,
    paddingHorizontal: SPACING.md,
  },
  iconoAccion: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  separadorPie: {
    width: 1,
    height: 22,
  },
  deshabilitado: {
    opacity: 0.45,
  },
});

// src/components/DataCard.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS, SHADOWS, TYPOGRAPHY } from '../theme/tokens';
import { Badge } from './Badge';
import { Icono } from './Icons';

const VARIANTES_BOTON_PIE = {
  primarySoft: {
    fondo: COLORS.brandPrimarySoft,
    texto: COLORS.brandPrimary,
    borde: null,
  },
  outline: {
    fondo: COLORS.bgCanvas,
    texto: COLORS.textPrimary,
    borde: COLORS.borderSubtle,
  },
  dangerSoft: {
    fondo: COLORS.dangerBg,
    texto: COLORS.danger,
    borde: null,
  },
  successSoft: {
    fondo: COLORS.successBg,
    texto: COLORS.asistioText,
    borde: null,
  },
};

/**
 * Tarjeta estandarizada de 3 zonas (Cabecera, Cuerpo compacto, Pie de acciones).
 * Regla de densidad: máximo 4 datos visibles y máximo 2 botones en el pie.
 */
export const DataCard = ({
  avatarTexto = null,
  titulo,
  etiquetaTitulo = null,
  subtitulo = null,
  badgeEstado = null, // { texto, variante, icono, onPress, accessibilityLabel }
  detalles = [],      // [{ etiqueta, valor }] - máx. 2
  badgesSecundarios = [], // [{ texto, variante, icono }] - máx. 2
  acciones = [],      // [{ titulo, variante, icono, onPress, deshabilitado }] - máx. 2
  onPress = null,
  destacada = false,
  style,
}) => {
  const detallesLimitados = detalles.slice(0, 2);
  const badgesLimitados = badgesSecundarios.slice(0, 2);
  const accionesLimitadas = acciones.slice(0, 2);
  const tieneCuerpo = detallesLimitados.length > 0 || badgesLimitados.length > 0;

  const Contenedor = onPress ? TouchableOpacity : View;
  const propsContenedor = onPress ? { onPress, activeOpacity: 0.8 } : {};

  return (
    <Contenedor
      style={[styles.tarjeta, destacada && styles.tarjetaDestacada, style]}
      {...propsContenedor}
    >
      {/* ZONA 1: CABECERA */}
      <View style={styles.cabecera}>
        {Boolean(avatarTexto) && (
          <View style={styles.avatar}>
            <Text style={styles.textoAvatar} numberOfLines={1}>
              {avatarTexto}
            </Text>
          </View>
        )}

        <View style={styles.columnaTitulos}>
          <View style={styles.filaTitulo}>
            <Text style={styles.titulo} numberOfLines={1}>
              {titulo}
            </Text>
            {Boolean(etiquetaTitulo) && (
              <Text style={styles.etiquetaTitulo}>{etiquetaTitulo}</Text>
            )}
          </View>

          {Boolean(subtitulo) && (
            <Text style={styles.subtitulo} numberOfLines={1}>
              {subtitulo}
            </Text>
          )}
        </View>

        {Boolean(badgeEstado) && (
          <Badge
            texto={badgeEstado.texto}
            variante={badgeEstado.variante}
            icono={badgeEstado.icono}
            onPress={badgeEstado.onPress}
            accessibilityLabel={badgeEstado.accessibilityLabel}
          />
        )}
      </View>

      {/* ZONA 2: CUERPO COMPACTO */}
      {tieneCuerpo && (
        <View style={styles.cuerpo}>
          {detallesLimitados.length > 0 && (
            <View style={styles.filaDetalles}>
              {detallesLimitados.map((det, idx) => (
                <Text key={det.etiqueta || idx} style={styles.textoDetalle} numberOfLines={1}>
                  {det.etiqueta ? `${det.etiqueta}: ` : ''}
                  <Text style={styles.valorDetalle}>{det.valor}</Text>
                </Text>
              ))}
            </View>
          )}

          {badgesLimitados.length > 0 && (
            <View style={styles.filaBadges}>
              {badgesLimitados.map((b, idx) => (
                <Badge
                  key={`${b.texto}-${idx}`}
                  texto={b.texto}
                  variante={b.variante || 'neutral'}
                  icono={b.icono}
                />
              ))}
            </View>
          )}
        </View>
      )}

      {/* ZONA 3: PIE DE ACCIONES (Máximo 2 botones) */}
      {accionesLimitadas.length > 0 && (
        <View style={styles.pieAcciones}>
          {accionesLimitadas.map((acc, idx) => {
            const esquema = VARIANTES_BOTON_PIE[acc.variante] || VARIANTES_BOTON_PIE.outline;
            return (
              <TouchableOpacity
                key={acc.titulo || idx}
                style={[
                  styles.botonAccion,
                  { backgroundColor: esquema.fondo },
                  esquema.borde && { borderWidth: 1, borderColor: esquema.borde },
                  acc.deshabilitado && styles.botonDeshabilitado,
                ]}
                onPress={acc.onPress}
                disabled={acc.deshabilitado}
                activeOpacity={0.75}
              >
                {Boolean(acc.icono) && (
                  <Icono nombre={acc.icono} size={15} color={esquema.texto} />
                )}
                <Text style={[styles.textoBotonAccion, { color: esquema.texto }]} numberOfLines={1}>
                  {acc.titulo}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </Contenedor>
  );
};

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    ...SHADOWS.card,
  },
  tarjetaDestacada: {
    borderWidth: 1.5,
    borderColor: COLORS.brandAccent,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.brandPrimarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoAvatar: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.brandPrimary,
  },
  columnaTitulos: {
    flex: 1,
  },
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  titulo: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  etiquetaTitulo: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.brandPrimary,
  },
  subtitulo: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  cuerpo: {
    marginTop: SPACING.md,
    gap: SPACING.sm,
  },
  filaDetalles: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  textoDetalle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    flexShrink: 1,
  },
  valorDetalle: {
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filaBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  pieAcciones: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  botonAccion: {
    flex: 1,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.sm,
  },
  botonDeshabilitado: {
    opacity: 0.5,
  },
  textoBotonAccion: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
  },
});

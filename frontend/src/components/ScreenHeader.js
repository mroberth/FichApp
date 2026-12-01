// src/components/ScreenHeader.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS, SHADOWS, TYPOGRAPHY } from '../theme/tokens';
import { IconoFlechaAtras, IconoSalida, IconoEscudo } from './Icons';
import { Badge } from './Badge';

/**
 * Cabecera institucional única de FichApp.
 * - variante="hero": exclusiva del Hub principal (DashboardScreen).
 * - variante="compact": obligatoria para todas las demás pantallas.
 */
export const ScreenHeader = ({
  variante = 'compact', // 'hero' | 'compact'
  titulo,
  subtitulo = null,
  superTitulo = null,
  etiquetaRol = null,
  nombreAcademia = null,
  contextoHero = null, // { texto, variante, icono } opcional en la fila inferior del Hero
  onVolver = null,
  onCerrarSesion = null,
  accionDerecha = null,
  subTabs = [],
  subTabActiva = null,
  onCambiarSubTab = null,
  style,
}) => {
  if (variante === 'hero') {
    return (
      <View style={[styles.heroContenedor, style]}>
        <View style={styles.heroFila}>
          <View style={styles.heroTitulos}>
            {Boolean(superTitulo) && (
              <Text style={styles.heroSuperTitulo} numberOfLines={1}>
                {superTitulo}
              </Text>
            )}
            <Text style={styles.heroTitulo} numberOfLines={1}>
              {titulo}
            </Text>
            {Boolean(subtitulo) && (
              <Text style={styles.heroSubtitulo} numberOfLines={1}>
                {subtitulo}
              </Text>
            )}
          </View>

          <View style={styles.heroAcciones}>
            {Boolean(etiquetaRol) && <Badge texto={etiquetaRol} variante="accent" />}

            {Boolean(onCerrarSesion) && (
              <TouchableOpacity
                style={styles.botonCircular}
                onPress={onCerrarSesion}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Cerrar sesión"
              >
                <IconoSalida size={18} color={COLORS.textOnPrimary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {(Boolean(nombreAcademia) || Boolean(contextoHero)) && (
          <View style={styles.heroPie}>
            {Boolean(nombreAcademia) && (
              <View style={styles.pildoraAcademia}>
                <IconoEscudo size={18} color={COLORS.brandAccent} />
                <Text style={styles.textoAcademia} numberOfLines={1}>
                  {nombreAcademia}
                </Text>
                <View style={styles.puntoActivo} />
              </View>
            )}

            {Boolean(contextoHero) && (
              <Badge
                texto={contextoHero.texto}
                variante={contextoHero.variante || 'primary'}
                icono={contextoHero.icono}
              />
            )}
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.compactContenedor, style]}>
      <View style={styles.compactFila}>
        {Boolean(onVolver) && (
          <TouchableOpacity
            style={styles.botonCircular}
            onPress={onVolver}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Volver"
          >
            <IconoFlechaAtras size={20} color={COLORS.textOnPrimary} />
          </TouchableOpacity>
        )}

        <View style={styles.compactTitulos}>
          <Text style={styles.compactTitulo} numberOfLines={1}>
            {titulo}
          </Text>
          {Boolean(subtitulo) && (
            <Text style={styles.compactSubtitulo} numberOfLines={1}>
              {subtitulo}
            </Text>
          )}
        </View>

        {accionDerecha}

        {Boolean(onCerrarSesion) && (
          <TouchableOpacity
            style={styles.botonCircular}
            onPress={onCerrarSesion}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Cerrar sesión"
          >
            <IconoSalida size={18} color={COLORS.textOnPrimary} />
          </TouchableOpacity>
        )}
      </View>

      {subTabs.length > 0 && (
        <View style={styles.contenedorSubTabs}>
          {subTabs.map((tab) => {
            const activa = subTabActiva === tab.id;
            const etiquetaCompleta =
              tab.conteo !== undefined && tab.conteo !== null
                ? `${tab.etiqueta} (${tab.conteo})`
                : tab.etiqueta;

            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.subTabBoton, activa && styles.subTabBotonActivo]}
                onPress={() => onCambiarSubTab && onCambiarSubTab(tab.id)}
                activeOpacity={0.8}
              >
                <Text
                  style={[styles.subTabTexto, activa && styles.subTabTextoActivo]}
                  numberOfLines={1}
                >
                  {etiquetaCompleta}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  // Variante Hero (solo Dashboard)
  heroContenedor: {
    backgroundColor: COLORS.brandPrimary,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xl,
    borderBottomLeftRadius: RADIUS.sheet,
    borderBottomRightRadius: RADIUS.sheet,
    ...SHADOWS.card,
  },
  heroFila: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: SPACING.base,
    gap: SPACING.sm,
  },
  heroTitulos: {
    flex: 1,
  },
  heroSuperTitulo: {
    ...TYPOGRAPHY.caption,
    color: COLORS.brandPrimarySoft,
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  heroTitulo: {
    ...TYPOGRAPHY.h1,
    color: COLORS.textOnPrimary,
  },
  heroSubtitulo: {
    fontSize: 13,
    color: COLORS.brandPrimarySoft,
    marginTop: 2,
  },
  heroAcciones: {
    alignItems: 'flex-end',
    gap: SPACING.xs + 2,
  },
  heroPie: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  pildoraAcademia: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.overlayLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
    gap: SPACING.xs + 2,
    flexShrink: 1,
  },
  textoAcademia: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textOnPrimary,
  },
  puntoActivo: {
    width: 6,
    height: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.brandAccent,
    marginLeft: SPACING.xs,
  },

  // Variante Compact (resto de pantallas)
  compactContenedor: {
    backgroundColor: COLORS.brandPrimary,
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    borderBottomLeftRadius: RADIUS.lg,
    borderBottomRightRadius: RADIUS.lg,
    ...SHADOWS.card,
  },
  compactFila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  compactTitulos: {
    flex: 1,
  },
  compactTitulo: {
    ...TYPOGRAPHY.h2,
    color: COLORS.textOnPrimary,
  },
  compactSubtitulo: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.brandPrimarySoft,
    marginTop: 2,
  },
  botonCircular: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.overlayLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Sub-pestañas segmentadas opcionales
  contenedorSubTabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.overlayDark,
    borderRadius: RADIUS.full,
    padding: SPACING.xs,
    marginTop: SPACING.md,
  },
  subTabBoton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderRadius: RADIUS.full,
  },
  subTabBotonActivo: {
    backgroundColor: COLORS.brandAccent,
  },
  subTabTexto: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textOnPrimary,
  },
  subTabTextoActivo: {
    color: COLORS.textOnAccent,
    fontWeight: '700',
  },
});

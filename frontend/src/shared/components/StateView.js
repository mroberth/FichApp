import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { AlertCircle, Inbox } from 'lucide-react-native';
import { RADIUS, SPACING, TYPOGRAPHY } from '../theme/tokens';
import { useTheme } from '../theme/ThemeContext';
import { Button } from './Button';

function BloqueEsqueleto({ style, opacidad }) {
  const { colors } = useTheme();
  return (
    <Animated.View
      style={[
        styles.bloqueBase,
        { backgroundColor: colors.bgSubtle, opacity: opacidad },
        style,
      ]}
    />
  );
}

function EsqueletoLista({ compacto, opacidad }) {
  const { colors } = useTheme();
  const filas = compacto ? [1, 2] : [1, 2, 3, 4];

  return (
    <View style={[styles.esqueletoContenedor, compacto && styles.esqueletoCompacto]}>
      {filas.map((item) => (
        <View
          key={item}
          style={[
            styles.esqueletoTarjeta,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.esqueletoCabecera}>
            <BloqueEsqueleto style={styles.esqueletoAvatar} opacidad={opacidad} />
            <View style={styles.esqueletoTextos}>
              <BloqueEsqueleto style={styles.esqueletoTitulo} opacidad={opacidad} />
              <BloqueEsqueleto style={styles.esqueletoSubtitulo} opacidad={opacidad} />
            </View>
            <BloqueEsqueleto style={styles.esqueletoBadge} opacidad={opacidad} />
          </View>
          <View style={styles.esqueletoCuerpo}>
            <BloqueEsqueleto style={styles.esqueletoLineaCorta} opacidad={opacidad} />
            <BloqueEsqueleto style={styles.esqueletoLineaMedia} opacidad={opacidad} />
          </View>
          <View
            style={[
              styles.esqueletoPie,
              { borderTopColor: colors.borderSubtle },
            ]}
          >
            <BloqueEsqueleto style={styles.esqueletoBotonPie} opacidad={opacidad} />
            <BloqueEsqueleto style={styles.esqueletoBotonPie} opacidad={opacidad} />
          </View>
        </View>
      ))}
    </View>
  );
}

function EsqueletoDashboard({ opacidad }) {
  const { colors } = useTheme();

  return (
    <View style={styles.esqueletoDashboard}>
      <BloqueEsqueleto style={styles.esqueletoSeccionTitulo} opacidad={opacidad} />

      <View style={styles.esqueletoFilaKpi}>
        {[1, 2].map((i) => (
          <View
            key={`kpi-a-${i}`}
            style={[
              styles.esqueletoKpi,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <BloqueEsqueleto style={styles.esqueletoKpiLabel} opacidad={opacidad} />
            <BloqueEsqueleto style={styles.esqueletoKpiValor} opacidad={opacidad} />
            <BloqueEsqueleto style={styles.esqueletoKpiSub} opacidad={opacidad} />
          </View>
        ))}
      </View>

      <View style={styles.esqueletoFilaKpi}>
        {[1, 2].map((i) => (
          <View
            key={`kpi-b-${i}`}
            style={[
              styles.esqueletoKpi,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <BloqueEsqueleto style={styles.esqueletoKpiLabel} opacidad={opacidad} />
            <BloqueEsqueleto style={styles.esqueletoKpiValor} opacidad={opacidad} />
            <BloqueEsqueleto style={styles.esqueletoKpiSub} opacidad={opacidad} />
          </View>
        ))}
      </View>

      <BloqueEsqueleto
        style={[styles.esqueletoSeccionTitulo, styles.esqueletoEspacioSeccion]}
        opacidad={opacidad}
      />

      <View
        style={[
          styles.esqueletoBloqueLista,
          { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
        ]}
      >
        {[1, 2].map((i) => (
          <View
            key={`alerta-${i}`}
            style={[
              styles.esqueletoFilaLista,
              i === 2 && { borderTopWidth: 1, borderTopColor: colors.borderSubtle },
            ]}
          >
            <BloqueEsqueleto style={styles.esqueletoIconoLista} opacidad={opacidad} />
            <View style={styles.esqueletoTextos}>
              <BloqueEsqueleto style={styles.esqueletoTitulo} opacidad={opacidad} />
              <BloqueEsqueleto style={styles.esqueletoSubtitulo} opacidad={opacidad} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function EsqueletoDetalle({ opacidad }) {
  const { colors } = useTheme();

  return (
    <View style={styles.esqueletoContenedor}>
      <View
        style={[
          styles.esqueletoTarjeta,
          styles.esqueletoFichaPadding,
          { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
        ]}
      >
        <View style={styles.esqueletoCabecera}>
          <View style={styles.esqueletoTextos}>
            <BloqueEsqueleto style={styles.esqueletoTitulo} opacidad={opacidad} />
            <BloqueEsqueleto style={styles.esqueletoSubtitulo} opacidad={opacidad} />
          </View>
          <BloqueEsqueleto style={styles.esqueletoBadge} opacidad={opacidad} />
        </View>
        <View style={styles.esqueletoCuerpoDetalle}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={styles.esqueletoFilaListaCompacta}>
              <BloqueEsqueleto style={styles.esqueletoIconoMini} opacidad={opacidad} />
              <View style={styles.esqueletoTextos}>
                <BloqueEsqueleto style={styles.esqueletoLineaCorta} opacidad={opacidad} />
                <BloqueEsqueleto style={styles.esqueletoLineaMedia} opacidad={opacidad} />
              </View>
            </View>
          ))}
        </View>
      </View>

      <EsqueletoLista compacto opacidad={opacidad} />
    </View>
  );
}

function VistaEsqueleto({ varianteCarga, compacto, titulo }) {
  const pulso = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const animacion = Animated.loop(
      Animated.sequence([
        Animated.timing(pulso, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulso, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );

    animacion.start();
    return () => animacion.stop();
  }, [pulso]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={titulo || 'Cargando contenido'}
    >
      {varianteCarga === 'dashboard' ? (
        <EsqueletoDashboard opacidad={pulso} />
      ) : varianteCarga === 'detalle' ? (
        <EsqueletoDetalle opacidad={pulso} />
      ) : (
        <EsqueletoLista compacto={compacto} opacidad={pulso} />
      )}
    </View>
  );
}

export function StateView({
  estado = 'empty',
  titulo,
  mensaje,
  textoAccion,
  onAccion,
  icono = null,
  compacto = false,
  varianteCarga = 'lista',
}) {
  const { colors } = useTheme();

  if (estado === 'loading') {
    return (
      <VistaEsqueleto
        varianteCarga={varianteCarga}
        compacto={compacto}
        titulo={titulo}
      />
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
  centrado: {
    textAlign: 'center',
  },
  mensaje: {
    marginTop: SPACING.xs,
  },
  boton: {
    marginTop: SPACING.lg,
  },
  bloqueBase: {
    borderRadius: RADIUS.sm,
  },
  esqueletoContenedor: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.base,
    gap: SPACING.md,
  },
  esqueletoCompacto: {
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  esqueletoTarjeta: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  esqueletoFichaPadding: {
    padding: SPACING.base,
    gap: SPACING.md,
  },
  esqueletoCabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.base,
    paddingBottom: SPACING.md,
  },
  esqueletoAvatar: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
  },
  esqueletoTextos: {
    flex: 1,
    gap: SPACING.xs + 2,
  },
  esqueletoTitulo: {
    height: 14,
    width: '70%',
  },
  esqueletoSubtitulo: {
    height: 11,
    width: '48%',
  },
  esqueletoBadge: {
    width: 58,
    height: 22,
    borderRadius: RADIUS.full,
  },
  esqueletoCuerpo: {
    paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.md,
    gap: SPACING.sm,
  },
  esqueletoCuerpoDetalle: {
    gap: SPACING.md,
  },
  esqueletoLineaCorta: {
    height: 11,
    width: '42%',
  },
  esqueletoLineaMedia: {
    height: 11,
    width: '66%',
  },
  esqueletoPie: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.base,
    borderTopWidth: 1,
    gap: SPACING.base,
  },
  esqueletoBotonPie: {
    height: 14,
    flex: 1,
    borderRadius: RADIUS.sm,
  },
  esqueletoDashboard: {
    gap: SPACING.md,
  },
  esqueletoSeccionTitulo: {
    height: 16,
    width: '45%',
  },
  esqueletoEspacioSeccion: {
    marginTop: SPACING.sm,
  },
  esqueletoFilaKpi: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  esqueletoKpi: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.base,
    gap: SPACING.sm,
    minHeight: 112,
  },
  esqueletoKpiLabel: {
    height: 11,
    width: '62%',
  },
  esqueletoKpiValor: {
    height: 26,
    width: '46%',
    marginTop: SPACING.xs,
  },
  esqueletoKpiSub: {
    height: 10,
    width: '74%',
  },
  esqueletoBloqueLista: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  esqueletoFilaLista: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.base,
  },
  esqueletoFilaListaCompacta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  esqueletoIconoLista: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
  },
  esqueletoIconoMini: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
  },
});

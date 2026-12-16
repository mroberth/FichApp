import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { RADIUS, SHADOWS, SPACING } from "../theme/tokens";
import { useTheme } from "../theme/ThemeContext";

const LOGO_CLARO = require("../../../assets/fichapp-fondo-negro.png");
// Cuando guardes frontend/assets/fichapp-logo-oscuro.png, reemplaza esta línea por:
// const LOGO_OSCURO = require('../../../assets/fichapp-logo-oscuro.png');
const LOGO_OSCURO = LOGO_CLARO;

const TAMANOS = {
  sm: {
    caja: 56,
    imagenEmblema: 44,
    imagenDirecto: 64,
    padding: SPACING.xs,
    radio: RADIUS.md,
  },
  md: {
    caja: 84,
    imagenEmblema: 68,
    imagenDirecto: 104,
    padding: SPACING.sm,
    radio: RADIUS.lg,
  },
  lg: {
    caja: 108,
    imagenEmblema: 88,
    imagenDirecto: 132,
    padding: SPACING.sm,
    radio: RADIUS.xl,
  },
};

export function BrandLogo({ variante = "directo", tamano = "lg", style }) {
  const { colors } = useTheme();
  const medidas = TAMANOS[tamano] || TAMANOS.lg;

  if (variante === "directo" || variante === "oscuro") {
    const origen = variante === "oscuro" ? LOGO_OSCURO : LOGO_CLARO;
    return (
      <View style={[styles.directo, style]}>
        <Image
          source={origen}
          style={{
            width: medidas.imagenDirecto,
            height: medidas.imagenDirecto,
          }}
          resizeMode="contain"
          accessibilityLabel="Logo oficial de FichApp"
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.emblema,
        SHADOWS.card,
        {
          width: medidas.caja,
          height: medidas.caja,
          padding: medidas.padding,
          borderRadius: medidas.radio,
          backgroundColor: colors.bgSurface,
          borderColor: colors.borderSubtle,
        },
        style,
      ]}
    >
      <Image
        source={LOGO_CLARO}
        style={{ width: medidas.imagenEmblema, height: medidas.imagenEmblema }}
        resizeMode="contain"
        accessibilityLabel="Logo oficial de FichApp"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  directo: {
    alignItems: "center",
    justifyContent: "center",
  },
  emblema: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
});

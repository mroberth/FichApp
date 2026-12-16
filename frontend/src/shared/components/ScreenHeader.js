import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft } from "lucide-react-native";
import { RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from "../theme/tokens";
import { useTheme } from "../theme/ThemeContext";

export function ScreenHeader({
  variante = "compact",
  titulo,
  subtitulo,
  sobretitulo,
  indicadorMarca = false,
  onVolver,
  accionDerecha = null,
  children = null,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  if (variante === "hero") {
    return (
      <View
        style={[
          styles.hero,
          {
            backgroundColor: colors.heroBg,
            paddingTop: insets.top + SPACING.base,
          },
        ]}
      >
        <View style={styles.filaPrincipal}>
          <View style={styles.bloqueTextos}>
            {sobretitulo ? (
              <Text
                style={[
                  TYPOGRAPHY.caption,
                  styles.sobretituloHero,
                  { color: colors.headerSubtext },
                ]}
                numberOfLines={1}
              >
                {sobretitulo}
              </Text>
            ) : null}
            <Text
              style={[TYPOGRAPHY.h1, { color: colors.textOnPrimary }]}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.82}
            >
              {titulo}
            </Text>
            {subtitulo ? (
              <Text
                style={[
                  TYPOGRAPHY.bodyMedium,
                  styles.subtituloHero,
                  { color: colors.headerSubtext },
                ]}
                numberOfLines={1}
              >
                {subtitulo}
              </Text>
            ) : null}
          </View>
          {accionDerecha ? (
            <View style={styles.accionDerecha}>{accionDerecha}</View>
          ) : null}
        </View>
        {children ? <View style={styles.extraHero}>{children}</View> : null}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.compact,
        SHADOWS.sm,
        {
          backgroundColor: colors.bgSurface,
          borderBottomColor: colors.borderSubtle,
          paddingTop: insets.top + SPACING.md,
        },
      ]}
    >
      <View style={styles.filaPrincipal}>
        {typeof onVolver === "function" ? (
          <Pressable
            onPress={onVolver}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            hitSlop={8}
            style={[
              styles.botonVolver,
              {
                backgroundColor: colors.bgSubtle,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <ChevronLeft size={20} strokeWidth={2} color={colors.textPrimary} />
          </Pressable>
        ) : indicadorMarca ? (
          <View
            style={[
              styles.barraMarca,
              { backgroundColor: colors.brandInteractive },
            ]}
          />
        ) : null}

        <View style={styles.bloqueTextos}>
          <Text
            style={[TYPOGRAPHY.h2, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {titulo}
          </Text>
          {subtitulo ? (
            <Text
              style={[
                TYPOGRAPHY.caption,
                styles.subtituloCompact,
                { color: colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {subtitulo}
            </Text>
          ) : null}
        </View>

        {accionDerecha ? (
          <View style={styles.accionDerecha}>{accionDerecha}</View>
        ) : null}
      </View>

      {children ? <View style={styles.extraCompact}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
    borderBottomLeftRadius: RADIUS.sheet,
    borderBottomRightRadius: RADIUS.sheet,
  },
  compact: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md + 2,
    borderBottomWidth: 1,
  },
  filaPrincipal: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  bloqueTextos: {
    flex: 1,
    minWidth: 0,
  },
  sobretituloHero: {
    marginBottom: 2,
  },
  subtituloHero: {
    marginTop: 2,
  },
  subtituloCompact: {
    marginTop: 2,
  },
  botonVolver: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  barraMarca: {
    width: 4,
    height: 28,
    borderRadius: RADIUS.full,
  },
  accionDerecha: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  extraHero: {
    marginTop: SPACING.md,
  },
  extraCompact: {
    marginTop: SPACING.md,
  },
});

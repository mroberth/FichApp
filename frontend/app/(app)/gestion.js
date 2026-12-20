import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BarChart3, ChevronRight, ClipboardCheck, FileClock, Users } from 'lucide-react-native';
import { ScreenHeader } from '../../src/shared/components/ScreenHeader';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../src/shared/theme/tokens';
import { useTheme } from '../../src/shared/theme/ThemeContext';

export default function GestionRoute() {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        indicadorMarca
        titulo="Gestión"
        subtitulo="Personal, accesos y control administrativo"
      />

      <ScrollView contentContainerStyle={styles.contenido}>
        <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
          Módulos administrativos
        </Text>

        <View
          style={[
            styles.listaCard,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          <Pressable
            onPress={() => router.navigate('/(app)/personal')}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.fila,
              pressed && { backgroundColor: colors.bgSubtle },
            ]}
          >
            <View style={[styles.iconoCaja, { backgroundColor: colors.brandPrimarySoft }]}>
              <Users size={20} strokeWidth={1.75} color={colors.brandInteractive} />
            </View>
            <View style={styles.textos}>
              <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                Personal y accesos
              </Text>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                Crear administradores y entrenadores, editar roles y estados
              </Text>
            </View>
            <ChevronRight size={18} strokeWidth={1.75} color={colors.textMuted} />
          </Pressable>

          <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />

          <Pressable
            onPress={() => router.navigate('/(app)/asistencia-global')}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.fila,
              pressed && { backgroundColor: colors.bgSubtle },
            ]}
          >
            <View style={[styles.iconoCaja, { backgroundColor: colors.brandPrimarySoft }]}>
              <ClipboardCheck size={20} strokeWidth={1.75} color={colors.brandInteractive} />
            </View>
            <View style={styles.textos}>
              <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                Asistencia global
              </Text>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                Seguimiento consolidado de sesiones de entrenamiento
              </Text>
            </View>
            <ChevronRight size={18} strokeWidth={1.75} color={colors.textMuted} />
          </Pressable>

          <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />

          <Pressable
            onPress={() => router.navigate('/(app)/auditoria')}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.fila,
              pressed && { backgroundColor: colors.bgSubtle },
            ]}
          >
            <View style={[styles.iconoCaja, { backgroundColor: colors.brandPrimarySoft }]}>
              <FileClock size={20} strokeWidth={1.75} color={colors.brandInteractive} />
            </View>
            <View style={styles.textos}>
              <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                Bitácora de auditoría
              </Text>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                Historial inmutable de operaciones críticas de la academia
              </Text>
            </View>
            <ChevronRight size={18} strokeWidth={1.75} color={colors.textMuted} />
          </Pressable>

          <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />

          <Pressable
            onPress={() => router.navigate('/(app)/reportes')}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.fila,
              pressed && { backgroundColor: colors.bgSubtle },
            ]}
          >
            <View style={[styles.iconoCaja, { backgroundColor: colors.brandPrimarySoft }]}>
              <BarChart3 size={20} strokeWidth={1.75} color={colors.brandInteractive} />
            </View>
            <View style={styles.textos}>
              <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                Reportes estadísticos
              </Text>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                Finanzas, asistencia, deportivo y exportación en PDF
              </Text>
            </View>
            <ChevronRight size={18} strokeWidth={1.75} color={colors.textMuted} />
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
  },
  contenido: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 120,
    gap: SPACING.md,
  },
  listaCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.base,
    minHeight: 68,
  },
  filaInactiva: {
    opacity: 0.72,
  },
  iconoCaja: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: {
    flex: 1,
    gap: 2,
  },
  divisor: {
    height: 1,
    marginLeft: 68,
  },
});

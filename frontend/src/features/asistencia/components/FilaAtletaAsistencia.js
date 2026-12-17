import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, Clock3, MessageSquare, X } from 'lucide-react-native';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';

const OPCIONES_ESTADO = [
  {
    valor: 'asistio',
    etiqueta: 'Presente',
    Icono: Check,
    colorFondo: 'successBg',
    colorBorde: 'successBorder',
    colorTexto: 'success',
  },
  {
    valor: 'no_asistio',
    etiqueta: 'Falta',
    Icono: X,
    colorFondo: 'dangerBg',
    colorBorde: 'dangerBorder',
    colorTexto: 'danger',
  },
  {
    valor: 'justificado',
    etiqueta: 'Justif.',
    Icono: Clock3,
    colorFondo: 'warningBg',
    colorBorde: 'warningBorder',
    colorTexto: 'warning',
  },
];

export function FilaAtletaAsistencia({
  jugador,
  estadoActual = '',
  observacion = '',
  onMarcar,
  onAbrirNota,
}) {
  const { colors } = useTheme();
  const nombreCompleto = `${jugador.apellido || ''}, ${jugador.nombre || ''}`.replace(/^,\s*|,\s*$/g, '');
  const subtitulo = [
    jugador.posicion || null,
    jugador.tipo_asignacion === 'refuerzo' ? 'Refuerzo' : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const tieneNota = Boolean(observacion && observacion.trim().length > 0);

  return (
    <View
      style={[
        styles.tarjeta,
        {
          backgroundColor: colors.bgSurface,
          borderColor: colors.borderSubtle,
        },
      ]}
    >
      <View style={styles.cabecera}>
        <View
          style={[
            styles.dorsalCaja,
            {
              backgroundColor: colors.brandPrimarySoft,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          <Text
            style={[TYPOGRAPHY.mono, TABULAR_NUMS, { color: colors.brandInteractive }]}
            numberOfLines={1}
          >
            {jugador.dorsal ? `#${jugador.dorsal}` : '—'}
          </Text>
        </View>

        <View style={styles.bloqueNombre}>
          <Text
            style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {nombreCompleto || 'Atleta'}
          </Text>
          {subtitulo ? (
            <Text
              style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {subtitulo}
            </Text>
          ) : null}
        </View>

        <Pressable
          onPress={() => onAbrirNota(jugador)}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`Agregar nota para ${nombreCompleto}`}
          style={[
            styles.botonNota,
            {
              backgroundColor: tieneNota ? colors.brandPrimarySoft : colors.bgSubtle,
              borderColor: tieneNota ? colors.brandInteractive : colors.borderSubtle,
            },
          ]}
        >
          <MessageSquare
            size={16}
            strokeWidth={1.75}
            color={tieneNota ? colors.brandInteractive : colors.textMuted}
          />
        </Pressable>
      </View>

      {tieneNota ? (
        <Text
          style={[TYPOGRAPHY.caption, styles.textoNota, { color: colors.textSecondary }]}
          numberOfLines={2}
        >
          Nota: {observacion}
        </Text>
      ) : null}

      <View style={styles.filaAcciones}>
        {OPCIONES_ESTADO.map((opcion) => {
          const activo = estadoActual === opcion.valor;
          const IconoComp = opcion.Icono;
          return (
            <Pressable
              key={opcion.valor}
              onPress={() => onMarcar(String(jugador.id_jugador || jugador.id), opcion.valor)}
              accessibilityRole="button"
              accessibilityState={{ selected: activo }}
              style={({ pressed }) => [
                styles.botonEstado,
                {
                  backgroundColor: activo ? colors[opcion.colorFondo] : colors.bgSubtle,
                  borderColor: activo ? colors[opcion.colorBorde] : colors.borderSubtle,
                },
                pressed && { opacity: 0.85 },
              ]}
            >
              <IconoComp
                size={15}
                strokeWidth={2}
                color={activo ? colors[opcion.colorTexto] : colors.textMuted}
              />
              <Text
                style={[
                  TYPOGRAPHY.label,
                  {
                    color: activo ? colors[opcion.colorTexto] : colors.textSecondary,
                  },
                ]}
                numberOfLines={1}
              >
                {opcion.etiqueta}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.sm + 2,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
  },
  dorsalCaja: {
    minWidth: 44,
    height: 36,
    paddingHorizontal: SPACING.xs + 2,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloqueNombre: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  botonNota: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoNota: {
    paddingHorizontal: SPACING.xs,
  },
  filaAcciones: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  botonEstado: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.xs,
  },
});

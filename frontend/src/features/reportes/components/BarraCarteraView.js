import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { formatearUsd } from '../../finanzas/validators/finanzasValidator';

export function BarraCarteraView({ composicion }) {
  const { colors } = useTheme();

  const segmentos = [
    {
      id: 'pagadas',
      etiqueta: 'Pagadas',
      cantidad: composicion?.pagadas?.cantidad ?? 0,
      montoUsd: composicion?.pagadas?.monto_usd ?? '0.00',
      color: colors.success,
    },
    {
      id: 'pendientes',
      etiqueta: 'Pendientes',
      cantidad: composicion?.pendientes?.cantidad ?? 0,
      montoUsd: composicion?.pendientes?.monto_usd ?? '0.00',
      color: colors.info,
    },
    {
      id: 'parciales',
      etiqueta: 'Parciales',
      cantidad: composicion?.parciales?.cantidad ?? 0,
      montoUsd: composicion?.parciales?.monto_usd ?? '0.00',
      color: colors.warning,
    },
    {
      id: 'vencidas',
      etiqueta: 'Vencidas',
      cantidad: composicion?.vencidas?.cantidad ?? 0,
      montoUsd: composicion?.vencidas?.monto_usd ?? '0.00',
      color: colors.danger,
    },
  ];

  const totalCantidad = segmentos.reduce((acc, s) => acc + s.cantidad, 0);
  const exoneradas = composicion?.exoneradas?.cantidad ?? 0;

  if (totalCantidad === 0 && exoneradas === 0) {
    return (
      <View style={styles.vacio}>
        <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
          Aún no hay obligaciones emitidas para graficar la cartera.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.contenedor}>
      <View style={[styles.barraApilada, { backgroundColor: colors.bgSubtle }]}>
        {segmentos
          .filter((s) => s.cantidad > 0)
          .map((s) => (
            <View
              key={s.id}
              style={{
                flex: s.cantidad,
                height: '100%',
                backgroundColor: s.color,
              }}
            />
          ))}
      </View>

      <View style={styles.cuadricula}>
        {segmentos.map((s) => {
          const pct = totalCantidad > 0 ? ((s.cantidad / totalCantidad) * 100).toFixed(0) : '0';
          return (
            <View
              key={s.id}
              style={[
                styles.celda,
                {
                  backgroundColor: colors.bgSubtle,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.filaTitulo}>
                <View style={[styles.punto, { backgroundColor: s.color }]} />
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  {s.etiqueta}
                </Text>
              </View>
              <Text style={[TYPOGRAPHY.cardTitle, TABULAR_NUMS, { color: colors.textPrimary }]}>
                {formatearUsd(s.montoUsd)}
              </Text>
              <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                {s.cantidad} obl. ({pct}%)
              </Text>
            </View>
          );
        })}
      </View>

      {exoneradas > 0 ? (
        <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
          Exoneradas por beca total: {exoneradas} obligaciones.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: SPACING.md,
  },
  vacio: {
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  barraApilada: {
    height: 14,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
  },
  cuadricula: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  celda: {
    width: '48%',
    flexGrow: 1,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: 2,
  },
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
  },
  punto: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
  },
});

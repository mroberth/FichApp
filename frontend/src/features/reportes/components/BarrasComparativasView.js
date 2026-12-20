import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { formatearUsd } from '../../finanzas/validators/finanzasValidator';

const MESES_CORTOS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

const ALTURA_MAXIMA_BARRA = 132;

function obtenerEtiquetaMes(item) {
  const idx = Number(item?.mes) - 1;
  return MESES_CORTOS[idx] || String(item?.periodo || '').slice(5, 7);
}

function formatearCompacto(valor) {
  const num = Number(valor ?? 0);
  if (!Number.isFinite(num) || num <= 0) {
    return '0';
  }
  if (num >= 1000) {
    return `$${(num / 1000).toFixed(1)}k`;
  }
  return `$${Math.round(num)}`;
}

export function BarrasComparativasView({ datos = [] }) {
  const { colors } = useTheme();
  const [indiceSeleccionado, setIndiceSeleccionado] = useState(
    datos.length > 0 ? datos.length - 1 : 0
  );

  const maximo = useMemo(() => {
    const valores = datos.flatMap((d) => [
      Number(d.ingresos_usd ?? 0),
      Number(d.egresos_usd ?? 0),
    ]);
    return Math.max(1, ...valores);
  }, [datos]);

  if (!datos.length) {
    return (
      <View style={styles.vacio}>
        <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
          Aún no hay movimientos suficientes para graficar la evolución mensual.
        </Text>
      </View>
    );
  }

  const indiceActivo = Math.min(indiceSeleccionado, datos.length - 1);
  const activo = datos[indiceActivo];
  const flujoActivo = Number(activo?.flujo_neto_usd ?? 0);

  return (
    <View style={styles.contenedor}>
      <View style={styles.leyendaFila}>
        <View style={styles.leyendaItem}>
          <View style={[styles.puntoLeyenda, { backgroundColor: colors.brandInteractive }]} />
          <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>Ingresos</Text>
        </View>
        <View style={styles.leyendaItem}>
          <View style={[styles.puntoLeyenda, { backgroundColor: colors.danger }]} />
          <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>Egresos</Text>
        </View>
        <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted, marginLeft: 'auto' }]}>
          Tope: {formatearCompacto(maximo)}
        </Text>
      </View>

      <View
        style={[
          styles.areaGrafico,
          { borderBottomColor: colors.borderSubtle },
        ]}
      >
        <View style={[styles.lineaGuia, styles.lineaGuiaTop, { borderTopColor: colors.borderSubtle }]} />
        <View style={[styles.lineaGuia, styles.lineaGuiaMid, { borderTopColor: colors.borderSubtle }]} />

        <View style={styles.filaColumnas}>
          {datos.map((item, idx) => {
            const ing = Number(item.ingresos_usd ?? 0);
            const egr = Number(item.egresos_usd ?? 0);
            const altIng = ing > 0 ? Math.max(6, Math.round((ing / maximo) * ALTURA_MAXIMA_BARRA)) : 2;
            const altEgr = egr > 0 ? Math.max(6, Math.round((egr / maximo) * ALTURA_MAXIMA_BARRA)) : 2;
            const seleccionado = idx === indiceActivo;

            return (
              <Pressable
                key={item.periodo}
                onPress={() => setIndiceSeleccionado(idx)}
                accessibilityRole="button"
                accessibilityLabel={`${obtenerEtiquetaMes(item)} ${item.anio}`}
                style={[
                  styles.columna,
                  seleccionado && {
                    backgroundColor: colors.bgSubtle,
                    borderRadius: RADIUS.sm,
                  },
                ]}
              >
                <View style={styles.parBarras}>
                  <View
                    style={[
                      styles.barra,
                      {
                        height: altIng,
                        backgroundColor: ing > 0 ? colors.brandInteractive : colors.borderSubtle,
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.barra,
                      {
                        height: altEgr,
                        backgroundColor: egr > 0 ? colors.danger : colors.borderSubtle,
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    TYPOGRAPHY.badge,
                    TABULAR_NUMS,
                    {
                      color: seleccionado ? colors.textPrimary : colors.textMuted,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {obtenerEtiquetaMes(item)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {activo ? (
        <View
          style={[
            styles.resumenMes,
            {
              backgroundColor: colors.bgSubtle,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          <View style={styles.resumenCabecera}>
            <Text style={[TYPOGRAPHY.label, TABULAR_NUMS, { color: colors.textPrimary }]}>
              {obtenerEtiquetaMes(activo)} {activo.anio}
            </Text>
            <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
              {activo.pagos_confirmados} pagos · {activo.gastos_activos} gastos
            </Text>
          </View>
          <View style={styles.resumenMontos}>
            <View style={styles.resumenCelda}>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>Ingresos</Text>
              <Text style={[TYPOGRAPHY.label, TABULAR_NUMS, { color: colors.brandInteractive }]}>
                {formatearUsd(activo.ingresos_usd)}
              </Text>
            </View>
            <View style={styles.resumenCelda}>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>Egresos</Text>
              <Text style={[TYPOGRAPHY.label, TABULAR_NUMS, { color: colors.danger }]}>
                {formatearUsd(activo.egresos_usd)}
              </Text>
            </View>
            <View style={[styles.resumenCelda, styles.resumenCeldaDer]}>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>Neto</Text>
              <Text
                style={[
                  TYPOGRAPHY.label,
                  TABULAR_NUMS,
                  { color: flujoActivo < 0 ? colors.danger : colors.success },
                ]}
              >
                {formatearUsd(activo.flujo_neto_usd)}
              </Text>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: SPACING.md,
  },
  vacio: {
    paddingVertical: SPACING.lg,
    alignItems: 'center',
  },
  leyendaFila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.base,
  },
  leyendaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
  },
  puntoLeyenda: {
    width: 10,
    height: 10,
    borderRadius: RADIUS.xs,
  },
  areaGrafico: {
    position: 'relative',
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xs,
    borderBottomWidth: 1,
  },
  lineaGuia: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    opacity: 0.6,
  },
  lineaGuiaTop: {
    top: SPACING.sm,
  },
  lineaGuiaMid: {
    top: SPACING.sm + Math.round(ALTURA_MAXIMA_BARRA / 2),
  },
  filaColumnas: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  columna: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.xs,
    gap: SPACING.xs + 2,
  },
  parBarras: {
    height: ALTURA_MAXIMA_BARRA,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 3,
  },
  barra: {
    width: 11,
    borderTopLeftRadius: RADIUS.xs,
    borderTopRightRadius: RADIUS.xs,
  },
  resumenMes: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  resumenCabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resumenMontos: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  resumenCelda: {
    flex: 1,
    gap: 2,
  },
  resumenCeldaDer: {
    alignItems: 'flex-end',
  },
});

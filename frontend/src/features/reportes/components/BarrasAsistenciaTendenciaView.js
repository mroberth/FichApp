import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';

const ALTURA_MAXIMA_BARRA = 128;

function etiquetaCortaPeriodo(periodo) {
  const texto = String(periodo || '');
  if (texto.includes('S')) {
    return texto.slice(5);
  }
  return texto.slice(5, 7) || texto;
}

export function BarrasAsistenciaTendenciaView({ datos = [] }) {
  const { colors } = useTheme();
  const [indiceSeleccionado, setIndiceSeleccionado] = useState(
    datos.length > 0 ? datos.length - 1 : 0
  );

  if (!datos.length) {
    return (
      <View style={styles.vacio}>
        <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
          No hay sesiones registradas en el rango seleccionado.
        </Text>
      </View>
    );
  }

  const indiceActivo = Math.min(indiceSeleccionado, datos.length - 1);
  const activo = datos[indiceActivo];
  const visibles = datos.slice(-8);

  return (
    <View style={styles.contenedor}>
      <View style={styles.leyendaFila}>
        <View style={styles.leyendaItem}>
          <View style={[styles.punto, { backgroundColor: colors.success }]} />
          <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>Presente</Text>
        </View>
        <View style={styles.leyendaItem}>
          <View style={[styles.punto, { backgroundColor: colors.danger }]} />
          <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>Falta</Text>
        </View>
        <View style={styles.leyendaItem}>
          <View style={[styles.punto, { backgroundColor: colors.warning }]} />
          <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>Justif.</Text>
        </View>
        <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted, marginLeft: 'auto' }]}>
          100%
        </Text>
      </View>

      <View style={[styles.areaGrafico, { borderBottomColor: colors.borderSubtle }]}>
        <View style={[styles.lineaGuia, styles.lineaGuiaTop, { borderTopColor: colors.borderSubtle }]} />
        <View style={[styles.lineaGuia, styles.lineaGuiaMid, { borderTopColor: colors.borderSubtle }]} />

        <View style={styles.filaColumnas}>
          {visibles.map((item, idxLocal) => {
            const idxReal = datos.length - visibles.length + idxLocal;
            const total = Math.max(0, Number(item.total_registros ?? 0));
            const asistio = Number(item.total_asistio ?? 0);
            const falta = Number(item.total_no_asistio ?? 0);
            const just = Number(item.total_justificado ?? 0);
            const altAsis = total > 0 ? Math.round((asistio / total) * ALTURA_MAXIMA_BARRA) : 0;
            const altFalta = total > 0 ? Math.round((falta / total) * ALTURA_MAXIMA_BARRA) : 0;
            const altJust = total > 0 ? Math.round((just / total) * ALTURA_MAXIMA_BARRA) : 0;
            const seleccionado = idxReal === indiceActivo;

            return (
              <Pressable
                key={item.periodo}
                onPress={() => setIndiceSeleccionado(idxReal)}
                accessibilityRole="button"
                accessibilityLabel={`Período ${item.periodo}`}
                style={[
                  styles.columna,
                  seleccionado && {
                    backgroundColor: colors.bgSubtle,
                    borderRadius: RADIUS.sm,
                  },
                ]}
              >
                <View style={styles.barraApilada}>
                  {total > 0 ? (
                    <>
                      {altFalta > 0 ? (
                        <View style={[styles.seg, { height: altFalta, backgroundColor: colors.danger }]} />
                      ) : null}
                      {altJust > 0 ? (
                        <View style={[styles.seg, { height: altJust, backgroundColor: colors.warning }]} />
                      ) : null}
                      {altAsis > 0 ? (
                        <View style={[styles.seg, { height: altAsis, backgroundColor: colors.success }]} />
                      ) : null}
                    </>
                  ) : (
                    <View style={[styles.seg, { height: 2, backgroundColor: colors.borderSubtle }]} />
                  )}
                </View>
                <Text
                  style={[
                    TYPOGRAPHY.badge,
                    TABULAR_NUMS,
                    { color: seleccionado ? colors.textPrimary : colors.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {etiquetaCortaPeriodo(item.periodo)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {activo ? (
        <View
          style={[
            styles.detalle,
            { backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.detalleCabecera}>
            <Text style={[TYPOGRAPHY.label, TABULAR_NUMS, { color: colors.textPrimary }]}>
              {activo.periodo}
            </Text>
            <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
              {activo.total_sesiones} sesiones · {activo.total_registros} marcas
            </Text>
          </View>
          <View style={styles.detalleFila}>
            <View style={styles.celda}>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>Asistencia</Text>
              <Text style={[TYPOGRAPHY.label, TABULAR_NUMS, { color: colors.success }]}>
                {activo.asistencia_pct}% ({activo.total_asistio})
              </Text>
            </View>
            <View style={styles.celda}>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>Faltas</Text>
              <Text style={[TYPOGRAPHY.label, TABULAR_NUMS, { color: colors.danger }]}>
                {activo.falta_pct}% ({activo.total_no_asistio})
              </Text>
            </View>
            <View style={[styles.celda, styles.celdaDer]}>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>Justif.</Text>
              <Text style={[TYPOGRAPHY.label, TABULAR_NUMS, { color: colors.warning }]}>
                {activo.justificado_pct}% ({activo.total_justificado})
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
    gap: SPACING.md,
  },
  leyendaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
  },
  punto: {
    width: 9,
    height: 9,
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
  barraApilada: {
    height: ALTURA_MAXIMA_BARRA,
    width: 18,
    justifyContent: 'flex-end',
    borderTopLeftRadius: RADIUS.xs,
    borderTopRightRadius: RADIUS.xs,
    overflow: 'hidden',
  },
  seg: {
    width: '100%',
  },
  detalle: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  detalleCabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detalleFila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  celda: {
    flex: 1,
    gap: 2,
  },
  celdaDer: {
    alignItems: 'flex-end',
  },
});

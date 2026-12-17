import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge } from '../../../shared/components/Badge';
import { FormModal } from '../../../shared/components/FormModal';
import {
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import {
  extraerDetallesHumanos,
  formatearAccionLegible,
  formatearEntidadLegible,
  formatearFechaHoraAuditoria,
  obtenerNombreResponsable,
  obtenerVarianteBadgeAccion,
} from '../validators/auditoriaFormatter';

export function AuditoriaDetalleModal({ visible, registro, onCerrar }) {
  const { colors } = useTheme();

  const detalles = useMemo(
    () => extraerDetallesHumanos(registro?.metadatos),
    [registro?.metadatos]
  );

  if (!registro) {
    return null;
  }

  const badge = obtenerVarianteBadgeAccion(registro.accion);
  const responsable = obtenerNombreResponsable(registro);
  const entidad = formatearEntidadLegible(registro.tipo_entidad);
  const fechaHora = formatearFechaHoraAuditoria(registro.creado_en);

  return (
    <FormModal
      visible={visible}
      titulo={formatearAccionLegible(registro.accion)}
      subtitulo={`${entidad} · ${fechaHora}`}
      textoGuardar="Cerrar"
      ocultarCancelar
      onGuardar={onCerrar}
      onCerrar={onCerrar}
    >
      <View
        style={[
          styles.tarjeta,
          { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
        ]}
      >
        <View style={styles.filaDato}>
          <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
            Tipo de movimiento
          </Text>
          <Badge etiqueta={badge.etiqueta} variante={badge.variante} />
        </View>
        <FilaClaveValor etiqueta="Realizado por" valor={responsable} />
        {registro.academia_nombre ? (
          <FilaClaveValor etiqueta="Academia" valor={registro.academia_nombre} />
        ) : null}
        <FilaClaveValor etiqueta="Sección" valor={entidad} />
        <FilaClaveValor etiqueta="Fecha y hora" valor={fechaHora} />
      </View>

      <View style={styles.bloqueDetalles}>
        <Text style={[TYPOGRAPHY.label, { color: colors.textPrimary }]}>
          Detalles del movimiento
        </Text>

        {detalles.length === 0 ? (
          <View
            style={[
              styles.tarjeta,
              { backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle },
            ]}
          >
            <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
              Operación registrada correctamente sin detalles adicionales.
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.tarjeta,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            {detalles.map((item, indice) => (
              <React.Fragment key={item.id}>
                <FilaClaveValor etiqueta={item.etiqueta} valor={item.valor} />
                {indice < detalles.length - 1 ? (
                  <View
                    style={[styles.divisor, { backgroundColor: colors.borderSubtle }]}
                  />
                ) : null}
              </React.Fragment>
            ))}
          </View>
        )}
      </View>
    </FormModal>
  );
}

function FilaClaveValor({ etiqueta, valor }) {
  const { colors } = useTheme();
  return (
    <View style={styles.filaDato}>
      <Text
        style={[TYPOGRAPHY.caption, styles.etiqueta, { color: colors.textSecondary }]}
      >
        {etiqueta}
      </Text>
      <Text
        style={[
          TYPOGRAPHY.bodyMedium,
          TABULAR_NUMS,
          styles.valor,
          { color: colors.textPrimary },
        ]}
      >
        {valor}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  bloqueDetalles: {
    gap: SPACING.sm,
  },
  filaDato: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  etiqueta: {
    flexShrink: 0,
  },
  valor: {
    flex: 1,
    textAlign: 'right',
  },
  divisor: {
    height: 1,
  },
});

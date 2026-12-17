import React from 'react';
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
  formatearAccionLegible,
  formatearEntidadLegible,
  formatearFechaHoraAuditoria,
  obtenerVarianteBadgeAccion,
} from '../validators/auditoriaFormatter';

export function AuditoriaDetalleModal({ visible, registro, onCerrar }) {
  const { colors } = useTheme();

  if (!registro) {
    return null;
  }

  const badge = obtenerVarianteBadgeAccion(registro.accion);
  const nombreUsuario =
    [registro.usuario_nombre, registro.usuario_apellido].filter(Boolean).join(' ') ||
    registro.nombre_usuario ||
    'Sistema';
  const metadatosTexto = JSON.stringify(registro.metadatos || {}, null, 2);

  return (
    <FormModal
      visible={visible}
      titulo={formatearAccionLegible(registro.accion)}
      subtitulo={`${formatearEntidadLegible(registro.tipo_entidad)} · ${formatearFechaHoraAuditoria(registro.creado_en)}`}
      textoGuardar="Cerrar"
      textoCancelar="Volver"
      onGuardar={onCerrar}
      onCerrar={onCerrar}
    >
      <View
        style={[
          styles.tarjeta,
          { backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle },
        ]}
      >
        <View style={styles.filaSuperior}>
          <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
            Clasificación del evento
          </Text>
          <Badge etiqueta={badge.etiqueta} variante={badge.variante} />
        </View>
        <Text style={[TYPOGRAPHY.mono, { color: colors.textPrimary }]}>
          {registro.accion}
        </Text>
      </View>

      <View
        style={[
          styles.tarjeta,
          { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
        ]}
      >
        <FilaClaveValor etiqueta="Responsable" valor={nombreUsuario} />
        <FilaClaveValor
          etiqueta="Entidad"
          valor={formatearEntidadLegible(registro.tipo_entidad)}
        />
        <FilaClaveValor
          etiqueta="Fecha y hora"
          valor={formatearFechaHoraAuditoria(registro.creado_en)}
        />
        <View style={styles.bloqueId}>
          <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
            ID de entidad afectada
          </Text>
          <Text style={[TYPOGRAPHY.mono, { color: colors.textPrimary }]} selectable>
            {registro.id_entidad}
          </Text>
        </View>
      </View>

      <View style={styles.bloqueMeta}>
        <Text style={[TYPOGRAPHY.label, { color: colors.textPrimary }]}>
          Metadatos registrados (JSONB inmutable)
        </Text>
        <View
          style={[
            styles.cajaJson,
            { backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle },
          ]}
        >
          <Text style={[TYPOGRAPHY.mono, { color: colors.textPrimary }]} selectable>
            {metadatosTexto}
          </Text>
        </View>
      </View>
    </FormModal>
  );
}

function FilaClaveValor({ etiqueta, valor }) {
  const { colors } = useTheme();
  return (
    <View style={styles.filaDato}>
      <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>{etiqueta}</Text>
      <Text style={[TYPOGRAPHY.bodyMedium, TABULAR_NUMS, { color: colors.textPrimary }]}>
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
    gap: SPACING.xs + 2,
  },
  filaSuperior: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filaDato: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  bloqueId: {
    gap: 2,
    paddingTop: SPACING.xs,
  },
  bloqueMeta: {
    gap: SPACING.sm,
  },
  cajaJson: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
});

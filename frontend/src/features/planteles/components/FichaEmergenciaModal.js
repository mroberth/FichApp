import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Activity, AlertTriangle, Calendar, HeartPulse, Phone, User } from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { FormModal } from '../../../shared/components/FormModal';
import { StateView } from '../../../shared/components/StateView';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { useFichaMedica } from '../../atletas/hooks/useAtletas';
import { formatearFechaCorta } from '../../deportivo/validators/estructuraValidator';

function FilaDetalle({ icono, etiqueta, valor, destacado = false }) {
  const { colors } = useTheme();
  return (
    <View style={styles.filaDetalle}>
      <View style={[styles.cajaIcono, { backgroundColor: colors.bgSubtle }]}>{icono}</View>
      <View style={styles.bloqueTexto}>
        <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>{etiqueta}</Text>
        <Text
          style={[
            destacado ? TYPOGRAPHY.cardTitle : TYPOGRAPHY.bodyMedium,
            TABULAR_NUMS,
            { color: colors.textPrimary },
          ]}
        >
          {valor}
        </Text>
      </View>
    </View>
  );
}

export function FichaEmergenciaModal({ visible, atleta = null, onCerrar }) {
  const { colors } = useTheme();
  const { ficha, cargando, error, recargar } = useFichaMedica(atleta?.id_jugador, visible);

  const nombreAtleta = atleta ? `${atleta.nombre} ${atleta.apellido}` : 'Atleta';
  const numeroEmergencia = ficha?.numero_emergencia || '';

  const llamarEmergencia = async () => {
    if (!numeroEmergencia) {
      return;
    }
    const telLimpio = String(numeroEmergencia).replace(/[^0-9+]/g, '');
    if (!telLimpio) {
      return;
    }
    try {
      await Linking.openURL(`tel:${telLimpio}`);
    } catch {
      // Silencioso si el emulador no soporta llamadas
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo="Ficha de emergencia"
      subtitulo={nombreAtleta}
      textoCancelar="Cerrar"
      textoGuardar={numeroEmergencia ? 'Llamar emergencia' : 'Sin teléfono'}
      puedeGuardar={Boolean(numeroEmergencia && !cargando && !error)}
      onGuardar={llamarEmergencia}
      onCerrar={onCerrar}
    >
      {cargando ? (
        <StateView estado="loading" compacto titulo="Consultando ficha médica..." />
      ) : error ? (
        <StateView
          estado="error"
          compacto
          titulo="No se pudo cargar la ficha médica"
          mensaje={error?.mensaje || error?.message || 'Verifica tu conexión e intenta de nuevo.'}
          textoAccion="Reintentar"
          onAccion={recargar}
        />
      ) : !ficha ? (
        <StateView
          estado="empty"
          compacto
          titulo="Sin ficha médica registrada"
          mensaje="Este atleta aún no tiene datos clínicos ni contacto de emergencia cargados por la administración."
          icono={<HeartPulse size={24} strokeWidth={1.75} color={colors.warning} />}
        />
      ) : (
        <View
          style={[
            styles.tarjetaResumen,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          <View style={styles.filaSangre}>
            <View style={styles.bloqueSangre}>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                Grupo sanguíneo
              </Text>
              <Text style={[TYPOGRAPHY.h2, TABULAR_NUMS, { color: colors.textPrimary }]}>
                {ficha.grupo_sanguineo || 'No especificado'}
              </Text>
            </View>
            <Badge
              etiqueta={ficha.grupo_sanguineo ? 'Emergencia' : 'Incompleto'}
              variante={ficha.grupo_sanguineo ? 'peligro' : 'advertencia'}
            />
          </View>

          <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />

          <FilaDetalle
            icono={<AlertTriangle size={16} strokeWidth={1.75} color={colors.warning} />}
            etiqueta="Alergias"
            valor={ficha.alergias || 'Ninguna registrada'}
          />

          <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />

          <FilaDetalle
            icono={<Activity size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
            etiqueta="Condición médica"
            valor={ficha.condicion_medica || 'Sin condiciones reportadas'}
          />

          <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />

          <FilaDetalle
            icono={<User size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
            etiqueta="Contacto de emergencia"
            valor={ficha.contacto_emergencia || 'Sin contacto registrado'}
            destacado
          />

          <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />

          <FilaDetalle
            icono={<Phone size={16} strokeWidth={1.75} color={colors.success} />}
            etiqueta="Teléfono de emergencia"
            valor={ficha.numero_emergencia || 'Sin número registrado'}
            destacado
          />

          {ficha.fecha_certificado_medico ? (
            <>
              <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />
              <FilaDetalle
                icono={<Calendar size={16} strokeWidth={1.75} color={colors.textMuted} />}
                etiqueta="Certificado médico"
                valor={formatearFechaCorta(ficha.fecha_certificado_medico)}
              />
            </>
          ) : null}
        </View>
      )}
    </FormModal>
  );
}

const styles = StyleSheet.create({
  tarjetaResumen: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  filaSangre: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md + 2,
    gap: SPACING.md,
  },
  bloqueSangre: {
    flex: 1,
    gap: 2,
  },
  filaDetalle: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
  },
  cajaIcono: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  bloqueTexto: {
    flex: 1,
    gap: 2,
  },
  divisor: {
    height: 1,
  },
});

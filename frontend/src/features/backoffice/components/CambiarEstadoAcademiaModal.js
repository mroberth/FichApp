import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { MAX_MOTIVO, OPCIONES_ESTADO_ACADEMIA } from '../validators/backofficeValidator';

export function CambiarEstadoAcademiaModal({
  visible,
  academia,
  guardando = false,
  onConfirmar,
  onCerrar,
}) {
  const { colors } = useTheme();
  const [estado, setEstado] = useState('activo');
  const [motivo, setMotivo] = useState('');
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (!visible || !academia) {
      return;
    }
    setEstado(academia.estado || 'activo');
    setMotivo('');
    setErrorGeneral('');
  }, [visible, academia]);

  if (!academia) {
    return null;
  }

  const cambioDetectado = estado !== academia.estado;
  const revocaSesiones = estado !== 'activo';
  const puedeGuardar = cambioDetectado && motivo.trim().length <= MAX_MOTIVO;

  const manejarGuardar = async () => {
    if (!puedeGuardar) {
      return;
    }
    setErrorGeneral('');
    try {
      await onConfirmar({
        estado,
        motivo: motivo.trim() || null,
      });
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudo actualizar el estado de la academia.');
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo="Cambiar estado de academia"
      subtitulo={academia.nombre}
      textoGuardar="Aplicar estado"
      guardando={guardando}
      puedeGuardar={puedeGuardar}
      errorGeneral={errorGeneral}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Select
        etiqueta="Nuevo estado"
        valor={estado}
        opciones={OPCIONES_ESTADO_ACADEMIA}
        onSeleccionar={setEstado}
        tituloModal="Estado operativo de la academia"
      />

      {revocaSesiones && cambioDetectado ? (
        <View
          style={[
            styles.alerta,
            {
              backgroundColor: colors.warningBg,
              borderColor: colors.warningBorder,
            },
          ]}
        >
          <AlertTriangle size={18} strokeWidth={1.75} color={colors.warning} />
          <Text style={[TYPOGRAPHY.caption, styles.textoAlerta, { color: colors.warning }]}>
            Al pasar la academia a {estado}, se cerrarán de inmediato todas las sesiones activas de sus administradores y entrenadores.
          </Text>
        </View>
      ) : null}

      <Input
        etiqueta="Motivo del cambio (opcional)"
        valor={motivo}
        onChangeText={setMotivo}
        placeholder="Ej. Suspensión por renovación pendiente"
        regla="Quedará registrado en la bitácora global de auditoría."
        maxLength={MAX_MOTIVO}
        mostrarContador
      />
    </FormModal>
  );
}

const styles = StyleSheet.create({
  alerta: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  textoAlerta: {
    flex: 1,
  },
});

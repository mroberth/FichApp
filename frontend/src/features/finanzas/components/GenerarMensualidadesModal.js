import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { MESES_OPCIONES, sanitizarEntero } from '../validators/finanzasValidator';

export function GenerarMensualidadesModal({
  visible,
  guardando,
  onGenerar,
  onCerrar,
}) {
  const { colors } = useTheme();
  const hoy = new Date();

  const [anio, setAnio] = useState(String(hoy.getFullYear()));
  const [mes, setMes] = useState(String(hoy.getMonth() + 1));
  const [descripcion, setDescripcion] = useState('');
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (visible) {
      const ahora = new Date();
      setAnio(String(ahora.getFullYear()));
      setMes(String(ahora.getMonth() + 1));
      setDescripcion('');
      setErrorGeneral('');
    }
  }, [visible]);

  const anioNum = Number(anio);
  const valido = Number.isInteger(anioNum) && anioNum >= 2024 && anioNum <= 2100 && Boolean(mes);

  const manejarGenerar = async () => {
    if (!valido) {
      return;
    }
    setErrorGeneral('');
    try {
      await onGenerar({
        anio: anioNum,
        mes: Number(mes),
        descripcion: descripcion.trim() || undefined,
      });
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudieron generar las mensualidades del periodo.');
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo="Generar mensualidades del mes"
      subtitulo="Emisión idempotente para todos los atletas activos según política y becas vigentes."
      textoGuardar="Generar mensualidades"
      guardando={guardando}
      puedeGuardar={valido}
      errorGeneral={errorGeneral}
      onGuardar={manejarGenerar}
      onCerrar={onCerrar}
    >
      <View
        style={[
          styles.nota,
          { backgroundColor: colors.infoBg, borderColor: colors.infoBorder },
        ]}
      >
        <Text style={[TYPOGRAPHY.caption, { color: colors.info }]}>
          Los atletas que ya tengan emitida la mensualidad de este mes se omiten automáticamente sin duplicar cargos.
        </Text>
      </View>

      <Select
        etiqueta="Mes a emitir"
        valor={mes}
        opciones={MESES_OPCIONES}
        onSeleccionar={setMes}
        tituloModal="Seleccionar mes"
      />

      <Input
        etiqueta="Año"
        valor={anio}
        onChangeText={(texto) => setAnio(sanitizarEntero(texto, 4))}
        placeholder="2026"
        regla="Año calendario entre 2024 y 2100."
        error={!valido && anio ? 'Ingresa un año entre 2024 y 2100.' : ''}
        keyboardType="numeric"
        maxLength={4}
        mostrarContador
      />

      <Input
        etiqueta="Descripción personalizada (opcional)"
        valor={descripcion}
        onChangeText={setDescripcion}
        placeholder="Ej. Mensualidad Diciembre 2026"
        regla="Si queda vacío se genera automáticamente."
        maxLength={150}
        mostrarContador
      />
    </FormModal>
  );
}

const styles = StyleSheet.create({
  nota: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
});

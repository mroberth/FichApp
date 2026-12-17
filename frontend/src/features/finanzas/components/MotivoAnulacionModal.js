import React, { useEffect, useState } from 'react';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';

export function MotivoAnulacionModal({
  visible,
  titulo,
  subtitulo,
  textoConfirmar = 'Confirmar reversión',
  guardando,
  onConfirmar,
  onCerrar,
}) {
  const [motivo, setMotivo] = useState('');
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (visible) {
      setMotivo('');
      setErrorGeneral('');
    }
  }, [visible]);

  const valido = motivo.trim().length >= 5;

  const manejarConfirmar = async () => {
    if (!valido) {
      return;
    }
    setErrorGeneral('');
    try {
      await onConfirmar(motivo.trim());
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudo completar la operación.');
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo={titulo}
      subtitulo={subtitulo}
      textoGuardar={textoConfirmar}
      guardando={guardando}
      puedeGuardar={valido}
      errorGeneral={errorGeneral}
      onGuardar={manejarConfirmar}
      onCerrar={onCerrar}
    >
      <Input
        etiqueta="Motivo auditable"
        valor={motivo}
        onChangeText={setMotivo}
        placeholder="Describe el motivo exacto de esta anulación..."
        regla="Mínimo 5 caracteres. Operación inmutable sin borrado físico."
        error={motivo && !valido ? 'Ingresa al menos 5 caracteres.' : ''}
        maxLength={250}
        mostrarContador
      />
    </FormModal>
  );
}

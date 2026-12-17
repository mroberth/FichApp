import React, { useEffect, useState } from 'react';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { TimePicker } from '../../../shared/components/TimePicker';

export function MetadatosSesionModal({ visible, metadatos, onGuardar, onCerrar }) {
  const [horaInicio, setHoraInicio] = useState('');
  const [lugar, setLugar] = useState('');
  const [observaciones, setObservaciones] = useState('');

  useEffect(() => {
    if (visible) {
      setHoraInicio(metadatos?.horaInicio || '');
      setLugar(metadatos?.lugar || '');
      setObservaciones(metadatos?.observaciones || '');
    }
  }, [visible, metadatos]);

  const manejarGuardar = () => {
    onGuardar({
      horaInicio: horaInicio.trim(),
      lugar: lugar.trim(),
      observaciones: observaciones.trim(),
    });
    onCerrar();
  };

  return (
    <FormModal
      visible={visible}
      titulo="Datos de la práctica"
      subtitulo="Información opcional de horario, cancha y notas de la sesión."
      textoGuardar="Aplicar datos"
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <TimePicker
        etiqueta="Hora de inicio (opcional)"
        valor={horaInicio}
        onSeleccionar={setHoraInicio}
        placeholder="Seleccionar hora"
        regla="Selecciona la hora de inicio del entrenamiento."
        tituloModal="Hora de inicio"
        opcional
      />

      <Input
        etiqueta="Lugar o cancha (opcional)"
        valor={lugar}
        onChangeText={setLugar}
        placeholder="Ej. Cancha Principal Obelisco FC"
        regla="Máximo 150 caracteres."
        maxLength={150}
        mostrarContador
      />

      <Input
        etiqueta="Observaciones generales (opcional)"
        valor={observaciones}
        onChangeText={setObservaciones}
        placeholder="Ej. Entrenamiento técnico-táctico bajo lluvia"
        regla="Máximo 500 caracteres."
        maxLength={500}
        multiline
        mostrarContador
      />
    </FormModal>
  );
}

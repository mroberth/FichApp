import React, { useEffect, useMemo, useState } from 'react';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { sanitizarDecimal, validarTasaManual } from '../validators/finanzasValidator';

export function TasaCambioFormModal({ visible, guardando, onGuardar, onCerrar }) {
  const [valorTasa, setValorTasa] = useState('');
  const [fuente, setFuente] = useState('BCV');
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (visible) {
      setValorTasa('');
      setFuente('BCV');
      setErrorGeneral('');
    }
  }, [visible]);

  const validacion = useMemo(
    () => validarTasaManual({ valorTasa, fuente }),
    [valorTasa, fuente]
  );

  const manejarGuardar = async () => {
    if (!validacion.valido) {
      return;
    }
    setErrorGeneral('');
    try {
      await onGuardar({
        moneda_base: 'USD',
        moneda_cotizada: 'VES',
        valor_tasa: valorTasa,
        fuente: fuente.trim() || 'BCV',
      });
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudo registrar la tasa de cambio.');
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo="Registrar tasa BCV manual"
      subtitulo="Cotización oficial USD a VES congelada para pagos y gastos."
      textoGuardar="Guardar tasa"
      guardando={guardando}
      puedeGuardar={validacion.valido}
      errorGeneral={errorGeneral}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Input
        etiqueta="Valor de tasa (Bs. por 1 USD)"
        valor={valorTasa}
        onChangeText={(texto) => setValorTasa(sanitizarDecimal(texto, 8))}
        placeholder="Ej. 52.4500"
        regla="Número positivo con hasta 8 decimales."
        error={valorTasa ? validacion.errores.valorTasa : ''}
        keyboardType="decimal-pad"
        maxLength={18}
        mostrarContador
      />

      <Input
        etiqueta="Fuente de referencia"
        valor={fuente}
        onChangeText={setFuente}
        placeholder="BCV"
        regla="Etiqueta corta de origen (máx. 50 caracteres)."
        error={validacion.errores.fuente}
        maxLength={50}
        mostrarContador
      />
    </FormModal>
  );
}

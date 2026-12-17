import React, { useEffect, useMemo, useState } from 'react';
import { DatePicker } from '../../../shared/components/DatePicker';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import {
  OPCIONES_CATEGORIA_GASTO,
  OPCIONES_METODO_PAGO,
  formatearTasa,
  formatearUsd,
  generarClaveIdempotencia,
  sanitizarDecimal,
  validarGasto,
} from '../validators/finanzasValidator';

const OPCIONES_MONEDA = [
  { valor: 'USD', etiqueta: 'USD ($)' },
  { valor: 'VES', etiqueta: 'VES (Bs.)' },
];

function obtenerHoyIso() {
  return new Date().toISOString().slice(0, 10);
}

export function GastoFormModal({
  visible,
  tasaVigente = null,
  guardando,
  onGuardar,
  onCerrar,
}) {
  const [categoria, setCategoria] = useState('material_deportivo');
  const [concepto, setConcepto] = useState('');
  const [metodoPago, setMetodoPago] = useState('efectivo_usd');
  const [moneda, setMoneda] = useState('USD');
  const [montoOriginal, setMontoOriginal] = useState('');
  const [beneficiario, setBeneficiario] = useState('');
  const [referencia, setReferencia] = useState('');
  const [fechaGasto, setFechaGasto] = useState(obtenerHoyIso());
  const [claveIdempotencia, setClaveIdempotencia] = useState('');
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (visible) {
      setCategoria('material_deportivo');
      setConcepto('');
      setMetodoPago('efectivo_usd');
      setMoneda('USD');
      setMontoOriginal('');
      setBeneficiario('');
      setReferencia('');
      setFechaGasto(obtenerHoyIso());
      setClaveIdempotencia(generarClaveIdempotencia('gasto'));
      setErrorGeneral('');
    }
  }, [visible]);

  const manejarCambioMetodo = (nuevoMetodo) => {
    setMetodoPago(nuevoMetodo);
    const meta = OPCIONES_METODO_PAGO.find((m) => m.valor === nuevoMetodo);
    if (meta?.monedaFija) {
      setMoneda(meta.monedaFija);
    }
  };

  const valorTasa = Number(tasaVigente?.valor_tasa ?? 0);
  const equivalenteUsd = useMemo(() => {
    const num = Number(montoOriginal || 0);
    if (!Number.isFinite(num) || num <= 0) {
      return 0;
    }
    if (moneda === 'VES') {
      return valorTasa > 0 ? Math.round((num / valorTasa) * 100) / 100 : 0;
    }
    return num;
  }, [montoOriginal, moneda, valorTasa]);

  const validacion = useMemo(
    () =>
      validarGasto(
        { concepto, montoOriginal, moneda, fechaGasto },
        Boolean(tasaVigente && valorTasa > 0)
      ),
    [concepto, montoOriginal, moneda, fechaGasto, tasaVigente, valorTasa]
  );

  const manejarGuardar = async () => {
    if (!validacion.valido) {
      return;
    }
    setErrorGeneral('');
    try {
      await onGuardar({
        categoria,
        concepto: concepto.trim(),
        monto_original: montoOriginal,
        moneda,
        metodo_pago: metodoPago,
        referencia: referencia.trim() || null,
        beneficiario: beneficiario.trim() || null,
        fecha_gasto: fechaGasto,
        id_tasa_cambio: moneda === 'VES' ? tasaVigente?.id : null,
        clave_idempotencia: claveIdempotencia,
      });
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudo registrar el egreso.');
    }
  };

  const monedaBloqueada = Boolean(
    OPCIONES_METODO_PAGO.find((m) => m.valor === metodoPago)?.monedaFija
  );

  return (
    <FormModal
      visible={visible}
      titulo="Registrar egreso operativo"
      subtitulo="Asienta gastos administrativos en USD o VES con tasa BCV congelada."
      textoGuardar="Guardar egreso"
      guardando={guardando}
      puedeGuardar={validacion.valido}
      errorGeneral={errorGeneral}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Select
        etiqueta="Categoría del egreso"
        valor={categoria}
        opciones={OPCIONES_CATEGORIA_GASTO}
        onSeleccionar={setCategoria}
        tituloModal="Categoría de gasto"
      />

      <Input
        etiqueta="Concepto"
        valor={concepto}
        onChangeText={setConcepto}
        placeholder="Ej. Compra de balones y conos"
        regla="Descripción breve del gasto (máx. 150 caracteres)."
        error={concepto ? validacion.errores.concepto : ''}
        maxLength={150}
        mostrarContador
      />

      <Select
        etiqueta="Método de pago"
        valor={metodoPago}
        opciones={OPCIONES_METODO_PAGO}
        onSeleccionar={manejarCambioMetodo}
        tituloModal="Método de pago"
      />

      <Select
        etiqueta="Moneda"
        valor={moneda}
        opciones={OPCIONES_MONEDA}
        onSeleccionar={setMoneda}
        deshabilitado={monedaBloqueada}
        tituloModal="Moneda del egreso"
      />

      <Input
        etiqueta={`Monto (${moneda})`}
        valor={montoOriginal}
        onChangeText={(texto) => setMontoOriginal(sanitizarDecimal(texto, 2))}
        placeholder={moneda === 'VES' ? 'Ej. 2500.00' : 'Ej. 45.00'}
        regla={
          moneda === 'VES'
            ? tasaVigente
              ? `Tasa BCV ${formatearTasa(tasaVigente.valor_tasa)} → ${formatearUsd(equivalenteUsd)}`
              : 'Requiere tasa BCV vigente.'
            : 'Monto en dólares americanos.'
        }
        error={montoOriginal ? validacion.errores.montoOriginal : ''}
        keyboardType="decimal-pad"
        maxLength={14}
        mostrarContador
      />

      <Input
        etiqueta="Beneficiario / proveedor (opcional)"
        valor={beneficiario}
        onChangeText={setBeneficiario}
        placeholder="Ej. Deportes Lara C.A."
        maxLength={150}
        mostrarContador
      />

      <Input
        etiqueta="Referencia / factura (opcional)"
        valor={referencia}
        onChangeText={setReferencia}
        placeholder="Ej. FAC-00214"
        maxLength={100}
        mostrarContador
      />

      <DatePicker
        etiqueta="Fecha del gasto"
        valor={fechaGasto}
        onSeleccionar={setFechaGasto}
        error={validacion.errores.fechaGasto}
        tituloModal="Fecha del egreso"
      />
    </FormModal>
  );
}

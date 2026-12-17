import React, { useEffect, useMemo, useState } from 'react';
import { DatePicker } from '../../../shared/components/DatePicker';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { ToggleCheck } from '../../../shared/components/ToggleCheck';
import {
  sanitizarDecimal,
  sanitizarEntero,
  validarPolitica,
} from '../validators/finanzasValidator';

function obtenerHoyIso() {
  return new Date().toISOString().slice(0, 10);
}

export function PoliticaFormModal({
  visible,
  politicaEditar = null,
  guardando,
  onGuardar,
  onCerrar,
}) {
  const modoEdicion = Boolean(politicaEditar);

  const [nombre, setNombre] = useState('Mensualidad Estándar');
  const [montoOrdinarioUsd, setMontoOrdinarioUsd] = useState('');
  const [aplicaProntoPago, setAplicaProntoPago] = useState(true);
  const [montoProntoPagoUsd, setMontoProntoPagoUsd] = useState('');
  const [diaLimiteProntoPago, setDiaLimiteProntoPago] = useState('5');
  const [diaVencimientoOrdinario, setDiaVencimientoOrdinario] = useState('28');
  const [vigenteDesde, setVigenteDesde] = useState(obtenerHoyIso());
  const [vigenteHasta, setVigenteHasta] = useState('');
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (!visible) {
      return;
    }
    setErrorGeneral('');
    if (politicaEditar) {
      setNombre(politicaEditar.nombre || 'Mensualidad Estándar');
      setMontoOrdinarioUsd(String(politicaEditar.monto_ordinario_usd ?? ''));
      setAplicaProntoPago(Boolean(politicaEditar.aplica_pronto_pago));
      setMontoProntoPagoUsd(
        politicaEditar.monto_pronto_pago_usd != null
          ? String(politicaEditar.monto_pronto_pago_usd)
          : ''
      );
      setDiaLimiteProntoPago(
        politicaEditar.dia_limite_pronto_pago != null
          ? String(politicaEditar.dia_limite_pronto_pago)
          : '5'
      );
      setDiaVencimientoOrdinario(String(politicaEditar.dia_vencimiento_ordinario ?? '28'));
      setVigenteDesde(String(politicaEditar.vigente_desde || obtenerHoyIso()).slice(0, 10));
      setVigenteHasta(politicaEditar.vigente_hasta ? String(politicaEditar.vigente_hasta).slice(0, 10) : '');
    } else {
      setNombre('Mensualidad Estándar');
      setMontoOrdinarioUsd('');
      setAplicaProntoPago(true);
      setMontoProntoPagoUsd('');
      setDiaLimiteProntoPago('5');
      setDiaVencimientoOrdinario('28');
      setVigenteDesde(obtenerHoyIso());
      setVigenteHasta('');
    }
  }, [visible, politicaEditar]);

  const validacion = useMemo(
    () =>
      validarPolitica({
        nombre,
        montoOrdinarioUsd,
        aplicaProntoPago,
        montoProntoPagoUsd,
        diaLimiteProntoPago,
        diaVencimientoOrdinario,
        vigenteDesde,
        vigenteHasta,
      }),
    [
      nombre,
      montoOrdinarioUsd,
      aplicaProntoPago,
      montoProntoPagoUsd,
      diaLimiteProntoPago,
      diaVencimientoOrdinario,
      vigenteDesde,
      vigenteHasta,
    ]
  );

  const manejarGuardar = async () => {
    if (!validacion.valido) {
      return;
    }
    setErrorGeneral('');
    try {
      await onGuardar({
        nombre: nombre.trim(),
        monto_ordinario_usd: montoOrdinarioUsd,
        aplica_pronto_pago: aplicaProntoPago,
        monto_pronto_pago_usd: aplicaProntoPago ? montoProntoPagoUsd : null,
        dia_limite_pronto_pago: aplicaProntoPago ? Number(diaLimiteProntoPago) : null,
        dia_vencimiento_ordinario: Number(diaVencimientoOrdinario),
        vigente_desde: vigenteDesde,
        vigente_hasta: vigenteHasta || null,
        cerrar_anterior: !modoEdicion,
      });
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudo guardar la política de cobranza.');
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo={modoEdicion ? 'Editar política de cobranza' : 'Nueva política de cobranza'}
      subtitulo="Define la mensualidad base en USD y las condiciones de pronto-pago."
      textoGuardar={modoEdicion ? 'Guardar cambios' : 'Crear política'}
      guardando={guardando}
      puedeGuardar={validacion.valido}
      errorGeneral={errorGeneral}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Input
        etiqueta="Nombre de la política"
        valor={nombre}
        onChangeText={setNombre}
        placeholder="Ej. Mensualidad Temporada 2026"
        regla="Identificador claro de la tarifa (máx. 100 caracteres)."
        error={validacion.errores.nombre}
        maxLength={100}
        mostrarContador
      />

      <Input
        etiqueta="Monto ordinario mensual (USD)"
        valor={montoOrdinarioUsd}
        onChangeText={(texto) => setMontoOrdinarioUsd(sanitizarDecimal(texto, 2))}
        placeholder="Ej. 30.00"
        regla="Tarifa regular en dólares americanos."
        error={montoOrdinarioUsd ? validacion.errores.montoOrdinarioUsd : ''}
        keyboardType="decimal-pad"
        maxLength={10}
        mostrarContador
      />

      <Input
        etiqueta="Día de vencimiento ordinario del mes"
        valor={diaVencimientoOrdinario}
        onChangeText={(texto) => setDiaVencimientoOrdinario(sanitizarEntero(texto, 2))}
        placeholder="28"
        regla="Número del día del mes (entre 1 y 31)."
        error={validacion.errores.diaVencimientoOrdinario}
        keyboardType="numeric"
        maxLength={2}
        mostrarContador
      />

      <ToggleCheck
        etiqueta="Activar beneficio de pronto-pago"
        descripcion="Otorga descuento automático si el representante cubre la meta antes del día límite."
        valor={aplicaProntoPago}
        onCambiar={setAplicaProntoPago}
      />

      {aplicaProntoPago ? (
        <>
          <Input
            etiqueta="Monto con pronto-pago (USD)"
            valor={montoProntoPagoUsd}
            onChangeText={(texto) => setMontoProntoPagoUsd(sanitizarDecimal(texto, 2))}
            placeholder="Ej. 25.00"
            regla="Debe ser estrictamente menor al monto ordinario."
            error={montoProntoPagoUsd ? validacion.errores.montoProntoPagoUsd : ''}
            keyboardType="decimal-pad"
            maxLength={10}
            mostrarContador
          />

          <Input
            etiqueta="Día límite de pronto-pago"
            valor={diaLimiteProntoPago}
            onChangeText={(texto) => setDiaLimiteProntoPago(sanitizarEntero(texto, 2))}
            placeholder="5"
            regla="Día del mes (1 a 28), menor al vencimiento ordinario."
            error={validacion.errores.diaLimiteProntoPago}
            keyboardType="numeric"
            maxLength={2}
            mostrarContador
          />
        </>
      ) : null}

      <DatePicker
        etiqueta="Vigente desde"
        valor={vigenteDesde}
        onSeleccionar={setVigenteDesde}
        regla="Fecha a partir de la cual aplica esta tarifa."
        error={validacion.errores.vigenteDesde}
        tituloModal="Inicio de vigencia"
      />

      <DatePicker
        etiqueta="Vigente hasta (opcional)"
        valor={vigenteHasta}
        onSeleccionar={setVigenteHasta}
        opcional
        fechaMinima={vigenteDesde || undefined}
        regla="Déjalo vacío para vigencia indefinida."
        error={validacion.errores.vigenteHasta}
        tituloModal="Fin de vigencia"
      />
    </FormModal>
  );
}

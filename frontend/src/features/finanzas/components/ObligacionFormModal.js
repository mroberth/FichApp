import React, { useEffect, useMemo, useState } from 'react';
import { DatePicker } from '../../../shared/components/DatePicker';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import {
  OPCIONES_CONCEPTO,
  sanitizarDecimal,
  validarObligacionIndividual,
} from '../validators/finanzasValidator';

function obtenerPrimerDiaMesIso() {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  return `${anio}-${mes}-01`;
}

function obtenerHoyIso() {
  return new Date().toISOString().slice(0, 10);
}

export function ObligacionFormModal({
  visible,
  jugadores = [],
  guardando,
  onGuardar,
  onCerrar,
}) {
  const [idJugador, setIdJugador] = useState('');
  const [concepto, setConcepto] = useState('mensualidad');
  const [descripcion, setDescripcion] = useState('');
  const [periodoInicio, setPeriodoInicio] = useState(obtenerPrimerDiaMesIso());
  const [fechaVencimiento, setFechaVencimiento] = useState(obtenerHoyIso());
  const [montoOrdinarioUsd, setMontoOrdinarioUsd] = useState('');
  const [tocadoJugador, setTocadoJugador] = useState(false);
  const [tocadoMonto, setTocadoMonto] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (visible) {
      setIdJugador('');
      setConcepto('mensualidad');
      setDescripcion('');
      setPeriodoInicio(obtenerPrimerDiaMesIso());
      setFechaVencimiento(obtenerHoyIso());
      setMontoOrdinarioUsd('');
      setTocadoJugador(false);
      setTocadoMonto(false);
      setErrorGeneral('');
    }
  }, [visible]);

  const opcionesJugadores = useMemo(
    () =>
      jugadores
        .filter((j) => j.estado === 'activo')
        .map((j) => ({
          valor: j.id,
          etiqueta: `${j.nombre} ${j.apellido}`,
          descripcion: j.cedula ? `${j.tipo_cedula}-${j.cedula}` : 'Sin cédula',
        })),
    [jugadores]
  );

  const validacion = useMemo(
    () =>
      validarObligacionIndividual({
        idJugador,
        concepto,
        periodoInicio,
        fechaVencimiento,
        montoOrdinarioUsd,
      }),
    [idJugador, concepto, periodoInicio, fechaVencimiento, montoOrdinarioUsd]
  );

  const manejarGuardar = async () => {
    if (!validacion.valido) {
      return;
    }
    setErrorGeneral('');
    try {
      const payload = {
        id_jugador: idJugador,
        concepto,
        descripcion: descripcion.trim() || undefined,
      };

      if (concepto === 'mensualidad') {
        payload.periodo_inicio = periodoInicio;
        if (montoOrdinarioUsd) {
          payload.monto_ordinario_usd = montoOrdinarioUsd;
          payload.fecha_vencimiento = fechaVencimiento;
        }
      } else {
        payload.monto_ordinario_usd = montoOrdinarioUsd;
        payload.fecha_vencimiento = fechaVencimiento;
      }

      await onGuardar(payload);
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudo emitir la obligación.');
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo="Emitir obligación individual"
      subtitulo={
        concepto === 'mensualidad'
          ? 'Si dejas el monto vacío se aplica la política vigente y becas del atleta.'
          : 'Registra una cuenta por cobrar de inscripción, uniforme o torneo.'
      }
      textoGuardar="Emitir obligación"
      guardando={guardando}
      puedeGuardar={validacion.valido}
      errorGeneral={errorGeneral}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Select
        etiqueta="Atleta"
        valor={idJugador}
        opciones={opcionesJugadores}
        onSeleccionar={(val) => {
          setIdJugador(val);
          setTocadoJugador(true);
        }}
        placeholder="Buscar atleta activo..."
        tituloModal="Seleccionar atleta"
        buscable
        placeholderBusqueda="Nombre, apellido o cédula..."
        error={tocadoJugador ? validacion.errores.idJugador : ''}
      />

      <Select
        etiqueta="Concepto"
        valor={concepto}
        opciones={OPCIONES_CONCEPTO}
        onSeleccionar={setConcepto}
        tituloModal="Concepto de cobro"
      />

      {concepto === 'mensualidad' ? (
        <DatePicker
          etiqueta="Mes de mensualidad (fecha de inicio)"
          valor={periodoInicio}
          onSeleccionar={setPeriodoInicio}
          regla="Se normaliza automáticamente al día 1 del mes seleccionado."
          error={validacion.errores.periodoInicio}
          tituloModal="Seleccionar mes"
        />
      ) : null}

      <Input
        etiqueta={
          concepto === 'mensualidad'
            ? 'Monto USD (opcional, usa política si queda vacío)'
            : 'Monto en USD'
        }
        valor={montoOrdinarioUsd}
        onChangeText={(texto) => {
          setMontoOrdinarioUsd(sanitizarDecimal(texto, 2));
          setTocadoMonto(true);
        }}
        placeholder={concepto === 'mensualidad' ? 'Automático por política/beca' : 'Ej. 25.00'}
        regla="Monto exigible en dólares americanos."
        error={tocadoMonto ? validacion.errores.montoOrdinarioUsd : ''}
        keyboardType="decimal-pad"
        maxLength={10}
        mostrarContador
      />

      {concepto !== 'mensualidad' || Boolean(montoOrdinarioUsd) ? (
        <DatePicker
          etiqueta="Fecha de vencimiento"
          valor={fechaVencimiento}
          onSeleccionar={setFechaVencimiento}
          error={validacion.errores.fechaVencimiento}
          tituloModal="Fecha de vencimiento"
        />
      ) : null}

      <Input
        etiqueta="Descripción (opcional)"
        valor={descripcion}
        onChangeText={setDescripcion}
        placeholder="Ej. Uniforme visitante talla 12"
        regla="Máximo 150 caracteres."
        maxLength={150}
        mostrarContador
      />
    </FormModal>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { DatePicker } from '../../../shared/components/DatePicker';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { ToggleCheck } from '../../../shared/components/ToggleCheck';
import {
  OPCIONES_TIPO_EXCEPCION,
  sanitizarDecimal,
  validarExcepcion,
} from '../validators/finanzasValidator';

function obtenerHoyIso() {
  return new Date().toISOString().slice(0, 10);
}

export function ExcepcionFormModal({
  visible,
  jugadores = [],
  guardando,
  onGuardar,
  onCerrar,
}) {
  const [idJugador, setIdJugador] = useState('');
  const [tipoExcepcion, setTipoExcepcion] = useState('tarifa_reducida');
  const [montoMensualUsd, setMontoMensualUsd] = useState('');
  const [permiteProntoPago, setPermiteProntoPago] = useState(false);
  const [montoProntoPagoUsd, setMontoProntoPagoUsd] = useState('');
  const [vigenteDesde, setVigenteDesde] = useState(obtenerHoyIso());
  const [vigenteHasta, setVigenteHasta] = useState('');
  const [motivo, setMotivo] = useState('');
  const [tocadoJugador, setTocadoJugador] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (visible) {
      setIdJugador('');
      setTipoExcepcion('tarifa_reducida');
      setMontoMensualUsd('');
      setPermiteProntoPago(false);
      setMontoProntoPagoUsd('');
      setVigenteDesde(obtenerHoyIso());
      setVigenteHasta('');
      setMotivo('');
      setTocadoJugador(false);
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
      validarExcepcion({
        idJugador,
        tipoExcepcion,
        montoMensualUsd,
        permiteProntoPago,
        montoProntoPagoUsd,
        vigenteDesde,
        vigenteHasta,
        motivo,
      }),
    [
      idJugador,
      tipoExcepcion,
      montoMensualUsd,
      permiteProntoPago,
      montoProntoPagoUsd,
      vigenteDesde,
      vigenteHasta,
      motivo,
    ]
  );

  const manejarGuardar = async () => {
    if (!validacion.valido) {
      return;
    }
    setErrorGeneral('');
    try {
      await onGuardar({
        id_jugador: idJugador,
        tipo_excepcion: tipoExcepcion,
        monto_mensual_usd: tipoExcepcion === 'exoneracion' ? '0.00' : montoMensualUsd,
        permite_pronto_pago: tipoExcepcion === 'tarifa_reducida' ? permiteProntoPago : false,
        monto_pronto_pago_usd:
          tipoExcepcion === 'tarifa_reducida' && permiteProntoPago ? montoProntoPagoUsd : null,
        vigente_desde: vigenteDesde,
        vigente_hasta: vigenteHasta || null,
        motivo: motivo.trim(),
      });
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudo registrar la beca o exoneración.');
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo="Nueva beca o exoneración"
      subtitulo="Aplica una tarifa especial para las futuras mensualidades del atleta."
      textoGuardar="Guardar beneficio"
      guardando={guardando}
      puedeGuardar={validacion.valido}
      errorGeneral={errorGeneral}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Select
        etiqueta="Atleta beneficiado"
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
        etiqueta="Tipo de beneficio"
        valor={tipoExcepcion}
        opciones={OPCIONES_TIPO_EXCEPCION}
        onSeleccionar={setTipoExcepcion}
        tituloModal="Tipo de excepción arancelaria"
      />

      {tipoExcepcion === 'tarifa_reducida' ? (
        <>
          <Input
            etiqueta="Tarifa mensual reducida (USD)"
            valor={montoMensualUsd}
            onChangeText={(texto) => setMontoMensualUsd(sanitizarDecimal(texto, 2))}
            placeholder="Ej. 15.00"
            regla="Monto mensual preferencial en USD."
            error={montoMensualUsd ? validacion.errores.montoMensualUsd : ''}
            keyboardType="decimal-pad"
            maxLength={10}
            mostrarContador
          />

          <ToggleCheck
            etiqueta="Permitir pronto-pago adicional"
            valor={permiteProntoPago}
            onCambiar={setPermiteProntoPago}
          />

          {permiteProntoPago ? (
            <Input
              etiqueta="Monto pronto-pago de la beca (USD)"
              valor={montoProntoPagoUsd}
              onChangeText={(texto) => setMontoProntoPagoUsd(sanitizarDecimal(texto, 2))}
              placeholder="Ej. 12.00"
              regla="Debe ser menor a la tarifa mensual reducida."
              error={montoProntoPagoUsd ? validacion.errores.montoProntoPagoUsd : ''}
              keyboardType="decimal-pad"
              maxLength={10}
              mostrarContador
            />
          ) : null}
        </>
      ) : null}

      <DatePicker
        etiqueta="Vigente desde"
        valor={vigenteDesde}
        onSeleccionar={setVigenteDesde}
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

      <Input
        etiqueta="Motivo de aprobación"
        valor={motivo}
        onChangeText={setMotivo}
        placeholder="Ej. Beca por mérito deportivo Sub-15"
        regla="Mínimo 5 caracteres. Queda registrado en auditoría."
        error={motivo ? validacion.errores.motivo : ''}
        maxLength={250}
        mostrarContador
      />
    </FormModal>
  );
}

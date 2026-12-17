import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowLeftRight, Calculator } from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import {
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { useEstadoCuentaRepresentante } from '../hooks/useFinanzas';
import {
  ETIQUETAS_CONCEPTO,
  OPCIONES_METODO_PAGO,
  formatearFechaCorta,
  formatearTasa,
  formatearUsd,
  formatearVes,
  generarClaveIdempotencia,
  sanitizarDecimal,
  validarPago,
} from '../validators/finanzasValidator';

const OPCIONES_MONEDA = [
  { valor: 'USD', etiqueta: 'USD ($)' },
  { valor: 'VES', etiqueta: 'VES (Bs.)' },
];

export function RegistrarPagoModal({
  visible,
  representantes = [],
  tasaVigente = null,
  guardando,
  onGuardar,
  onCerrar,
}) {
  const { colors } = useTheme();

  const [idRepresentante, setIdRepresentante] = useState('');
  const [metodoPago, setMetodoPago] = useState('pago_movil');
  const [monedaRecibida, setMonedaRecibida] = useState('VES');
  const [montoUsdConversor, setMontoUsdConversor] = useState('');
  const [montoRecibido, setMontoRecibido] = useState('');
  const [referencia, setReferencia] = useState('');
  const [montosPorObligacion, setMontosPorObligacion] = useState({});
  const [claveIdempotencia, setClaveIdempotencia] = useState('');
  const [camposTocados, setCamposTocados] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (visible) {
      setIdRepresentante('');
      setMetodoPago('pago_movil');
      setMonedaRecibida('VES');
      setMontoUsdConversor('');
      setMontoRecibido('');
      setReferencia('');
      setMontosPorObligacion({});
      setClaveIdempotencia(generarClaveIdempotencia('pago'));
      setCamposTocados({});
      setErrorGeneral('');
    }
  }, [visible]);

  const marcarTocado = (campo) => {
    setCamposTocados((prev) => (prev[campo] ? prev : { ...prev, [campo]: true }));
  };

  const estadoCuentaQuery = useEstadoCuentaRepresentante(visible ? idRepresentante : null);

  const obligacionesAbiertas = useMemo(() => {
    const lista = estadoCuentaQuery.data?.obligaciones || [];
    return lista.filter((ob) => ['pendiente', 'parcial', 'vencida'].includes(ob.estado));
  }, [estadoCuentaQuery.data]);

  const totalDeudaSugeridaUsd = useMemo(() => {
    const raw =
      estadoCuentaQuery.data?.resumen?.total_deuda_pronto_pago_usd ??
      estadoCuentaQuery.data?.resumen?.total_deuda_usd ??
      0;
    return Number(raw) || 0;
  }, [estadoCuentaQuery.data]);

  const opcionesRepresentantes = useMemo(
    () =>
      representantes
        .filter((r) => r.estado === 'activo')
        .map((r) => ({
          valor: r.id,
          etiqueta: `${r.nombre} ${r.apellido}`,
          descripcion: `${r.tipo_cedula}-${r.cedula} · ${r.telefono}`,
        })),
    [representantes]
  );

  const valorTasa = Number(tasaVigente?.valor_tasa ?? 0);

  const manejarCambioMetodo = (nuevoMetodo) => {
    setMetodoPago(nuevoMetodo);
    const meta = OPCIONES_METODO_PAGO.find((m) => m.valor === nuevoMetodo);
    if (meta?.monedaFija) {
      setMonedaRecibida(meta.monedaFija);
      if (meta.monedaFija === 'USD') {
        setMontoUsdConversor('');
      }
    }
  };

  const manejarCambioConversorUsd = (texto) => {
    const limpio = sanitizarDecimal(texto, 2);
    setMontoUsdConversor(limpio);
    const usdNum = Number(limpio || 0);
    if (valorTasa > 0 && Number.isFinite(usdNum) && usdNum > 0) {
      const vesCalculado = (Math.round(usdNum * valorTasa * 100) / 100).toFixed(2);
      setMontoRecibido(vesCalculado);
      marcarTocado('montoRecibido');
    } else if (limpio === '') {
      setMontoRecibido('');
    }
  };

  const manejarCambioMontoRecibido = (texto) => {
    const limpio = sanitizarDecimal(texto, 2);
    setMontoRecibido(limpio);
    marcarTocado('montoRecibido');
    if (monedaRecibida === 'VES') {
      setMontoUsdConversor('');
    }
  };

  const montoNum = Number(montoRecibido || 0);

  const equivalenteUsd = useMemo(() => {
    if (!Number.isFinite(montoNum) || montoNum <= 0) {
      return 0;
    }
    if (monedaRecibida === 'VES') {
      if (!Number.isFinite(valorTasa) || valorTasa <= 0) {
        return 0;
      }
      return Math.round((montoNum / valorTasa) * 100) / 100;
    }
    return Math.round(montoNum * 100) / 100;
  }, [montoNum, monedaRecibida, valorTasa]);

  const imputacionesListas = useMemo(() => {
    return Object.entries(montosPorObligacion)
      .map(([idObligacion, valor]) => ({
        id_obligacion: idObligacion,
        monto_imputado_usd: valor,
        montoNum: Number(valor || 0),
      }))
      .filter((item) => Number.isFinite(item.montoNum) && item.montoNum > 0);
  }, [montosPorObligacion]);

  const totalImputadoUsd = useMemo(
    () => Math.round(imputacionesListas.reduce((acc, item) => acc + item.montoNum, 0) * 100) / 100,
    [imputacionesListas]
  );

  const excedenteUsd = Math.max(0, Math.round((equivalenteUsd - totalImputadoUsd) * 100) / 100);

  const validacion = useMemo(
    () =>
      validarPago(
        {
          idRepresentante,
          metodoPago,
          monedaRecibida,
          montoRecibido,
          referencia,
        },
        equivalenteUsd,
        totalImputadoUsd
      ),
    [
      idRepresentante,
      metodoPago,
      monedaRecibida,
      montoRecibido,
      referencia,
      equivalenteUsd,
      totalImputadoUsd,
    ]
  );

  const asignarMontoObligacion = (idObligacion, monto) => {
    setMontosPorObligacion((prev) => ({
      ...prev,
      [idObligacion]: sanitizarDecimal(monto, 2),
    }));
  };

  const distribuirAutomatico = (montoBaseUsd = equivalenteUsd) => {
    if (montoBaseUsd <= 0 || obligacionesAbiertas.length === 0) {
      return;
    }
    let restante = montoBaseUsd;
    const nuevoMapa = {};

    for (const ob of obligacionesAbiertas) {
      if (restante <= 0) {
        break;
      }
      const saldoPendiente = Number(ob.saldo_pendiente_usd || 0);
      let exigible = saldoPendiente;
      if (ob.estado_pronto_pago === 'disponible' && ob.monto_pronto_pago_usd != null) {
        const cubierto = Number(ob.total_pagado_usd || 0) + Number(ob.total_saldo_favor_usd || 0);
        const faltaPronto = Math.max(0, Number(ob.monto_pronto_pago_usd) - cubierto);
        if (faltaPronto > 0 && faltaPronto < exigible) {
          exigible = faltaPronto;
        }
      }
      const asignar = Math.min(restante, exigible);
      if (asignar > 0) {
        nuevoMapa[ob.id] = asignar.toFixed(2);
        restante = Math.round((restante - asignar) * 100) / 100;
      }
    }

    setMontosPorObligacion(nuevoMapa);
  };

  const calcularMontoDesdeDeudas = () => {
    const objetivoUsd = totalImputadoUsd > 0 ? totalImputadoUsd : totalDeudaSugeridaUsd;
    if (objetivoUsd <= 0) {
      return;
    }

    if (monedaRecibida === 'VES' && valorTasa > 0) {
      const vesExacto = (Math.round(objetivoUsd * valorTasa * 100) / 100).toFixed(2);
      setMontoUsdConversor(objetivoUsd.toFixed(2));
      setMontoRecibido(vesExacto);
    } else if (monedaRecibida === 'USD') {
      setMontoRecibido(objetivoUsd.toFixed(2));
    }

    marcarTocado('montoRecibido');
    if (totalImputadoUsd === 0) {
      distribuirAutomatico(objetivoUsd);
    }
  };

  const manejarGuardar = async () => {
    setCamposTocados({
      idRepresentante: true,
      montoRecibido: true,
      referencia: true,
    });
    if (!validacion.valido) {
      return;
    }
    setErrorGeneral('');
    try {
      await onGuardar({
        id_representante: idRepresentante,
        monto_recibido: montoRecibido,
        moneda_recibida: monedaRecibida,
        metodo_pago: metodoPago,
        referencia: referencia.trim() || null,
        id_tasa_cambio: monedaRecibida === 'VES' ? tasaVigente?.id : null,
        clave_idempotencia: claveIdempotencia,
        imputaciones: imputacionesListas.map(({ id_obligacion, monto_imputado_usd }) => ({
          id_obligacion,
          monto_imputado_usd,
        })),
      });
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudo registrar el pago.');
    }
  };

  const monedaBloqueada = Boolean(
    OPCIONES_METODO_PAGO.find((m) => m.valor === metodoPago)?.monedaFija
  );

  const requiereReferencia = ['pago_movil', 'transferencia_bancaria', 'zelle'].includes(
    metodoPago
  );

  const montoSugeridoObjetivoUsd = totalImputadoUsd > 0 ? totalImputadoUsd : totalDeudaSugeridaUsd;

  return (
    <FormModal
      visible={visible}
      titulo="Registrar pago de caja"
      subtitulo="Asienta ingresos USD o VES (tasa BCV congelada) y distribuye en el grupo familiar."
      textoGuardar="Registrar pago"
      guardando={guardando}
      puedeGuardar={validacion.valido}
      errorGeneral={errorGeneral || validacion.errores.imputaciones}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Select
        etiqueta="Representante pagador"
        valor={idRepresentante}
        opciones={opcionesRepresentantes}
        onSeleccionar={(nuevoId) => {
          setIdRepresentante(nuevoId);
          setMontosPorObligacion({});
          marcarTocado('idRepresentante');
        }}
        placeholder="Buscar representante..."
        tituloModal="Seleccionar representante"
        buscable
        placeholderBusqueda="Nombre, cédula o teléfono..."
        error={camposTocados.idRepresentante ? validacion.errores.idRepresentante : ''}
      />

      <Select
        etiqueta="Método de pago (caja real)"
        valor={metodoPago}
        opciones={OPCIONES_METODO_PAGO}
        onSeleccionar={manejarCambioMetodo}
        tituloModal="Seleccionar método de pago"
      />

      <Select
        etiqueta="Moneda recibida"
        valor={monedaRecibida}
        opciones={OPCIONES_MONEDA}
        onSeleccionar={(nuevaMoneda) => {
          setMonedaRecibida(nuevaMoneda);
          if (nuevaMoneda === 'USD') {
            setMontoUsdConversor('');
          }
        }}
        deshabilitado={monedaBloqueada}
        tituloModal="Moneda"
      />

      {/* Conversor rápido USD -> VES al cobrar en Bolívares */}
      {monedaRecibida === 'VES' && valorTasa > 0 ? (
        <View
          style={[
            styles.cajaConversor,
            { backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.cabeceraConversor}>
            <View style={styles.tituloConversorFila}>
              <ArrowLeftRight size={15} strokeWidth={1.75} color={colors.brandInteractive} />
              <Text style={[TYPOGRAPHY.label, { color: colors.textPrimary }]}>
                Conversor rápido USD a Bs.
              </Text>
            </View>
            <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}>
              {formatearTasa(tasaVigente.valor_tasa)}
            </Text>
          </View>

          <Input
            etiqueta="¿Cuántos USD cubre este pago?"
            valor={montoUsdConversor}
            onChangeText={manejarCambioConversorUsd}
            placeholder="Ej. 25.00 (calcula automáticamente en Bs.)"
            keyboardType="decimal-pad"
            maxLength={10}
            mostrarContador={false}
          />

          {montoSugeridoObjetivoUsd > 0 ? (
            <Button
              titulo={
                totalImputadoUsd > 0
                  ? `Calcular ${formatearUsd(totalImputadoUsd)} → ${formatearVes(totalImputadoUsd * valorTasa)}`
                  : `Auto-calcular deuda (${formatearUsd(totalDeudaSugeridaUsd)} → ${formatearVes(totalDeudaSugeridaUsd * valorTasa)})`
              }
              variante="secundario"
              onPress={calcularMontoDesdeDeudas}
              iconoIzquierdo={
                <Calculator size={15} strokeWidth={1.75} color={colors.brandInteractive} />
              }
            />
          ) : null}
        </View>
      ) : null}

      {monedaRecibida === 'USD' && montoSugeridoObjetivoUsd > 0 ? (
        <Button
          titulo={
            totalImputadoUsd > 0
              ? `Usar total imputado (${formatearUsd(totalImputadoUsd)})`
              : `Auto-completar deuda familiar (${formatearUsd(totalDeudaSugeridaUsd)})`
          }
          variante="secundario"
          onPress={calcularMontoDesdeDeudas}
          iconoIzquierdo={
            <Calculator size={15} strokeWidth={1.75} color={colors.brandInteractive} />
          }
        />
      ) : null}

      <Input
        etiqueta={`Monto recibido (${monedaRecibida})`}
        valor={montoRecibido}
        onChangeText={manejarCambioMontoRecibido}
        placeholder={monedaRecibida === 'VES' ? 'Ej. 1500.00' : 'Ej. 30.00'}
        regla={
          monedaRecibida === 'VES'
            ? tasaVigente
              ? `Tasa BCV vigente: ${formatearTasa(tasaVigente.valor_tasa)} → ${formatearUsd(equivalenteUsd)}`
              : 'Debes registrar una tasa BCV antes de cobrar en VES.'
            : 'Monto en dólares americanos.'
        }
        error={camposTocados.montoRecibido ? validacion.errores.montoRecibido : ''}
        keyboardType="decimal-pad"
        maxLength={14}
        mostrarContador
      />

      <Input
        etiqueta={
          requiereReferencia
            ? 'Número de referencia'
            : 'Referencia o recibo (opcional)'
        }
        valor={referencia}
        onChangeText={(texto) => {
          setReferencia(texto);
          marcarTocado('referencia');
        }}
        placeholder="Ej. 00458912"
        regla={
          requiereReferencia
            ? 'Obligatorio para pagos electrónicos. Máx. 100 caracteres.'
            : 'Opcional para pagos en efectivo. Máx. 100 caracteres.'
        }
        error={camposTocados.referencia ? validacion.errores.referencia : ''}
        maxLength={100}
        mostrarContador
      />

      {/* Resumen de conversión e imputación */}
      {equivalenteUsd > 0 ? (
        <View
          style={[
            styles.cajaConversion,
            { backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.filaResumen}>
            <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
              Equivalente USD
            </Text>
            <Text style={[TYPOGRAPHY.cardTitle, TABULAR_NUMS, { color: colors.textPrimary }]}>
              {formatearUsd(equivalenteUsd)}
            </Text>
          </View>
          <View style={styles.filaResumen}>
            <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
              Total imputado a deudas
            </Text>
            <Text style={[TYPOGRAPHY.bodyMedium, TABULAR_NUMS, { color: colors.brandInteractive }]}>
              {formatearUsd(totalImputadoUsd)}
            </Text>
          </View>
          {excedenteUsd > 0 ? (
            <View style={styles.filaResumen}>
              <Text style={[TYPOGRAPHY.caption, { color: colors.success }]}>
                Excedente a saldo a favor
              </Text>
              <Text style={[TYPOGRAPHY.label, TABULAR_NUMS, { color: colors.success }]}>
                +{formatearUsd(excedenteUsd)}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Obligaciones abiertas del grupo familiar */}
      {idRepresentante ? (
        <View style={styles.bloqueDeudas}>
          <View style={styles.cabeceraDeudas}>
            <Text style={[TYPOGRAPHY.label, { color: colors.textPrimary }]}>
              Obligaciones abiertas del grupo familiar
            </Text>
            {equivalenteUsd > 0 && obligacionesAbiertas.length > 0 ? (
              <Pressable onPress={() => distribuirAutomatico()} accessibilityRole="button">
                <Text style={[TYPOGRAPHY.caption, { color: colors.brandInteractive }]}>
                  Autodistribuir
                </Text>
              </Pressable>
            ) : null}
          </View>

          {estadoCuentaQuery.isLoading ? (
            <StateView estado="loading" compacto titulo="Consultando deudas de la familia..." />
          ) : obligacionesAbiertas.length === 0 ? (
            <View
              style={[
                styles.notaSinDeuda,
                { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
              ]}
            >
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                Esta familia no tiene obligaciones abiertas. Si registras el pago, el monto quedará acreditado como saldo a favor.
              </Text>
            </View>
          ) : (
            obligacionesAbiertas.map((ob) => {
              const esPronto = ob.estado_pronto_pago === 'disponible' && ob.monto_pronto_pago_usd;
              const cubierto = Number(ob.total_pagado_usd || 0) + Number(ob.total_saldo_favor_usd || 0);
              const metaPronto = esPronto
                ? Math.max(0, Number(ob.monto_pronto_pago_usd) - cubierto)
                : null;
              const montoSugerido =
                metaPronto !== null && metaPronto > 0
                  ? metaPronto.toFixed(2)
                  : Number(ob.saldo_pendiente_usd || 0).toFixed(2);

              return (
                <View
                  key={ob.id}
                  style={[
                    styles.tarjetaDeuda,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
                  ]}
                >
                  <View style={styles.filaDeudaTop}>
                    <View style={styles.deudaInfo}>
                      <Text style={[TYPOGRAPHY.label, { color: colors.textPrimary }]} numberOfLines={1}>
                        {ob.jugador_nombre} {ob.jugador_apellido}
                      </Text>
                      <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]} numberOfLines={1}>
                        {ob.descripcion || ETIQUETAS_CONCEPTO[ob.concepto]} · Vence {formatearFechaCorta(ob.fecha_vencimiento)}
                      </Text>
                    </View>
                    <Badge
                      etiqueta={
                        esPronto
                          ? `PP ${formatearUsd(metaPronto)}`
                          : formatearUsd(ob.saldo_pendiente_usd)
                      }
                      variante={esPronto ? 'marca' : 'advertencia'}
                      onPress={() => asignarMontoObligacion(ob.id, montoSugerido)}
                    />
                  </View>

                  <Input
                    etiqueta="Imputar (USD)"
                    valor={montosPorObligacion[ob.id] || ''}
                    onChangeText={(texto) => asignarMontoObligacion(ob.id, texto)}
                    placeholder={`Máx. ${Number(ob.saldo_pendiente_usd || 0).toFixed(2)} (toca badge para llenar)`}
                    keyboardType="decimal-pad"
                    maxLength={10}
                    mostrarContador={false}
                  />
                </View>
              );
            })
          )}
        </View>
      ) : null}
    </FormModal>
  );
}

const styles = StyleSheet.create({
  cajaConversor: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  cabeceraConversor: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  tituloConversorFila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
  },
  cajaConversion: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.xs + 2,
  },
  filaResumen: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bloqueDeudas: {
    gap: SPACING.sm,
  },
  cabeceraDeudas: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  notaSinDeuda: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
  tarjetaDeuda: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  filaDeudaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  deudaInfo: {
    flex: 1,
    gap: 2,
  },
});

import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '../../../shared/components/Badge';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { ToggleCheck } from '../../../shared/components/ToggleCheck';
import {
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { useEstadoCuentaRepresentante } from '../hooks/useFinanzas';
import { finanzasService } from '../services/finanzasService';
import {
  ETIQUETAS_CONCEPTO,
  formatearFechaCorta,
  formatearUsd,
  sanitizarDecimal,
} from '../validators/finanzasValidator';

export function SaldoFavorModal({
  visible,
  idRepresentante,
  aplicando,
  onAplicar,
  onCerrar,
}) {
  const { colors } = useTheme();

  const saldoQuery = useQuery({
    queryKey: ['finanzas', 'saldo-favor-detalle', idRepresentante],
    queryFn: () => finanzasService.obtenerSaldoFavorRepresentante(idRepresentante),
    enabled: Boolean(visible && idRepresentante),
    staleTime: 20 * 1000,
  });

  const estadoCuentaQuery = useEstadoCuentaRepresentante(visible ? idRepresentante : null);

  const [mostrarAplicar, setMostrarAplicar] = useState(false);
  const [idObligacion, setIdObligacion] = useState('');
  const [montoUsd, setMontoUsd] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (!visible) {
      setMostrarAplicar(false);
      setIdObligacion('');
      setMontoUsd('');
      setDescripcion('');
      setErrorGeneral('');
    }
  }, [visible, idRepresentante]);

  const saldoDisponible = Number(saldoQuery.data?.saldo_disponible_usd ?? 0);
  const obligacionesAbiertas = useMemo(() => {
    const lista = estadoCuentaQuery.data?.obligaciones || [];
    return lista.filter((ob) => ['pendiente', 'parcial', 'vencida'].includes(ob.estado));
  }, [estadoCuentaQuery.data]);

  const opcionesObligaciones = useMemo(
    () =>
      obligacionesAbiertas.map((ob) => ({
        valor: ob.id,
        etiqueta: `${ob.jugador_nombre} ${ob.jugador_apellido} · ${formatearUsd(ob.saldo_pendiente_usd)}`,
        descripcion: `${ob.descripcion || ETIQUETAS_CONCEPTO[ob.concepto]} · Vence ${formatearFechaCorta(ob.fecha_vencimiento)}`,
      })),
    [obligacionesAbiertas]
  );

  const obligacionSeleccionada = obligacionesAbiertas.find((o) => o.id === idObligacion) || null;
  const maxAplicable = obligacionSeleccionada
    ? Math.min(saldoDisponible, Number(obligacionSeleccionada.saldo_pendiente_usd || 0))
    : saldoDisponible;

  const puedeAplicar =
    Boolean(idObligacion) && Number(montoUsd) > 0 && Number(montoUsd) <= maxAplicable + 0.001;

  const manejarAccion = async () => {
    if (!mostrarAplicar) {
      onCerrar();
      return;
    }
    if (!puedeAplicar) {
      return;
    }
    setErrorGeneral('');
    try {
      await onAplicar({
        id_representante: idRepresentante,
        id_obligacion: idObligacion,
        monto_usd: montoUsd,
        descripcion: descripcion.trim() || undefined,
      });
      setMostrarAplicar(false);
      setIdObligacion('');
      setMontoUsd('');
      setDescripcion('');
      saldoQuery.refetch();
      estadoCuentaQuery.refetch();
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudo aplicar el saldo a favor.');
    }
  };

  const rep = saldoQuery.data?.representante;
  const movimientos = saldoQuery.data?.movimientos || [];

  return (
    <FormModal
      visible={visible}
      titulo="Libro mayor de saldo a favor"
      subtitulo={
        rep ? `${rep.nombre} ${rep.apellido} (${rep.tipo_cedula}-${rep.cedula})` : 'Consultando...'
      }
      textoGuardar={mostrarAplicar ? 'Aplicar saldo a deuda' : 'Cerrar'}
      textoCancelar={mostrarAplicar ? 'Cancelar' : 'Volver'}
      guardando={aplicando}
      puedeGuardar={mostrarAplicar ? puedeAplicar : true}
      errorGeneral={errorGeneral}
      onGuardar={manejarAccion}
      onCerrar={onCerrar}
    >
      {saldoQuery.isLoading ? (
        <StateView estado="loading" compacto titulo="Cargando libro mayor..." />
      ) : (
        <View style={styles.contenedor}>
          <View
            style={[
              styles.cajaSaldo,
              { backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle },
            ]}
          >
            <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
              Saldo disponible
            </Text>
            <Text style={[TYPOGRAPHY.h1, TABULAR_NUMS, { color: colors.success }]}>
              {formatearUsd(saldoDisponible)}
            </Text>
          </View>

          {saldoDisponible > 0 && obligacionesAbiertas.length > 0 ? (
            <View style={styles.subseccion}>
              <ToggleCheck
                etiqueta="Aplicar crédito a una obligación pendiente"
                descripcion="Amortiza una deuda familiar sin alterar ingresos de caja."
                valor={mostrarAplicar}
                onCambiar={setMostrarAplicar}
              />

              {mostrarAplicar ? (
                <View style={styles.form}>
                  <Select
                    etiqueta="Obligación destino"
                    valor={idObligacion}
                    opciones={opcionesObligaciones}
                    onSeleccionar={(val) => {
                      setIdObligacion(val);
                      const ob = obligacionesAbiertas.find((x) => x.id === val);
                      if (ob) {
                        const sug = Math.min(saldoDisponible, Number(ob.saldo_pendiente_usd || 0));
                        setMontoUsd(sug.toFixed(2));
                      }
                    }}
                    placeholder="Seleccionar obligación abierta..."
                    tituloModal="Obligaciones abiertas de la familia"
                  />

                  <Input
                    etiqueta="Monto a aplicar (USD)"
                    valor={montoUsd}
                    onChangeText={(texto) => setMontoUsd(sanitizarDecimal(texto, 2))}
                    placeholder={`Máx. ${maxAplicable.toFixed(2)}`}
                    regla={`Máximo aplicable: ${formatearUsd(maxAplicable)}`}
                    error={
                      montoUsd && Number(montoUsd) > maxAplicable + 0.001
                        ? 'Supera el saldo disponible o la deuda.'
                        : ''
                    }
                    keyboardType="decimal-pad"
                    maxLength={10}
                    mostrarContador
                  />

                  <Input
                    etiqueta="Nota (opcional)"
                    valor={descripcion}
                    onChangeText={setDescripcion}
                    placeholder="Ej. Aplicación a mensualidad actual"
                    maxLength={150}
                    mostrarContador
                  />
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={styles.subseccion}>
            <Text style={[TYPOGRAPHY.label, { color: colors.textPrimary }]}>
              Historial de movimientos ({movimientos.length})
            </Text>
            {movimientos.map((mov) => {
              const esCredito = ['ingreso_excedente', 'reversion_consumo'].includes(
                mov.tipo_movimiento
              );
              return (
                <View
                  key={mov.id}
                  style={[
                    styles.itemMov,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
                  ]}
                >
                  <View style={styles.itemTextos}>
                    <Text
                      style={[
                        TYPOGRAPHY.bodyMedium,
                        TABULAR_NUMS,
                        { color: esCredito ? colors.success : colors.danger },
                      ]}
                    >
                      {esCredito ? '+' : '-'}
                      {formatearUsd(mov.monto_usd)} · {mov.tipo_movimiento.replace(/_/g, ' ')}
                    </Text>
                    <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                      {mov.descripcion}
                    </Text>
                    <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                      {formatearFechaCorta(mov.creado_en)}
                    </Text>
                  </View>
                  <Badge
                    etiqueta={esCredito ? 'Abono' : 'Consumo'}
                    variante={esCredito ? 'exito' : 'advertencia'}
                  />
                </View>
              );
            })}
          </View>
        </View>
      )}
    </FormModal>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: SPACING.md,
  },
  cajaSaldo: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  subseccion: {
    gap: SPACING.sm,
  },
  form: {
    gap: SPACING.md,
  },
  itemMov: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
  itemTextos: {
    flex: 1,
    gap: 2,
  },
});

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
import { useObligacionDetalle } from '../hooks/useFinanzas';
import {
  ETIQUETAS_CONCEPTO,
  ETIQUETAS_ESTADO_OBLIGACION,
  OPCIONES_TIPO_AJUSTE,
  VARIANTES_ESTADO_OBLIGACION,
  formatearFechaCorta,
  formatearUsd,
  formatearVes,
  sanitizarDecimal,
} from '../validators/finanzasValidator';

export function ObligacionDetalleModal({
  visible,
  idObligacion,
  aplicandoAjuste,
  onAplicarAjuste,
  onCerrar,
}) {
  const { colors } = useTheme();
  const { data: detalle, isLoading, error, refetch } = useObligacionDetalle(
    visible ? idObligacion : null
  );

  const [mostrarFormAjuste, setMostrarFormAjuste] = useState(false);
  const [tipoAjuste, setTipoAjuste] = useState('descuento_manual');
  const [montoUsd, setMontoUsd] = useState('');
  const [motivo, setMotivo] = useState('');
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (!visible) {
      setMostrarFormAjuste(false);
      setTipoAjuste('descuento_manual');
      setMontoUsd('');
      setMotivo('');
      setErrorGeneral('');
    }
  }, [visible, idObligacion]);

  const saldoPendiente = Number(detalle?.saldo_pendiente_usd ?? 0);
  const puedeAjustar =
    Boolean(detalle) &&
    !['pagada', 'exonerada'].includes(detalle.estado) &&
    saldoPendiente > 0;

  const montoValido =
    Number(montoUsd) > 0 && Number(montoUsd) <= saldoPendiente + 0.001 && motivo.trim().length >= 5;

  const manejarGuardarAjuste = async () => {
    if (!mostrarFormAjuste) {
      onCerrar();
      return;
    }
    if (!montoValido) {
      return;
    }
    setErrorGeneral('');
    try {
      await onAplicarAjuste({
        idObligacion,
        payload: {
          tipo_ajuste: tipoAjuste,
          monto_usd: montoUsd,
          motivo: motivo.trim(),
        },
      });
      setMostrarFormAjuste(false);
      setMontoUsd('');
      setMotivo('');
      refetch();
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudo aplicar el ajuste.');
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo="Detalle de obligación"
      subtitulo={
        detalle
          ? `${detalle.jugador_nombre} ${detalle.jugador_apellido} · ${ETIQUETAS_CONCEPTO[detalle.concepto] || detalle.concepto}`
          : 'Consultando estado contable...'
      }
      textoGuardar={mostrarFormAjuste ? 'Aplicar ajuste' : 'Cerrar'}
      textoCancelar={mostrarFormAjuste ? 'Cancelar' : 'Volver'}
      guardando={aplicandoAjuste}
      puedeGuardar={mostrarFormAjuste ? montoValido : true}
      errorGeneral={errorGeneral}
      onGuardar={manejarGuardarAjuste}
      onCerrar={onCerrar}
    >
      {isLoading ? (
        <StateView estado="loading" compacto titulo="Cargando desglose..." />
      ) : error || !detalle ? (
        <StateView
          estado="error"
          compacto
          titulo="No se pudo cargar el detalle"
          mensaje={error?.message || 'Intenta de nuevo.'}
          textoAccion="Reintentar"
          onAccion={refetch}
        />
      ) : (
        <View style={styles.contenedor}>
          <View
            style={[
              styles.bloque,
              { backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle },
            ]}
          >
            <View style={styles.filaResumen}>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                Saldo pendiente
              </Text>
              <Badge
                etiqueta={ETIQUETAS_ESTADO_OBLIGACION[detalle.estado] || detalle.estado}
                variante={VARIANTES_ESTADO_OBLIGACION[detalle.estado] || 'neutro'}
              />
            </View>
            <Text style={[TYPOGRAPHY.h1, TABULAR_NUMS, { color: colors.textPrimary }]}>
              {formatearUsd(detalle.saldo_pendiente_usd)}
            </Text>
            {detalle.saldo_pendiente_ves ? (
              <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}>
                Referencia BCV: {formatearVes(detalle.saldo_pendiente_ves)}
              </Text>
            ) : null}
          </View>

          <View
            style={[
              styles.bloque,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <FilaDato etiqueta="Monto ordinario" valor={formatearUsd(detalle.monto_ordinario_usd)} />
            <FilaDato etiqueta="Pagado en caja" valor={formatearUsd(detalle.total_pagado_usd)} />
            <FilaDato
              etiqueta="Saldo a favor aplicado"
              valor={formatearUsd(detalle.total_saldo_favor_usd)}
            />
            <FilaDato etiqueta="Ajustes / descuentos" valor={formatearUsd(detalle.total_ajustes_usd)} />
            <FilaDato etiqueta="Vencimiento" valor={formatearFechaCorta(detalle.fecha_vencimiento)} />
            {detalle.monto_pronto_pago_usd ? (
              <FilaDato
                etiqueta="Pronto-pago"
                valor={`${formatearUsd(detalle.monto_pronto_pago_usd)} (${detalle.estado_pronto_pago})`}
              />
            ) : null}
          </View>

          {(detalle.imputaciones || []).length > 0 ? (
            <View style={styles.subseccion}>
              <Text style={[TYPOGRAPHY.label, { color: colors.textPrimary }]}>
                Imputaciones de pago ({detalle.imputaciones.length})
              </Text>
              {detalle.imputaciones.map((imp) => (
                <View
                  key={imp.id}
                  style={[
                    styles.itemHistorial,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
                  ]}
                >
                  <View style={styles.itemTextos}>
                    <Text style={[TYPOGRAPHY.bodyMedium, TABULAR_NUMS, { color: colors.textPrimary }]}>
                      {formatearUsd(imp.monto_imputado_usd)} · {imp.referencia || imp.metodo_pago}
                    </Text>
                    <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                      {formatearFechaCorta(imp.fecha_recepcion)} · {imp.representante_nombre} {imp.representante_apellido}
                    </Text>
                  </View>
                  <Badge
                    etiqueta={imp.estado === 'aplicada' ? 'Aplicada' : 'Revertida'}
                    variante={imp.estado === 'aplicada' ? 'exito' : 'peligro'}
                  />
                </View>
              ))}
            </View>
          ) : null}

          {(detalle.ajustes || []).length > 0 ? (
            <View style={styles.subseccion}>
              <Text style={[TYPOGRAPHY.label, { color: colors.textPrimary }]}>
                Ajustes y descuentos ({detalle.ajustes.length})
              </Text>
              {detalle.ajustes.map((aj) => (
                <View
                  key={aj.id}
                  style={[
                    styles.itemHistorial,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
                  ]}
                >
                  <View style={styles.itemTextos}>
                    <Text style={[TYPOGRAPHY.bodyMedium, TABULAR_NUMS, { color: colors.textPrimary }]}>
                      {aj.tipo_ajuste === 'reversion' ? '-' : '+'}
                      {formatearUsd(aj.monto_usd)} · {aj.tipo_ajuste.replace(/_/g, ' ')}
                    </Text>
                    <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>
                      {aj.motivo}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {puedeAjustar ? (
            <View style={styles.subseccion}>
              <ToggleCheck
                etiqueta="Aplicar ajuste o descuento manual"
                descripcion="Reduce el saldo pendiente con registro inmutable y auditoría."
                valor={mostrarFormAjuste}
                onCambiar={setMostrarFormAjuste}
              />

              {mostrarFormAjuste ? (
                <View style={styles.formAjuste}>
                  <Select
                    etiqueta="Tipo de ajuste"
                    valor={tipoAjuste}
                    opciones={OPCIONES_TIPO_AJUSTE}
                    onSeleccionar={setTipoAjuste}
                    tituloModal="Seleccionar tipo de ajuste"
                  />
                  <Input
                    etiqueta="Monto del ajuste (USD)"
                    valor={montoUsd}
                    onChangeText={(texto) => setMontoUsd(sanitizarDecimal(texto, 2))}
                    placeholder={`Máx. ${saldoPendiente.toFixed(2)}`}
                    regla={`No puede superar el saldo pendiente (${formatearUsd(saldoPendiente)}).`}
                    error={
                      montoUsd && Number(montoUsd) > saldoPendiente
                        ? 'Supera el saldo pendiente.'
                        : ''
                    }
                    keyboardType="decimal-pad"
                    maxLength={10}
                    mostrarContador
                  />
                  <Input
                    etiqueta="Motivo del ajuste"
                    valor={motivo}
                    onChangeText={setMotivo}
                    placeholder="Ej. Descuento aprobado por directiva"
                    regla="Mínimo 5 caracteres."
                    error={motivo && motivo.trim().length < 5 ? 'Mínimo 5 caracteres.' : ''}
                    maxLength={250}
                    mostrarContador
                  />
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      )}
    </FormModal>
  );
}

function FilaDato({ etiqueta, valor }) {
  const { colors } = useTheme();
  return (
    <View style={styles.filaDato}>
      <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>{etiqueta}</Text>
      <Text style={[TYPOGRAPHY.bodyMedium, TABULAR_NUMS, { color: colors.textPrimary }]}>
        {valor}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: SPACING.md,
  },
  bloque: {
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
  filaDato: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  subseccion: {
    gap: SPACING.sm,
  },
  itemHistorial: {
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
  formAjuste: {
    gap: SPACING.md,
  },
});

import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  CheckCircle2,
  FileText,
  RotateCcw,
  Share2,
  Wallet,
} from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { FormModal } from '../../../shared/components/FormModal';
import { StateView } from '../../../shared/components/StateView';
import {
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { formatearFechaHoraVE, formatearFechaVE } from '../../../shared/utils/dateFormatter';
import { useAuth } from '../../auth/context/AuthContext';
import { usePagoDetalle } from '../hooks/useFinanzas';
import { exportarReciboPagoPdf } from '../utils/exportarReciboPagoPdf';
import {
  ETIQUETAS_CONCEPTO,
  ETIQUETAS_METODO_PAGO,
  formatearTasa,
  formatearUsd,
  formatearVes,
} from '../validators/finanzasValidator';

function codigoRecibo(id) {
  const limpio = String(id || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return limpio ? `REC-${limpio.slice(0, 8)}` : 'REC-PAGO';
}

function FilaDato({ etiqueta, valor, colorValor }) {
  const { colors } = useTheme();
  return (
    <View style={styles.filaDato}>
      <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
        {etiqueta}
      </Text>
      <Text
        style={[
          TYPOGRAPHY.bodyMedium,
          TABULAR_NUMS,
          styles.valorDato,
          { color: colorValor || colors.textPrimary },
        ]}
        numberOfLines={2}
      >
        {valor}
      </Text>
    </View>
  );
}

export function PagoDetalleModal({
  visible,
  idPago,
  recienRegistrado = false,
  idempotente = false,
  onSolicitarReversion,
  onVerEstadoCuenta,
  onVerSaldoFavor,
  onNotificar,
  onCerrar,
}) {
  const { colors } = useTheme();
  const { usuario } = useAuth();
  const { data: pago, isLoading, error, refetch } = usePagoDetalle(visible ? idPago : null);

  const [exportando, setExportando] = useState(false);
  const [errorExportar, setErrorExportar] = useState('');

  useEffect(() => {
    if (!visible) {
      setExportando(false);
      setErrorExportar('');
    }
  }, [visible, idPago]);

  const imputaciones = useMemo(() => pago?.imputaciones || [], [pago]);
  const totalImputado = useMemo(
    () => imputaciones.reduce((acc, item) => acc + Number(item?.monto_imputado_usd ?? 0), 0),
    [imputaciones]
  );

  const manejarCompartirPdf = async () => {
    if (!pago || exportando) {
      return;
    }
    setExportando(true);
    setErrorExportar('');
    try {
      const resultado = await exportarReciboPagoPdf(pago, {
        nombre: usuario?.academia_nombre,
      });
      if (typeof onNotificar === 'function') {
        onNotificar(
          resultado?.modo === 'impresion'
            ? 'Abriendo vista de impresión para compartir o guardar el recibo PDF.'
            : 'Comprobante de pago PDF listo para compartir.',
          'success'
        );
      }
    } catch (err) {
      setErrorExportar(err?.message || 'No se pudo generar el comprobante PDF.');
    } finally {
      setExportando(false);
    }
  };

  const esConfirmado = pago?.estado !== 'revertido';
  const esVes = String(pago?.moneda_recibida || '').trim().toUpperCase() === 'VES';
  const excedenteUsd = Number(pago?.excedente_saldo_favor?.monto_usd ?? 0);
  const saldoDisponible =
    pago?.saldo_favor_disponible_usd !== undefined && pago?.saldo_favor_disponible_usd !== null
      ? Number(pago.saldo_favor_disponible_usd)
      : null;

  const repNombre = pago
    ? `${pago.representante_nombre || ''} ${pago.representante_apellido || ''}`.trim()
    : '';
  const repDoc = pago?.representante_cedula
    ? `${pago.representante_tipo_cedula || 'V'}-${pago.representante_cedula}`
    : '';

  return (
    <FormModal
      visible={visible}
      titulo={recienRegistrado ? 'Pago confirmado' : 'Comprobante de pago'}
      subtitulo={
        pago
          ? `${codigoRecibo(pago.id)} · ${repNombre || 'Representante'}`
          : 'Consultando detalle del pago...'
      }
      textoGuardar="Compartir recibo PDF"
      textoCancelar="Cerrar"
      guardando={exportando}
      puedeGuardar={Boolean(pago) && !isLoading && !error}
      errorGeneral={errorExportar}
      onGuardar={manejarCompartirPdf}
      onCerrar={onCerrar}
    >
      {isLoading ? (
        <StateView estado="loading" compacto titulo="Cargando comprobante..." />
      ) : error || !pago ? (
        <StateView
          estado="error"
          compacto
          titulo="No se pudo cargar el comprobante"
          mensaje={error?.message || 'Verifica tu conexión e intenta de nuevo.'}
          textoAccion="Reintentar"
          onAccion={refetch}
        />
      ) : (
        <View style={styles.contenedor}>
          {recienRegistrado ? (
            <View
              style={[
                styles.banner,
                {
                  backgroundColor: colors.successBg,
                  borderColor: colors.successBorder,
                },
              ]}
            >
              <CheckCircle2 size={18} strokeWidth={1.75} color={colors.success} />
              <Text style={[TYPOGRAPHY.caption, styles.textoBanner, { color: colors.textPrimary }]}>
                {idempotente
                  ? 'Este pago ya estaba asentado (idempotencia). Puedes volver a compartir su recibo PDF.'
                  : 'Cobro asentado correctamente. Toca "Compartir recibo PDF" para enviarlo al representante.'}
              </Text>
            </View>
          ) : null}

          {!esConfirmado ? (
            <View
              style={[
                styles.banner,
                {
                  backgroundColor: colors.dangerBg,
                  borderColor: colors.dangerBorder,
                },
              ]}
            >
              <RotateCcw size={18} strokeWidth={1.75} color={colors.danger} />
              <View style={styles.textoBanner}>
                <Text style={[TYPOGRAPHY.label, { color: colors.danger }]}>
                  Pago revertido contablemente
                </Text>
                <Text style={[TYPOGRAPHY.caption, { color: colors.textPrimary }]}>
                  {formatearFechaHoraVE(pago.fecha_reversion)}
                  {pago.motivo_reversion ? ` · ${pago.motivo_reversion}` : ''}
                </Text>
              </View>
            </View>
          ) : null}

          <View
            style={[
              styles.cajaMonto,
              {
                backgroundColor: colors.brandPrimarySoft,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <View style={styles.filaResumenTop}>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                Monto recibido ({esVes ? 'VES' : 'USD'})
              </Text>
              <Badge
                etiqueta={esConfirmado ? 'Confirmado' : 'Revertido'}
                variante={esConfirmado ? 'exito' : 'peligro'}
              />
            </View>
            <Text style={[TYPOGRAPHY.h1, TABULAR_NUMS, { color: colors.textPrimary }]}>
              {esVes ? formatearVes(pago.monto_recibido) : formatearUsd(pago.monto_recibido)}
            </Text>
            <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}>
              {esVes
                ? `Equivalente USD: ${formatearUsd(pago.equivalente_usd)} · Tasa BCV: ${formatearTasa(pago.valor_tasa_aplicada)}`
                : 'Operación directa en dólares americanos'}
            </Text>
          </View>

          <View
            style={[
              styles.bloque,
              {
                backgroundColor: colors.bgSurface,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <FilaDato
              etiqueta="Academia"
              valor={pago.academia_nombre || usuario?.academia_nombre || 'Academia'}
            />
            {pago.academia_documento_fiscal ? (
              <FilaDato etiqueta="RIF / Documento" valor={pago.academia_documento_fiscal} />
            ) : null}
            <FilaDato
              etiqueta="Representante"
              valor={repDoc ? `${repNombre} (${repDoc})` : repNombre}
            />
            <FilaDato
              etiqueta="Fecha y hora"
              valor={formatearFechaHoraVE(pago.fecha_recepcion || pago.creado_en)}
            />
            <FilaDato
              etiqueta="Método de pago"
              valor={ETIQUETAS_METODO_PAGO[pago.metodo_pago] || pago.metodo_pago}
            />
            <FilaDato etiqueta="Referencia" valor={pago.referencia || 'No aplica'} />
            <FilaDato
              etiqueta="Registrado por"
              valor={pago.usuario_registro_nombre || 'Administración'}
            />
          </View>

          <View style={styles.subseccion}>
            <Text style={[TYPOGRAPHY.label, { color: colors.textPrimary }]}>
              Obligaciones cubiertas ({imputaciones.length})
            </Text>
            {imputaciones.length === 0 ? (
              <View
                style={[
                  styles.bloque,
                  { backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle },
                ]}
              >
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  No se imputó a obligaciones pendientes; el monto ingresó como saldo a favor familiar.
                </Text>
              </View>
            ) : (
              imputaciones.map((imp) => {
                const atleta = `${imp.jugador_nombre || ''} ${imp.jugador_apellido || ''}`.trim();
                const concepto =
                  imp.descripcion || ETIQUETAS_CONCEPTO[imp.concepto] || imp.concepto;
                const esRevertida = imp.estado === 'revertida';
                return (
                  <View
                    key={imp.id}
                    style={[
                      styles.itemImputacion,
                      {
                        backgroundColor: colors.bgSurface,
                        borderColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <View style={styles.itemTextos}>
                      <Text
                        style={[TYPOGRAPHY.bodyMedium, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {atleta || 'Atleta'}
                      </Text>
                      <Text
                        style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}
                        numberOfLines={1}
                      >
                        {concepto}
                        {imp.periodo_inicio ? ` · ${formatearFechaVE(imp.periodo_inicio)}` : ''}
                      </Text>
                    </View>
                    <View style={styles.itemDerecha}>
                      <Text
                        style={[TYPOGRAPHY.label, TABULAR_NUMS, { color: colors.textPrimary }]}
                      >
                        {formatearUsd(imp.monto_imputado_usd)}
                      </Text>
                      <Badge
                        etiqueta={esRevertida ? 'Revertida' : 'Aplicada'}
                        variante={esRevertida ? 'peligro' : 'exito'}
                      />
                    </View>
                  </View>
                );
              })
            )}
          </View>

          <View
            style={[
              styles.bloque,
              {
                backgroundColor: colors.bgSubtle,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <FilaDato etiqueta="Total imputado" valor={formatearUsd(totalImputado)} />
            <FilaDato
              etiqueta="Excedente a saldo a favor"
              valor={excedenteUsd > 0 ? `+${formatearUsd(excedenteUsd)}` : '$0.00'}
              colorValor={excedenteUsd > 0 ? colors.success : colors.textPrimary}
            />
            {saldoDisponible !== null ? (
              <FilaDato
                etiqueta="Saldo a favor restante"
                valor={formatearUsd(saldoDisponible)}
                colorValor={saldoDisponible > 0 ? colors.success : colors.textPrimary}
              />
            ) : null}
          </View>

          <View style={styles.accionesExtras}>
            {typeof onVerEstadoCuenta === 'function' ? (
              <Button
                titulo="Ver estado de cuenta familiar"
                variante="secundario"
                onPress={() => onVerEstadoCuenta(pago.id_representante)}
                iconoIzquierdo={
                  <FileText size={16} strokeWidth={1.75} color={colors.brandInteractive} />
                }
              />
            ) : null}

            {typeof onVerSaldoFavor === 'function' ? (
              <Button
                titulo="Ver libro mayor de saldo a favor"
                variante="secundario"
                onPress={() => onVerSaldoFavor(pago.id_representante)}
                iconoIzquierdo={
                  <Wallet size={16} strokeWidth={1.75} color={colors.brandInteractive} />
                }
              />
            ) : null}

            {esConfirmado && typeof onSolicitarReversion === 'function' ? (
              <Button
                titulo="Revertir pago contablemente"
                variante="peligro"
                onPress={() => onSolicitarReversion(pago)}
                iconoIzquierdo={
                  <RotateCcw size={16} strokeWidth={1.75} color={colors.danger} />
                }
              />
            ) : null}
          </View>

          <View style={styles.notaPie}>
            <Share2 size={14} strokeWidth={1.75} color={colors.textMuted} />
            <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted, flex: 1 }]}>
              El recibo PDF incluye RIF de la academia, tasa BCV congelada y desglose para compartir por WhatsApp o correo.
            </Text>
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
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  textoBanner: {
    flex: 1,
    gap: 2,
  },
  cajaMonto: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  filaResumenTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  bloque: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.xs + 2,
  },
  filaDato: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  valorDato: {
    flex: 1,
    textAlign: 'right',
  },
  subseccion: {
    gap: SPACING.sm,
  },
  itemImputacion: {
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
  itemDerecha: {
    alignItems: 'flex-end',
    gap: 4,
  },
  accionesExtras: {
    gap: SPACING.sm,
  },
  notaPie: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
  },
});

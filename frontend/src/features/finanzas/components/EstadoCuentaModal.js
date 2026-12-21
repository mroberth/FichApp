import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Wallet } from 'lucide-react-native';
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
import { useAuth } from '../../auth/context/AuthContext';
import { useEstadoCuentaRepresentante } from '../hooks/useFinanzas';
import { exportarEstadoCuentaPdf } from '../utils/exportarEstadoCuentaPdf';
import {
  ETIQUETAS_CONCEPTO,
  ETIQUETAS_ESTADO_OBLIGACION,
  ETIQUETAS_METODO_PAGO,
  VARIANTES_ESTADO_OBLIGACION,
  formatearFechaCorta,
  formatearTasa,
  formatearUsd,
  formatearVes,
} from '../validators/finanzasValidator';

const FILTROS_OBLIGACION = [
  { id: 'todas', etiqueta: 'Todas' },
  { id: 'pendientes', etiqueta: 'Pendientes' },
  { id: 'vencidas', etiqueta: 'Vencidas' },
  { id: 'pagadas', etiqueta: 'Pagadas' },
];

export function EstadoCuentaModal({
  visible,
  idRepresentante,
  onVerSaldoFavor,
  onNotificar,
  onCerrar,
}) {
  const { colors } = useTheme();
  const { usuario } = useAuth();
  const {
    data: estadoCuenta,
    isLoading,
    error,
    refetch,
  } = useEstadoCuentaRepresentante(visible ? idRepresentante : null);

  const [filtroEstado, setFiltroEstado] = useState('todas');
  const [exportando, setExportando] = useState(false);
  const [errorExportar, setErrorExportar] = useState('');

  useEffect(() => {
    if (!visible) {
      setFiltroEstado('todas');
      setExportando(false);
      setErrorExportar('');
    }
  }, [visible, idRepresentante]);

  const obligaciones = useMemo(() => estadoCuenta?.obligaciones || [], [estadoCuenta]);
  const pagosRecientes = useMemo(() => estadoCuenta?.pagos_recientes || [], [estadoCuenta]);
  const jugadores = useMemo(() => estadoCuenta?.jugadores || [], [estadoCuenta]);

  const conteos = useMemo(() => {
    return obligaciones.reduce(
      (acc, ob) => {
        if (ob.estado === 'vencida') {
          acc.vencidas += 1;
        } else if (ob.estado === 'pagada' || ob.estado === 'exonerada') {
          acc.pagadas += 1;
        } else {
          acc.pendientes += 1;
        }
        return acc;
      },
      { pendientes: 0, vencidas: 0, pagadas: 0 }
    );
  }, [obligaciones]);

  const obligacionesFiltradas = useMemo(() => {
    if (filtroEstado === 'pendientes') {
      return obligaciones.filter((ob) => ['pendiente', 'parcial'].includes(ob.estado));
    }
    if (filtroEstado === 'vencidas') {
      return obligaciones.filter((ob) => ob.estado === 'vencida');
    }
    if (filtroEstado === 'pagadas') {
      return obligaciones.filter((ob) => ['pagada', 'exonerada'].includes(ob.estado));
    }
    return obligaciones;
  }, [obligaciones, filtroEstado]);

  const manejarExportarPdf = async () => {
    if (!estadoCuenta || exportando) {
      return;
    }
    setExportando(true);
    setErrorExportar('');
    try {
      const resultado = await exportarEstadoCuentaPdf(estadoCuenta, {
        nombre: usuario?.academia_nombre,
      });
      if (typeof onNotificar === 'function') {
        onNotificar(
          resultado?.modo === 'impresion'
            ? 'Abriendo vista de impresión para guardar o compartir el estado de cuenta.'
            : 'Estado de cuenta familiar PDF listo para compartir.',
          'success'
        );
      }
    } catch (err) {
      setErrorExportar(err?.message || 'No se pudo generar el estado de cuenta PDF.');
    } finally {
      setExportando(false);
    }
  };

  const rep = estadoCuenta?.representante;
  const resumen = estadoCuenta?.resumen || {};
  const tasa = estadoCuenta?.tasa_vigente || null;
  const deudaUsd = Number(resumen.total_deuda_usd ?? 0);
  const prontoUsd = Number(resumen.total_deuda_pronto_pago_usd ?? deudaUsd);
  const saldoFavorUsd = Number(resumen.saldo_favor_disponible_usd ?? 0);

  return (
    <FormModal
      visible={visible}
      titulo="Estado de cuenta familiar"
      subtitulo={
        rep
          ? `${rep.nombre} ${rep.apellido} (${rep.tipo_cedula}-${rep.cedula})`
          : 'Consultando estado de cuenta...'
      }
      textoGuardar="Exportar PDF"
      textoCancelar="Cerrar"
      guardando={exportando}
      puedeGuardar={Boolean(estadoCuenta) && !isLoading && !error}
      errorGeneral={errorExportar}
      onGuardar={manejarExportarPdf}
      onCerrar={onCerrar}
    >
      {isLoading ? (
        <StateView estado="loading" compacto titulo="Cargando estado de cuenta..." />
      ) : error || !estadoCuenta ? (
        <StateView
          estado="error"
          compacto
          titulo="No se pudo cargar el estado de cuenta"
          mensaje={error?.message || 'Verifica tu conexión e intenta de nuevo.'}
          textoAccion="Reintentar"
          onAccion={refetch}
        />
      ) : (
        <View style={styles.contenedor}>
          {/* Resumen KPI familiar */}
          <View style={styles.gridKpi}>
            <View
              style={[
                styles.tarjetaKpi,
                { backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle },
              ]}
            >
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                Por cobrar
              </Text>
              <Text
                style={[
                  TYPOGRAPHY.h2,
                  TABULAR_NUMS,
                  { color: deudaUsd > 0 ? colors.warning : colors.success },
                ]}
              >
                {formatearUsd(deudaUsd)}
              </Text>
              <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                {resumen.total_deuda_ves ? formatearVes(resumen.total_deuda_ves) : 'Al día en USD'}
              </Text>
            </View>

            <View
              style={[
                styles.tarjetaKpi,
                { backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle },
              ]}
            >
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                Saldo a favor
              </Text>
              <Text
                style={[
                  TYPOGRAPHY.h2,
                  TABULAR_NUMS,
                  { color: saldoFavorUsd > 0 ? colors.success : colors.textPrimary },
                ]}
              >
                {formatearUsd(saldoFavorUsd)}
              </Text>
              <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                Pronto-pago: {formatearUsd(prontoUsd)}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.resumenContadores,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <View style={styles.contadorCelda}>
              <Text style={[TYPOGRAPHY.cardTitle, TABULAR_NUMS, { color: colors.info }]}>
                {conteos.pendientes}
              </Text>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                Pendientes
              </Text>
            </View>
            <View style={[styles.divisorVertical, { backgroundColor: colors.borderSubtle }]} />
            <View style={styles.contadorCelda}>
              <Text style={[TYPOGRAPHY.cardTitle, TABULAR_NUMS, { color: colors.danger }]}>
                {conteos.vencidas}
              </Text>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                Vencidas
              </Text>
            </View>
            <View style={[styles.divisorVertical, { backgroundColor: colors.borderSubtle }]} />
            <View style={styles.contadorCelda}>
              <Text style={[TYPOGRAPHY.cardTitle, TABULAR_NUMS, { color: colors.success }]}>
                {conteos.pagadas}
              </Text>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                Pagadas
              </Text>
            </View>
          </View>

          {tasa ? (
            <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
              Referencia BCV vigente: 1 USD = {formatearTasa(tasa.valor_tasa)} ({tasa.fuente})
            </Text>
          ) : null}

          {jugadores.length > 0 ? (
            <View style={styles.subseccion}>
              <Text style={[TYPOGRAPHY.label, { color: colors.textPrimary }]}>
                Atletas vinculados ({jugadores.length})
              </Text>
              <View style={styles.chipsWrap}>
                {jugadores.map((j) => (
                  <Badge
                    key={j.id_jugador}
                    etiqueta={`${j.nombre} ${j.apellido}`}
                    variante="marca"
                  />
                ))}
              </View>
            </View>
          ) : null}

          {typeof onVerSaldoFavor === 'function' && saldoFavorUsd > 0 ? (
            <Button
              titulo={`Ver libro mayor (${formatearUsd(saldoFavorUsd)})`}
              variante="secundario"
              onPress={() => onVerSaldoFavor(idRepresentante)}
              iconoIzquierdo={
                <Wallet size={16} strokeWidth={1.75} color={colors.brandInteractive} />
              }
            />
          ) : null}

          {/* Obligaciones filtrables */}
          <View style={styles.subseccion}>
            <Text style={[TYPOGRAPHY.label, { color: colors.textPrimary }]}>
              Obligaciones ({obligacionesFiltradas.length})
            </Text>
            <View style={[styles.barraFiltros, { backgroundColor: colors.bgSubtle }]}>
              {FILTROS_OBLIGACION.map((filtro) => {
                const activo = filtroEstado === filtro.id;
                return (
                  <Pressable
                    key={filtro.id}
                    onPress={() => setFiltroEstado(filtro.id)}
                    style={[
                      styles.chipFiltro,
                      activo && {
                        backgroundColor: colors.bgSurface,
                        borderColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        TYPOGRAPHY.caption,
                        { color: activo ? colors.brandInteractive : colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {filtro.etiqueta}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {obligacionesFiltradas.length === 0 ? (
              <View
                style={[
                  styles.cajaVacia,
                  { backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle },
                ]}
              >
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  Sin obligaciones en este filtro.
                </Text>
              </View>
            ) : (
              obligacionesFiltradas.map((ob) => {
                const atleta = `${ob.jugador_nombre || ''} ${ob.jugador_apellido || ''}`.trim();
                const concepto =
                  ob.descripcion || ETIQUETAS_CONCEPTO[ob.concepto] || ob.concepto;
                return (
                  <View
                    key={ob.id}
                    style={[
                      styles.itemFila,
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
                        {atleta}
                      </Text>
                      <Text
                        style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}
                        numberOfLines={1}
                      >
                        {concepto} · Vence {formatearFechaCorta(ob.fecha_vencimiento)}
                      </Text>
                    </View>
                    <View style={styles.itemDerecha}>
                      <Text
                        style={[
                          TYPOGRAPHY.label,
                          TABULAR_NUMS,
                          {
                            color:
                              ob.estado === 'vencida' ? colors.danger : colors.textPrimary,
                          },
                        ]}
                      >
                        {formatearUsd(ob.saldo_pendiente_usd)}
                      </Text>
                      <Badge
                        etiqueta={ETIQUETAS_ESTADO_OBLIGACION[ob.estado] || ob.estado}
                        variante={VARIANTES_ESTADO_OBLIGACION[ob.estado] || 'neutro'}
                      />
                    </View>
                  </View>
                );
              })
            )}
          </View>

          {/* Historial de abonos recientes */}
          <View style={styles.subseccion}>
            <Text style={[TYPOGRAPHY.label, { color: colors.textPrimary }]}>
              Historial de abonos ({pagosRecientes.length})
            </Text>
            {pagosRecientes.length === 0 ? (
              <View
                style={[
                  styles.cajaVacia,
                  { backgroundColor: colors.bgSubtle, borderColor: colors.borderSubtle },
                ]}
              >
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  Aún no se registran abonos para este representante.
                </Text>
              </View>
            ) : (
              pagosRecientes.map((pago) => {
                const esConfirmado = pago.estado === 'confirmado';
                const esVes = String(pago.moneda_recibida || '').trim().toUpperCase() === 'VES';
                const metodo = ETIQUETAS_METODO_PAGO[pago.metodo_pago] || pago.metodo_pago;
                return (
                  <View
                    key={pago.id}
                    style={[
                      styles.itemFila,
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
                        {metodo}
                        {pago.referencia ? ` · Ref. ${pago.referencia}` : ''}
                      </Text>
                      <Text
                        style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}
                        numberOfLines={1}
                      >
                        {formatearFechaCorta(pago.fecha_recepcion)} ·{' '}
                        {esVes ? formatearVes(pago.monto_recibido) : formatearUsd(pago.monto_recibido)}
                      </Text>
                    </View>
                    <View style={styles.itemDerecha}>
                      <Text
                        style={[TYPOGRAPHY.label, TABULAR_NUMS, { color: colors.textPrimary }]}
                      >
                        {formatearUsd(pago.equivalente_usd)}
                      </Text>
                      <Badge
                        etiqueta={esConfirmado ? 'Confirmado' : 'Revertido'}
                        variante={esConfirmado ? 'exito' : 'peligro'}
                      />
                    </View>
                  </View>
                );
              })
            )}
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
  gridKpi: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  tarjetaKpi: {
    flex: 1,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: 2,
  },
  resumenContadores: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingVertical: SPACING.sm + 2,
  },
  contadorCelda: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  divisorVertical: {
    width: 1,
    height: 28,
  },
  subseccion: {
    gap: SPACING.sm,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs + 2,
  },
  barraFiltros: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    padding: 3,
    gap: 4,
  },
  chipFiltro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  cajaVacia: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
  itemFila: {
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
});

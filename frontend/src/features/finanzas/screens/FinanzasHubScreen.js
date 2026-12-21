import React, { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  ChevronRight,
  Coins,
  CreditCard,
  FileText,
  RefreshCw,
  Settings2,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { MetricCard } from '../../../shared/components/MetricCard';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import { useTourPantalla } from '../../../shared/components/tour/TourContext';
import { TourHelpButton } from '../../../shared/components/tour/TourHelpButton';
import {
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { useConfiguracionFinanciera, useResumenFinanciero } from '../hooks/useFinanzas';
import { GUIA_FINANZAS_HUB, TOUR_FINANZAS_HUB_ID } from '../tour/finanzasTour';
import {
  esTasaSincronizadaHoy,
  formatearFechaCorta,
  formatearTasa,
  formatearUsd,
  formatearVes,
} from '../validators/finanzasValidator';

function FilaMenuFinanzas({
  icono,
  titulo,
  subtitulo,
  badge = null,
  onPress,
  mostrarDivisor = false,
}) {
  const { colors } = useTheme();

  return (
    <>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.filaLista,
          pressed && { backgroundColor: colors.bgSubtle },
        ]}
      >
        <View style={[styles.iconoLista, { backgroundColor: colors.brandPrimarySoft }]}>
          {icono}
        </View>
        <View style={styles.textosLista}>
          <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {titulo}
          </Text>
          {subtitulo ? (
            <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]} numberOfLines={1}>
              {subtitulo}
            </Text>
          ) : null}
        </View>
        {badge}
        <ChevronRight size={18} strokeWidth={1.75} color={colors.textMuted} />
      </Pressable>
      {mostrarDivisor ? (
        <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />
      ) : null}
    </>
  );
}

export function FinanzasHubScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { resumen, cargando, refrescando, error, recargar } = useResumenFinanciero();
  const { sincronizarTasaBcv, sincronizandoBcv } = useConfiguracionFinanciera();

  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'exito' });

  const { lanzarTourManual } = useTourPantalla({
    idTour: TOUR_FINANZAS_HUB_ID,
    titulo: GUIA_FINANZAS_HUB.titulo,
    subtitulo: GUIA_FINANZAS_HUB.subtitulo,
    items: GUIA_FINANZAS_HUB.items,
    activo: !cargando && !error,
    autoIniciar: false,
  });

  const mostrarToast = (mensaje, variante = 'exito') => {
    setToast({ visible: true, mensaje, variante });
  };

  const manejarSincronizarBcv = async () => {
    const tasaActual = resumen?.tasa_bcv_vigente || null;
    if (esTasaSincronizadaHoy(tasaActual)) {
      mostrarToast(
        `La tasa BCV ya está actualizada hoy (${formatearTasa(tasaActual.valor_tasa)}).`,
        'info'
      );
      return;
    }
    try {
      const nueva = await sincronizarTasaBcv();
      if (nueva?.ya_actualizada) {
        mostrarToast(
          `La tasa BCV ya estaba actualizada hoy (${formatearTasa(nueva?.valor_tasa)}).`,
          'info'
        );
      } else {
        mostrarToast(`Tasa BCV actualizada a ${formatearTasa(nueva?.valor_tasa)}.`, 'exito');
      }
    } catch (err) {
      mostrarToast(
        err?.message || 'No se pudo consultar la tasa BCV externa. Puedes cargarla manualmente.',
        'error'
      );
    }
  };

  const tasa = resumen?.tasa_bcv_vigente || null;
  const politica = resumen?.politica_vigente || null;
  const ingresosUsd = resumen?.ingresos?.total_usd || '0.00';
  const egresosUsd = resumen?.egresos?.total_usd || '0.00';
  const flujoNetoUsd = resumen?.flujo_neto_usd || '0.00';
  const carteraPendienteUsd = resumen?.cartera?.total_pendiente_usd || '0.00';
  const carteraPendienteVes = resumen?.cartera?.total_pendiente_ves;
  const saldoFavorUsd = resumen?.saldo_favor_total_usd || '0.00';
  const vencidas = resumen?.cartera?.obligaciones_vencidas ?? 0;

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        indicadorMarca
        titulo="Finanzas"
        subtitulo="Cobranzas USD / VES, tasa BCV y caja real"
        accionDerecha={
          <TourHelpButton
            variante="compact"
            onPress={lanzarTourManual}
            accessibilityLabel="Guía de finanzas"
          />
        }
      />

      {cargando ? (
        <StateView estado="loading" titulo="Cargando resumen financiero..." />
      ) : error ? (
        <StateView
          estado="error"
          titulo="No se pudo cargar Finanzas"
          mensaje={error?.message || 'Verifica tu conexión e intenta de nuevo.'}
          textoAccion="Reintentar"
          onAccion={recargar}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.contenido}
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={recargar}
              tintColor={colors.brandInteractive}
              colors={[colors.brandInteractive]}
            />
          }
        >
          {/* Tarjeta sobria de Tasa BCV vigente */}
          <View
            style={[
              styles.tarjetaTasa,
              {
                backgroundColor: colors.bgSurface,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <View style={styles.filaTasaSuperior}>
              <View style={styles.bloqueTasaTexto}>
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  Tasa oficial BCV vigente
                </Text>
                <Text
                  style={[TYPOGRAPHY.h2, TABULAR_NUMS, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {tasa ? `1 USD = ${formatearTasa(tasa.valor_tasa)}` : 'Sin tasa registrada'}
                </Text>
                <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textMuted }]}>
                  {tasa
                    ? `Fuente: ${tasa.fuente} · Vigente desde ${formatearFechaCorta(tasa.vigente_desde)}`
                    : 'Registra o sincroniza la tasa para operar en bolívares.'}
                </Text>
              </View>
              <Badge
                etiqueta={tasa ? 'USD / VES' : 'Pendiente'}
                variante={tasa ? 'marca' : 'advertencia'}
              />
            </View>

            <View style={styles.filaBotonesTasa}>
              <View style={styles.botonMitad}>
                <Button
                  titulo={esTasaSincronizadaHoy(tasa) ? 'BCV al día' : 'Sincronizar BCV'}
                  variante={esTasaSincronizadaHoy(tasa) ? 'secundario' : 'primario'}
                  cargando={sincronizandoBcv}
                  onPress={manejarSincronizarBcv}
                  iconoIzquierdo={
                    <RefreshCw
                      size={16}
                      strokeWidth={1.75}
                      color={esTasaSincronizadaHoy(tasa) ? colors.textPrimary : colors.textOnPrimary}
                    />
                  }
                />
              </View>
              <View style={styles.botonMitad}>
                <Button
                  titulo="Carga manual"
                  variante="secundario"
                  onPress={() =>
                    router.navigate({
                      pathname: '/(app)/finanzas-config',
                      params: { tab: 'tasas' },
                    })
                  }
                />
              </View>
            </View>
          </View>

          {/* 4 KPIs Financieros del mes */}
          <View style={styles.seccion}>
            <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
              Resumen del mes
            </Text>

            <View style={styles.filaKpi}>
              <MetricCard
                etiqueta="Recaudado"
                valor={formatearUsd(ingresosUsd)}
                subtitulo={`${resumen?.ingresos?.total_operaciones ?? 0} pagos confirmados`}
                estado="exito"
                icono={<ArrowDownLeft size={16} strokeWidth={1.75} color={colors.success} />}
                onPress={() => router.navigate('/(app)/cobros')}
              />
              <MetricCard
                etiqueta="Por cobrar"
                valor={formatearUsd(carteraPendienteUsd)}
                subtitulo={
                  carteraPendienteVes
                    ? formatearVes(carteraPendienteVes)
                    : `${vencidas} vencidas`
                }
                estado={Number(carteraPendienteUsd) > 0 ? 'advertencia' : 'neutro'}
                icono={<FileText size={16} strokeWidth={1.75} color={colors.warning} />}
                onPress={() => router.navigate('/(app)/obligaciones')}
              />
            </View>

            <View style={styles.filaKpi}>
              <MetricCard
                etiqueta="Flujo neto"
                valor={formatearUsd(flujoNetoUsd)}
                subtitulo={`Egresos: ${formatearUsd(egresosUsd)}`}
                estado={Number(flujoNetoUsd) < 0 ? 'peligro' : 'neutro'}
                icono={<TrendingUp size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
                onPress={() => router.navigate('/(app)/egresos')}
              />
              <MetricCard
                etiqueta="Saldo a favor"
                valor={formatearUsd(saldoFavorUsd)}
                subtitulo="Crédito familiar (ledger)"
                icono={<Wallet size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
                onPress={() =>
                  router.navigate({
                    pathname: '/(app)/cobros',
                    params: { tab: 'saldo-favor' },
                  })
                }
              />
            </View>
          </View>

          {/* Operación diaria */}
          <View style={styles.seccion}>
            <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
              Operación diaria
            </Text>

            <View
              style={[
                styles.contenedorLista,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <FilaMenuFinanzas
                icono={<FileText size={18} strokeWidth={1.75} color={colors.brandInteractive} />}
                titulo="Obligaciones y mensualidades"
                subtitulo="Emisión en lote, cuentas por cobrar y ajustes"
                badge={
                  vencidas > 0 ? (
                    <Badge etiqueta={`${vencidas} venc.`} variante="peligro" />
                  ) : null
                }
                onPress={() => router.navigate('/(app)/obligaciones')}
                mostrarDivisor
              />
              <FilaMenuFinanzas
                icono={<CreditCard size={18} strokeWidth={1.75} color={colors.brandInteractive} />}
                titulo="Cobros y caja real"
                subtitulo="Pagos familiares USD / VES, pronto-pago y reversiones"
                onPress={() => router.navigate('/(app)/cobros')}
                mostrarDivisor
              />
              <FilaMenuFinanzas
                icono={<Wallet size={18} strokeWidth={1.75} color={colors.brandInteractive} />}
                titulo="Saldo a favor familiar"
                subtitulo="Libro mayor de excedentes y aplicación a deudas"
                badge={
                  Number(saldoFavorUsd) > 0 ? (
                    <Badge etiqueta={formatearUsd(saldoFavorUsd)} variante="marca" />
                  ) : null
                }
                onPress={() =>
                  router.navigate({
                    pathname: '/(app)/cobros',
                    params: { tab: 'saldo-favor' },
                  })
                }
                mostrarDivisor
              />
              <FilaMenuFinanzas
                icono={<ArrowUpRight size={18} strokeWidth={1.75} color={colors.brandInteractive} />}
                titulo="Egresos operativos"
                subtitulo="Material deportivo, nómina, logística y anulaciones"
                onPress={() => router.navigate('/(app)/egresos')}
              />
            </View>
          </View>

          {/* Configuración arancelaria */}
          <View style={styles.seccion}>
            <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
              Configuración arancelaria
            </Text>

            <View
              style={[
                styles.contenedorLista,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <FilaMenuFinanzas
                icono={<Coins size={18} strokeWidth={1.75} color={colors.brandInteractive} />}
                titulo="Historial de tasas BCV"
                subtitulo="Cotizaciones USD / VES congeladas por operación"
                onPress={() =>
                  router.navigate({
                    pathname: '/(app)/finanzas-config',
                    params: { tab: 'tasas' },
                  })
                }
                mostrarDivisor
              />
              <FilaMenuFinanzas
                icono={<Settings2 size={18} strokeWidth={1.75} color={colors.brandInteractive} />}
                titulo="Políticas de cobranza"
                subtitulo={
                  politica
                    ? `Vigente: ${formatearUsd(politica.monto_ordinario_usd)} · ${
                        politica.aplica_pronto_pago
                          ? `Pronto-pago ${formatearUsd(politica.monto_pronto_pago_usd)}`
                          : 'Sin pronto-pago'
                      }`
                    : 'Configura tarifa mensual y fecha de corte'
                }
                badge={!politica ? <Badge etiqueta="Sin política" variante="advertencia" /> : null}
                onPress={() =>
                  router.navigate({
                    pathname: '/(app)/finanzas-config',
                    params: { tab: 'politicas' },
                  })
                }
                mostrarDivisor
              />
              <FilaMenuFinanzas
                icono={<Award size={18} strokeWidth={1.75} color={colors.brandInteractive} />}
                titulo="Becas y exoneraciones"
                subtitulo="Tarifas reducidas y beneficios arancelarios por atleta"
                onPress={() =>
                  router.navigate({
                    pathname: '/(app)/finanzas-config',
                    params: { tab: 'becas' },
                  })
                }
              />
            </View>
          </View>
        </ScrollView>
      )}

      <Toast
        visible={toast.visible}
        mensaje={toast.mensaje}
        variante={toast.variante}
        onCerrar={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
  },
  contenido: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 120,
    gap: SPACING.xl,
  },
  tarjetaTasa: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.base,
    gap: SPACING.md,
  },
  filaTasaSuperior: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  bloqueTasaTexto: {
    flex: 1,
    gap: SPACING.xs,
  },
  filaBotonesTasa: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  botonMitad: {
    flex: 1,
  },
  seccion: {
    gap: SPACING.md,
  },
  filaKpi: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  contenedorLista: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  filaLista: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.md + 2,
    minHeight: 62,
  },
  iconoLista: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textosLista: {
    flex: 1,
    gap: 2,
  },
  divisor: {
    height: 1,
    marginLeft: 66,
  },
});

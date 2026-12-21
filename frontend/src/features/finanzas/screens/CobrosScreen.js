import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { FileText, Receipt, Wallet } from 'lucide-react-native';
import { DataCard } from '../../../shared/components/DataCard';
import { FloatingActionButton } from '../../../shared/components/FloatingActionButton';
import { ListPaginationFooter } from '../../../shared/components/ListPaginationFooter';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import { useTourPantalla } from '../../../shared/components/tour/TourContext';
import { TourHelpButton } from '../../../shared/components/tour/TourHelpButton';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { representanteService } from '../../representantes/services/representanteService';
import { EstadoCuentaModal } from '../components/EstadoCuentaModal';
import { MotivoAnulacionModal } from '../components/MotivoAnulacionModal';
import { PagoDetalleModal } from '../components/PagoDetalleModal';
import { RegistrarPagoModal } from '../components/RegistrarPagoModal';
import { SaldoFavorModal } from '../components/SaldoFavorModal';
import { useCobranzas } from '../hooks/useFinanzas';
import { GUIA_COBROS, TOUR_COBROS_ID } from '../tour/finanzasTour';
import {
  ETIQUETAS_METODO_PAGO,
  formatearFechaCorta,
  formatearTasa,
  formatearUsd,
  formatearVes,
} from '../validators/finanzasValidator';

const TABS = [
  { id: 'pagos', etiqueta: 'Pagos recibidos' },
  { id: 'saldo-favor', etiqueta: 'Saldo a favor' },
];

const FILTROS_ESTADO_PAGO = [
  { valor: '', etiqueta: 'Todos' },
  { valor: 'confirmado', etiqueta: 'Confirmados' },
  { valor: 'revertido', etiqueta: 'Revertidos' },
];

const OPCIONES_MONEDA_FILTRO = [
  { valor: '', etiqueta: 'Todas las monedas' },
  { valor: 'USD', etiqueta: 'USD ($)' },
  { valor: 'VES', etiqueta: 'VES (Bs.)' },
];

export function CobrosScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();

  const [tabActiva, setTabActiva] = useState('pagos');
  const [busqueda, setBusqueda] = useState('');
  const [estadoPago, setEstadoPago] = useState('');
  const [monedaFiltro, setMonedaFiltro] = useState('');

  const [modalPagoVisible, setModalPagoVisible] = useState(false);
  const [pagoDetalleState, setPagoDetalleState] = useState({
    id: null,
    recienRegistrado: false,
    idempotente: false,
  });
  const [idRepEstadoCuenta, setIdRepEstadoCuenta] = useState(null);
  const [pagoARevertir, setPagoARevertir] = useState(null);
  const [idRepSaldoActivo, setIdRepSaldoActivo] = useState(null);
  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'exito' });

  const { lanzarTourManual } = useTourPantalla({
    idTour: TOUR_COBROS_ID,
    titulo: GUIA_COBROS.titulo,
    subtitulo: GUIA_COBROS.subtitulo,
    items: GUIA_COBROS.items,
    activo: true,
    autoIniciar: false,
  });

  useEffect(() => {
    if (params?.tab && TABS.some((t) => t.id === params.tab)) {
      setTabActiva(String(params.tab));
    }
  }, [params?.tab]);

  useEffect(() => {
    if (params?.accion === 'nuevo') {
      setTabActiva('pagos');
      setModalPagoVisible(true);
    }
  }, [params?.accion, params?.ts]);

  const {
    tasaVigente,
    pagos,
    totalPagos,
    saldosFavor,
    cargandoPagos,
    cargandoSaldos,
    cargandoMasPagos,
    tieneMasPagos,
    cargarMasPagos,
    refrescando,
    recargarTodo,
    registrarPago,
    registrandoPago,
    revertirPago,
    revirtiendoPago,
    aplicarSaldoFavor,
    aplicandoSaldo,
  } = useCobranzas({
    estado: estadoPago || undefined,
    moneda: monedaFiltro || undefined,
  });

  const representantesQuery = useQuery({
    queryKey: ['representantes', 'selector-cobros'],
    queryFn: () => representanteService.listar({ limite: 100 }),
    enabled: modalPagoVisible,
    staleTime: 60 * 1000,
  });

  const mostrarToast = (mensaje, variante = 'exito') => {
    setToast({ visible: true, mensaje, variante });
  };

  const pagosFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    if (!termino) {
      return pagos;
    }
    return pagos.filter((p) => {
      const texto = `${p.representante_nombre || ''} ${p.representante_apellido || ''} ${p.referencia || ''} ${p.metodo_pago || ''}`.toLowerCase();
      return texto.includes(termino);
    });
  }, [pagos, busqueda]);

  const saldosFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    if (!termino) {
      return saldosFavor;
    }
    return saldosFavor.filter((r) => {
      const texto = `${r.nombre || ''} ${r.apellido || ''} ${r.cedula || ''}`.toLowerCase();
      return texto.includes(termino);
    });
  }, [saldosFavor, busqueda]);

  const manejarRegistrarPago = async (payload) => {
    const res = await registrarPago(payload);
    setModalPagoVisible(false);
    if (res?.id) {
      setPagoDetalleState({
        id: res.id,
        recienRegistrado: true,
        idempotente: Boolean(res?.idempotente),
      });
    }
    mostrarToast(
      res?.idempotente
        ? 'Este pago ya había sido registrado (idempotencia).'
        : `Pago registrado (${formatearUsd(res?.equivalente_usd)}).`
    );
  };

  const manejarRevertirPago = async (motivoReversion) => {
    if (!pagoARevertir) {
      return;
    }
    await revertirPago({ idPago: pagoARevertir.id, motivoReversion });
    setPagoARevertir(null);
    mostrarToast('Pago revertido contablemente.');
  };

  const manejarAplicarSaldo = async (payload) => {
    await aplicarSaldoFavor(payload);
    mostrarToast('Saldo a favor aplicado a la obligación.');
  };

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        titulo="Cobros y saldo a favor"
        subtitulo="Ingresos reales USD / VES y libro mayor"
        onVolver={() => router.navigate('/(app)/finanzas')}
        accionDerecha={
          <TourHelpButton
            variante="compact"
            onPress={lanzarTourManual}
            accessibilityLabel="Guía de cobros y recibos"
          />
        }
      >
        <View style={[styles.barraTabs, { backgroundColor: colors.bgSubtle }]}>
          {TABS.map((tab) => {
            const activa = tabActiva === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setTabActiva(tab.id)}
                style={[
                  styles.botonTab,
                  activa && { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
                ]}
              >
                <Text
                  style={[
                    TYPOGRAPHY.label,
                    { color: activa ? colors.brandInteractive : colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {tab.etiqueta}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScreenHeader>

      <SearchFilterBar
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        placeholder={
          tabActiva === 'pagos'
            ? 'Buscar por representante o referencia...'
            : 'Buscar representante con saldo...'
        }
        filtros={tabActiva === 'pagos' ? FILTROS_ESTADO_PAGO : []}
        filtroActivo={estadoPago}
        onCambiarFiltro={setEstadoPago}
        filtroExtra={
          tabActiva === 'pagos' ? (
            <Select
              valor={monedaFiltro}
              opciones={OPCIONES_MONEDA_FILTRO}
              onSeleccionar={setMonedaFiltro}
              tituloModal="Filtrar por moneda"
            />
          ) : null
        }
      />

      {tabActiva === 'pagos' ? (
        cargandoPagos ? (
          <StateView estado="loading" titulo="Cargando pagos registrados..." />
        ) : (
          <FlatList
            data={pagosFiltrados}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listaContenido}
            onEndReached={() => {
              if (!cargandoMasPagos && tieneMasPagos) {
                cargarMasPagos();
              }
            }}
            onEndReachedThreshold={0.4}
            ListFooterComponent={
              <ListPaginationFooter
                cargados={pagos.length}
                total={totalPagos}
                cargandoMas={cargandoMasPagos}
                tieneMas={tieneMasPagos}
              />
            }
            refreshControl={
              <RefreshControl
                refreshing={refrescando}
                onRefresh={recargarTodo}
                colors={[colors.brandInteractive]}
              />
            }
            ListEmptyComponent={
              <StateView
                estado="empty"
                titulo="Sin pagos registrados"
                mensaje="Presiona (+) para asentar el primer ingreso de caja en USD o VES."
              />
            }
            renderItem={({ item }) => {
              const nombre = `${item.representante_nombre || ''} ${item.representante_apellido || ''}`.trim();
              const esConfirmado = item.estado === 'confirmado';
              const montoOriginalTxt =
                item.moneda_recibida === 'VES'
                  ? `${formatearVes(item.monto_recibido)} (${formatearUsd(item.equivalente_usd)})`
                  : formatearUsd(item.equivalente_usd);
              const detalleMetodo = [
                ETIQUETAS_METODO_PAGO[item.metodo_pago] || item.metodo_pago,
                item.referencia ? `Ref. ${item.referencia}` : null,
                item.valor_tasa_aplicada ? `Tasa ${formatearTasa(item.valor_tasa_aplicada)}` : null,
              ]
                .filter(Boolean)
                .join(' · ');

              return (
                <DataCard
                  iniciales={item.moneda_recibida === 'VES' ? 'Bs' : '$'}
                  titulo={nombre || 'Representante'}
                  subtitulo={`${formatearFechaCorta(item.fecha_recepcion)} · ${item.total_imputaciones || 0} imputaciones`}
                  badgeEtiqueta={esConfirmado ? 'Confirmado' : 'Revertido'}
                  badgeVariante={esConfirmado ? 'exito' : 'peligro'}
                  datosClave={[
                    { id: 'monto', etiqueta: 'Ingreso', valor: montoOriginalTxt },
                    { id: 'metodo', etiqueta: 'Canal', valor: detalleMetodo },
                  ]}
                  acciones={[
                    {
                      id: 'recibo',
                      etiqueta: 'Ver recibo',
                      variante: 'primario',
                      icono: <Receipt size={15} strokeWidth={1.75} color={colors.brandInteractive} />,
                      onPress: () =>
                        setPagoDetalleState({
                          id: item.id,
                          recienRegistrado: false,
                          idempotente: false,
                        }),
                    },
                    {
                      id: 'estado-cuenta',
                      etiqueta: 'Estado cuenta',
                      variante: 'secundario',
                      icono: <FileText size={15} strokeWidth={1.75} color={colors.textPrimary} />,
                      onPress: () => setIdRepEstadoCuenta(item.id_representante),
                    },
                  ]}
                />
              );
            }}
          />
        )
      ) : cargandoSaldos ? (
        <StateView estado="loading" titulo="Cargando libro mayor..." />
      ) : (
        <FlatList
          data={saldosFiltrados}
          keyExtractor={(item) => String(item.id_representante)}
          contentContainerStyle={styles.listaContenido}
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={recargarTodo}
              colors={[colors.brandInteractive]}
            />
          }
          ListEmptyComponent={
            <StateView
              estado="empty"
              titulo="Sin saldos a favor activos"
              mensaje="Cuando un pago supere el total imputado, el excedente aparecerá acreditado aquí."
            />
          }
          renderItem={({ item }) => {
            const nombre = `${item.nombre || ''} ${item.apellido || ''}`.trim();
            return (
              <DataCard
                iniciales={(nombre.slice(0, 2) || 'SF').toUpperCase()}
                titulo={nombre}
                subtitulo={`${item.tipo_cedula}-${item.cedula} · ${item.telefono}`}
                badgeEtiqueta={formatearUsd(item.saldo_disponible_usd)}
                badgeVariante="exito"
                datosClave={[
                  { id: 'ult', etiqueta: 'Último mov.', valor: formatearFechaCorta(item.ultimo_movimiento_en) },
                ]}
                acciones={[
                  {
                    id: 'aplicar',
                    etiqueta: 'Ver ledger',
                    variante: 'primario',
                    icono: <Wallet size={15} strokeWidth={1.75} color={colors.brandInteractive} />,
                    onPress: () => setIdRepSaldoActivo(item.id_representante),
                  },
                  {
                    id: 'estado-cuenta',
                    etiqueta: 'Estado cuenta',
                    variante: 'secundario',
                    icono: <FileText size={15} strokeWidth={1.75} color={colors.textPrimary} />,
                    onPress: () => setIdRepEstadoCuenta(item.id_representante),
                  },
                ]}
              />
            );
          }}
        />
      )}

      {tabActiva === 'pagos' ? (
        <FloatingActionButton
          onPress={() => setModalPagoVisible(true)}
          accessibilityLabel="Registrar nuevo pago"
        />
      ) : null}

      <RegistrarPagoModal
        visible={modalPagoVisible}
        representantes={representantesQuery.data?.representantes || []}
        tasaVigente={tasaVigente}
        guardando={registrandoPago}
        onGuardar={manejarRegistrarPago}
        onCerrar={() => setModalPagoVisible(false)}
      />

      <PagoDetalleModal
        visible={Boolean(pagoDetalleState.id)}
        idPago={pagoDetalleState.id}
        recienRegistrado={pagoDetalleState.recienRegistrado}
        idempotente={pagoDetalleState.idempotente}
        onSolicitarReversion={(pago) => {
          setPagoDetalleState({ id: null, recienRegistrado: false, idempotente: false });
          setPagoARevertir(pago);
        }}
        onVerEstadoCuenta={(idRep) => {
          setPagoDetalleState({ id: null, recienRegistrado: false, idempotente: false });
          setIdRepEstadoCuenta(idRep);
        }}
        onVerSaldoFavor={(idRep) => {
          setPagoDetalleState({ id: null, recienRegistrado: false, idempotente: false });
          setIdRepSaldoActivo(idRep);
        }}
        onNotificar={mostrarToast}
        onCerrar={() =>
          setPagoDetalleState({ id: null, recienRegistrado: false, idempotente: false })
        }
      />

      <EstadoCuentaModal
        visible={Boolean(idRepEstadoCuenta)}
        idRepresentante={idRepEstadoCuenta}
        onVerSaldoFavor={(idRep) => {
          setIdRepEstadoCuenta(null);
          setIdRepSaldoActivo(idRep);
        }}
        onNotificar={mostrarToast}
        onCerrar={() => setIdRepEstadoCuenta(null)}
      />

      <MotivoAnulacionModal
        visible={Boolean(pagoARevertir)}
        titulo="Revertir pago contablemente"
        subtitulo={
          pagoARevertir
            ? `Se revertirán sus imputaciones (${formatearUsd(pagoARevertir.equivalente_usd)}), excedentes y descuentos de pronto-pago asociados.`
            : ''
        }
        textoConfirmar="Revertir pago"
        guardando={revirtiendoPago}
        onConfirmar={manejarRevertirPago}
        onCerrar={() => setPagoARevertir(null)}
      />

      <SaldoFavorModal
        visible={Boolean(idRepSaldoActivo)}
        idRepresentante={idRepSaldoActivo}
        aplicando={aplicandoSaldo}
        onAplicar={manejarAplicarSaldo}
        onCerrar={() => setIdRepSaldoActivo(null)}
      />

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
  barraTabs: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    padding: 3,
    gap: 4,
  },
  botonTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  listaContenido: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.base,
    paddingBottom: 170,
    gap: SPACING.md,
  },
});

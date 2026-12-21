import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { CalendarPlus } from 'lucide-react-native';
import { Button } from '../../../shared/components/Button';
import { DataCard } from '../../../shared/components/DataCard';
import { FloatingActionButton } from '../../../shared/components/FloatingActionButton';
import { ListPaginationFooter } from '../../../shared/components/ListPaginationFooter';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import { SPACING, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { atletaService } from '../../atletas/services/atletaService';
import { GenerarMensualidadesModal } from '../components/GenerarMensualidadesModal';
import { ObligacionDetalleModal } from '../components/ObligacionDetalleModal';
import { ObligacionFormModal } from '../components/ObligacionFormModal';
import { useObligaciones } from '../hooks/useFinanzas';
import {
  ETIQUETAS_CONCEPTO,
  ETIQUETAS_ESTADO_OBLIGACION,
  OPCIONES_CONCEPTO,
  VARIANTES_ESTADO_OBLIGACION,
  formatearFechaCorta,
  formatearUsd,
  formatearVes,
} from '../validators/finanzasValidator';

const FILTROS_ESTADO = [
  { valor: 'abiertas', etiqueta: 'Abiertas' },
  { valor: 'vencida', etiqueta: 'Vencidas' },
  { valor: 'parcial', etiqueta: 'Parciales' },
  { valor: 'pagada', etiqueta: 'Pagadas' },
  { valor: '', etiqueta: 'Todas' },
];

const OPCIONES_CONCEPTO_FILTRO = [
  { valor: '', etiqueta: 'Todos los conceptos' },
  ...OPCIONES_CONCEPTO,
];

export function ObligacionesScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('abiertas');
  const [conceptoFiltro, setConceptoFiltro] = useState('');

  const [modalCrearVisible, setModalCrearVisible] = useState(false);
  const [modalLoteVisible, setModalLoteVisible] = useState(false);
  const [idDetalleActivo, setIdDetalleActivo] = useState(null);
  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'exito' });

  const {
    obligaciones,
    total,
    cargando,
    refrescando,
    cargandoMas,
    tieneMas,
    cargarMas,
    error,
    recargar,
    crearObligacion,
    creandoObligacion,
    generarMensualidadesLote,
    generandoLote,
    aplicarAjuste,
    aplicandoAjuste,
  } = useObligaciones({
    estado: estadoFiltro || undefined,
    concepto: conceptoFiltro || undefined,
  });

  const jugadoresQuery = useQuery({
    queryKey: ['atletas', 'selector-obligaciones'],
    queryFn: () => atletaService.listarTodos(),
    enabled: modalCrearVisible,
    staleTime: 60 * 1000,
  });

  const mostrarToast = (mensaje, variante = 'exito') => {
    setToast({ visible: true, mensaje, variante });
  };

  const obligacionesFiltradas = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    if (!termino) {
      return obligaciones;
    }
    return obligaciones.filter((ob) => {
      const texto = `${ob.jugador_nombre || ''} ${ob.jugador_apellido || ''} ${ob.descripcion || ''} ${ob.concepto || ''}`.toLowerCase();
      return texto.includes(termino);
    });
  }, [obligaciones, busqueda]);

  const manejarCrearIndividual = async (payload) => {
    await crearObligacion(payload);
    setModalCrearVisible(false);
    mostrarToast('Obligación emitida.');
  };

  const manejarGenerarLote = async (payload) => {
    const res = await generarMensualidadesLote(payload);
    setModalLoteVisible(false);
    mostrarToast(
      `Lote procesado: ${res?.total_generadas ?? 0} generadas, ${res?.total_omitidas_existentes ?? 0} ya existían.`
    );
  };

  const manejarAplicarAjuste = async (datos) => {
    await aplicarAjuste(datos);
    mostrarToast('Ajuste aplicado.');
  };

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        titulo="Obligaciones"
        subtitulo="Cuentas por cobrar desde vista contable"
        onVolver={() => router.navigate('/(app)/finanzas')}
        accionDerecha={
          <Button
            titulo="Generar mes"
            variante="secundario"
            anchoCompleto={false}
            onPress={() => setModalLoteVisible(true)}
            iconoIzquierdo={
              <CalendarPlus size={15} strokeWidth={1.75} color={colors.textPrimary} />
            }
          />
        }
      />

      <SearchFilterBar
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        placeholder="Buscar por atleta o descripción..."
        filtros={FILTROS_ESTADO}
        filtroActivo={estadoFiltro}
        onCambiarFiltro={setEstadoFiltro}
        filtroExtra={
          <Select
            valor={conceptoFiltro}
            opciones={OPCIONES_CONCEPTO_FILTRO}
            onSeleccionar={setConceptoFiltro}
            tituloModal="Filtrar por concepto"
          />
        }
      />

      {cargando ? (
        <StateView estado="loading" titulo="Cargando obligaciones..." />
      ) : error ? (
        <StateView
          estado="error"
          titulo="No se pudieron cargar las obligaciones"
          mensaje={error?.message || 'Verifica tu conexión e intenta de nuevo.'}
          textoAccion="Reintentar"
          onAccion={recargar}
        />
      ) : (
        <FlatList
          data={obligacionesFiltradas}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listaContenido}
          onEndReached={() => {
            if (!cargandoMas && tieneMas) {
              cargarMas();
            }
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            <ListPaginationFooter
              cargados={obligaciones.length}
              total={total}
              cargandoMas={cargandoMas}
              tieneMas={tieneMas}
            />
          }
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={recargar}
              colors={[colors.brandInteractive]}
            />
          }
          ListEmptyComponent={
            <StateView
              estado="empty"
              titulo="Sin obligaciones en esta vista"
              mensaje="Usa 'Generar mes' para emitir mensualidades en lote o presiona (+) para un cargo individual."
            />
          }
          renderItem={({ item }) => {
            const nombre = `${item.jugador_nombre || ''} ${item.jugador_apellido || ''}`.trim();
            const conceptoTexto = ETIQUETAS_CONCEPTO[item.concepto] || item.concepto;
            const abierta = !['pagada', 'exonerada'].includes(item.estado);
            const valorSaldo = item.saldo_pendiente_ves
              ? `${formatearUsd(item.saldo_pendiente_usd)} (${formatearVes(item.saldo_pendiente_ves)})`
              : formatearUsd(item.saldo_pendiente_usd);

            const detalleSecundario =
              item.estado_pronto_pago === 'disponible' && item.monto_pronto_pago_usd
                ? `Pronto-pago ${formatearUsd(item.monto_pronto_pago_usd)} hasta ${formatearFechaCorta(item.fecha_limite_pronto_pago)}`
                : `Vence ${formatearFechaCorta(item.fecha_vencimiento)}`;

            return (
              <DataCard
                iniciales={(nombre.slice(0, 2) || 'OB').toUpperCase()}
                titulo={nombre || 'Atleta'}
                subtitulo={item.descripcion || conceptoTexto}
                badgeEtiqueta={ETIQUETAS_ESTADO_OBLIGACION[item.estado] || item.estado}
                badgeVariante={VARIANTES_ESTADO_OBLIGACION[item.estado] || 'neutro'}
                datosClave={[
                  { id: 'saldo', etiqueta: 'Pendiente', valor: valorSaldo },
                  { id: 'venc', etiqueta: 'Plazo', valor: detalleSecundario },
                ]}
                acciones={
                  abierta
                    ? [
                        {
                          id: 'detalle',
                          etiqueta: 'Detalle y ajuste',
                          variante: 'secundario',
                          onPress: () => setIdDetalleActivo(item.id),
                        },
                        {
                          id: 'cobrar',
                          etiqueta: 'Registrar pago',
                          variante: 'primario',
                          onPress: () => router.navigate('/(app)/cobros'),
                        },
                      ]
                    : [
                        {
                          id: 'detalle',
                          etiqueta: 'Ver desglose',
                          variante: 'primario',
                          onPress: () => setIdDetalleActivo(item.id),
                        },
                      ]
                }
              />
            );
          }}
        />
      )}

      <FloatingActionButton
        onPress={() => setModalCrearVisible(true)}
        accessibilityLabel="Emitir obligación individual"
      />

      <ObligacionFormModal
        visible={modalCrearVisible}
        jugadores={jugadoresQuery.data?.jugadores || []}
        guardando={creandoObligacion}
        onGuardar={manejarCrearIndividual}
        onCerrar={() => setModalCrearVisible(false)}
      />

      <GenerarMensualidadesModal
        visible={modalLoteVisible}
        guardando={generandoLote}
        onGenerar={manejarGenerarLote}
        onCerrar={() => setModalLoteVisible(false)}
      />

      <ObligacionDetalleModal
        visible={Boolean(idDetalleActivo)}
        idObligacion={idDetalleActivo}
        aplicandoAjuste={aplicandoAjuste}
        onAplicarAjuste={manejarAplicarAjuste}
        onCerrar={() => setIdDetalleActivo(null)}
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
  listaContenido: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.base,
    paddingBottom: 170,
    gap: SPACING.md,
  },
});

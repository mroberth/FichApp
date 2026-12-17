import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DataCard } from '../../../shared/components/DataCard';
import { FloatingActionButton } from '../../../shared/components/FloatingActionButton';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import { SPACING } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { GastoFormModal } from '../components/GastoFormModal';
import { MotivoAnulacionModal } from '../components/MotivoAnulacionModal';
import { useGastos } from '../hooks/useFinanzas';
import {
  ETIQUETAS_CATEGORIA_GASTO,
  ETIQUETAS_METODO_PAGO,
  OPCIONES_CATEGORIA_GASTO,
  formatearFechaCorta,
  formatearUsd,
  formatearVes,
} from '../validators/finanzasValidator';

const FILTROS_ESTADO = [
  { valor: 'activo', etiqueta: 'Activos' },
  { valor: 'anulado', etiqueta: 'Anulados' },
  { valor: '', etiqueta: 'Todos' },
];

const OPCIONES_CATEGORIA_FILTRO = [
  { valor: '', etiqueta: 'Todas las categorías' },
  ...OPCIONES_CATEGORIA_GASTO,
];

export function EgresosScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('activo');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [modalCrearVisible, setModalCrearVisible] = useState(false);
  const [gastoAAnular, setGastoAAnular] = useState(null);
  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'exito' });

  const {
    tasaVigente,
    gastos,
    cargando,
    refrescando,
    error,
    recargar,
    registrarGasto,
    registrandoGasto,
    anularGasto,
    anulandoGasto,
  } = useGastos({
    estado: estadoFiltro || undefined,
    categoria: categoriaFiltro || undefined,
  });

  const mostrarToast = (mensaje, variante = 'exito') => {
    setToast({ visible: true, mensaje, variante });
  };

  const gastosFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    if (!termino) {
      return gastos;
    }
    return gastos.filter((g) => {
      const texto = `${g.concepto || ''} ${g.beneficiario || ''} ${g.referencia || ''}`.toLowerCase();
      return texto.includes(termino);
    });
  }, [gastos, busqueda]);

  const manejarCrearGasto = async (payload) => {
    await registrarGasto(payload);
    setModalCrearVisible(false);
    mostrarToast('Egreso registrado.');
  };

  const manejarAnularGasto = async (motivoAnulacion) => {
    if (!gastoAAnular) {
      return;
    }
    await anularGasto({ idGasto: gastoAAnular.id, motivoAnulacion });
    setGastoAAnular(null);
    mostrarToast('Egreso anulado.');
  };

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        titulo="Egresos operativos"
        subtitulo="Gastos de academia USD / VES con trazabilidad"
        onVolver={() => router.navigate('/(app)/finanzas')}
      />

      <SearchFilterBar
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        placeholder="Buscar por concepto, proveedor o factura..."
        filtros={FILTROS_ESTADO}
        filtroActivo={estadoFiltro}
        onCambiarFiltro={setEstadoFiltro}
        filtroExtra={
          <Select
            valor={categoriaFiltro}
            opciones={OPCIONES_CATEGORIA_FILTRO}
            onSeleccionar={setCategoriaFiltro}
            tituloModal="Categoría de gasto"
          />
        }
      />

      {cargando ? (
        <StateView estado="loading" titulo="Cargando egresos..." />
      ) : error ? (
        <StateView
          estado="error"
          titulo="No se pudieron cargar los egresos"
          mensaje={error?.message || 'Verifica tu conexión e intenta de nuevo.'}
          textoAccion="Reintentar"
          onAccion={recargar}
        />
      ) : (
        <FlatList
          data={gastosFiltrados}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listaContenido}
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
              titulo="Sin egresos registrados"
              mensaje="Presiona (+) para registrar compras, nómina o logística de la academia."
            />
          }
          renderItem={({ item }) => {
            const activo = item.estado === 'activo';
            const montoTxt =
              item.moneda === 'VES'
                ? `${formatearVes(item.monto_original)} (${formatearUsd(item.equivalente_usd)})`
                : formatearUsd(item.equivalente_usd);

            return (
              <DataCard
                iniciales={item.moneda === 'VES' ? 'Bs' : '$'}
                titulo={item.concepto}
                subtitulo={`${ETIQUETAS_CATEGORIA_GASTO[item.categoria] || item.categoria} · ${formatearFechaCorta(item.fecha_gasto)}`}
                badgeEtiqueta={activo ? 'Activo' : 'Anulado'}
                badgeVariante={activo ? 'exito' : 'peligro'}
                datosClave={[
                  { id: 'monto', etiqueta: 'Monto', valor: montoTxt },
                  {
                    id: 'ben',
                    etiqueta: 'Detalle',
                    valor: item.beneficiario || ETIQUETAS_METODO_PAGO[item.metodo_pago] || item.metodo_pago,
                  },
                ]}
                acciones={
                  activo
                    ? [
                        {
                          id: 'anular',
                          etiqueta: 'Anular egreso',
                          variante: 'peligro',
                          onPress: () => setGastoAAnular(item),
                        },
                      ]
                    : []
                }
              />
            );
          }}
        />
      )}

      <FloatingActionButton
        onPress={() => setModalCrearVisible(true)}
        accessibilityLabel="Registrar egreso operativo"
      />

      <GastoFormModal
        visible={modalCrearVisible}
        tasaVigente={tasaVigente}
        guardando={registrandoGasto}
        onGuardar={manejarCrearGasto}
        onCerrar={() => setModalCrearVisible(false)}
      />

      <MotivoAnulacionModal
        visible={Boolean(gastoAAnular)}
        titulo="Anular egreso operativo"
        subtitulo={
          gastoAAnular
            ? `El gasto "${gastoAAnular.concepto}" pasará a estado anulado preservando su registro en auditoría.`
            : ''
        }
        textoConfirmar="Anular egreso"
        guardando={anulandoGasto}
        onConfirmar={manejarAnularGasto}
        onCerrar={() => setGastoAAnular(null)}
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

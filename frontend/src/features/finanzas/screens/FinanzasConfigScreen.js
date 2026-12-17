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
import { RefreshCw } from 'lucide-react-native';
import { Button } from '../../../shared/components/Button';
import { ConfirmBottomSheet } from '../../../shared/components/ConfirmBottomSheet';
import { DataCard } from '../../../shared/components/DataCard';
import { FloatingActionButton } from '../../../shared/components/FloatingActionButton';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import {
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { atletaService } from '../../atletas/services/atletaService';
import { ExcepcionFormModal } from '../components/ExcepcionFormModal';
import { PoliticaFormModal } from '../components/PoliticaFormModal';
import { TasaCambioFormModal } from '../components/TasaCambioFormModal';
import { useConfiguracionFinanciera } from '../hooks/useFinanzas';
import {
  esTasaSincronizadaHoy,
  formatearFechaCorta,
  formatearTasa,
  formatearUsd,
} from '../validators/finanzasValidator';

const TABS = [
  { id: 'tasas', etiqueta: 'Tasas BCV' },
  { id: 'politicas', etiqueta: 'Políticas' },
  { id: 'becas', etiqueta: 'Becas' },
];

const FILTROS_BECAS = [
  { valor: 'todas', etiqueta: 'Todas' },
  { valor: 'vigentes', etiqueta: 'Vigentes' },
  { valor: 'tarifa_reducida', etiqueta: 'Tarifa reducida' },
  { valor: 'exoneracion', etiqueta: 'Exoneración' },
];

export function FinanzasConfigScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();

  const [tabActiva, setTabActiva] = useState('tasas');
  const [busquedaBecas, setBusquedaBecas] = useState('');
  const [filtroBecas, setFiltroBecas] = useState('todas');

  const [modalTasaVisible, setModalTasaVisible] = useState(false);
  const [modalPoliticaVisible, setModalPoliticaVisible] = useState(false);
  const [politicaEditar, setPoliticaEditar] = useState(null);
  const [modalExcepcionVisible, setModalExcepcionVisible] = useState(false);
  const [excepcionFinalizar, setExcepcionFinalizar] = useState(null);
  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'exito' });

  useEffect(() => {
    if (params?.tab && TABS.some((t) => t.id === params.tab)) {
      setTabActiva(String(params.tab));
    }
  }, [params?.tab]);

  const {
    tasaVigente,
    tasas,
    politicas,
    excepciones,
    cargandoTasas,
    cargandoPoliticas,
    cargandoExcepciones,
    refrescando,
    recargarTodo,
    registrarTasaManual,
    registrandoTasa,
    sincronizarTasaBcv,
    sincronizandoBcv,
    crearPolitica,
    actualizarPolitica,
    actualizandoPolitica,
    crearExcepcion,
    creandoExcepcion,
    finalizarExcepcion,
    finalizandoExcepcion,
  } = useConfiguracionFinanciera();

  const jugadoresQuery = useQuery({
    queryKey: ['atletas', 'selector-becas'],
    queryFn: () => atletaService.listarTodos(),
    enabled: tabActiva === 'becas' || modalExcepcionVisible,
    staleTime: 60 * 1000,
  });

  const mostrarToast = (mensaje, variante = 'exito') => {
    setToast({ visible: true, mensaje, variante });
  };

  const excepcionesFiltradas = useMemo(() => {
    const termino = busquedaBecas.trim().toLowerCase();
    return excepciones.filter((item) => {
      if (filtroBecas === 'vigentes' && !item.esta_vigente) {
        return false;
      }
      if (
        (filtroBecas === 'tarifa_reducida' || filtroBecas === 'exoneracion') &&
        item.tipo_excepcion !== filtroBecas
      ) {
        return false;
      }
      if (!termino) {
        return true;
      }
      const texto = `${item.jugador_nombre || ''} ${item.jugador_apellido || ''} ${item.motivo || ''}`.toLowerCase();
      return texto.includes(termino);
    });
  }, [excepciones, busquedaBecas, filtroBecas]);

  const abrirAccionFab = () => {
    if (tabActiva === 'tasas') {
      setModalTasaVisible(true);
    } else if (tabActiva === 'politicas') {
      setPoliticaEditar(null);
      setModalPoliticaVisible(true);
    } else {
      setModalExcepcionVisible(true);
    }
  };

  const manejarSincronizarBcv = async () => {
    if (esTasaSincronizadaHoy(tasaVigente)) {
      mostrarToast(
        `La tasa BCV ya está actualizada hoy (${formatearTasa(tasaVigente.valor_tasa)}).`,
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
        mostrarToast(`Tasa BCV sincronizada: ${formatearTasa(nueva?.valor_tasa)}.`);
      }
    } catch (err) {
      mostrarToast(err?.message || 'Error consultando la API externa de BCV.', 'error');
    }
  };

  const manejarGuardarTasa = async (payload) => {
    await registrarTasaManual(payload);
    setModalTasaVisible(false);
    mostrarToast('Tasa BCV registrada.');
  };

  const manejarGuardarPolitica = async (payload) => {
    if (politicaEditar) {
      await actualizarPolitica({ id: politicaEditar.id, payload });
      mostrarToast('Política actualizada.');
    } else {
      await crearPolitica(payload);
      mostrarToast('Política creada.');
    }
    setModalPoliticaVisible(false);
    setPoliticaEditar(null);
  };

  const manejarGuardarExcepcion = async (payload) => {
    await crearExcepcion(payload);
    setModalExcepcionVisible(false);
    mostrarToast('Beca registrada.');
  };

  const confirmarFinalizarBeca = async () => {
    if (!excepcionFinalizar) {
      return;
    }
    try {
      await finalizarExcepcion({ id: excepcionFinalizar.id });
      setExcepcionFinalizar(null);
      mostrarToast('Vigencia de beca finalizada.');
    } catch (err) {
      setExcepcionFinalizar(null);
      mostrarToast(err?.message || 'No se pudo finalizar la beca.', 'error');
    }
  };

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        titulo="Configuración financiera"
        subtitulo="Tasa BCV, políticas mensuales y becas"
        onVolver={() => router.navigate('/(app)/finanzas')}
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

      {tabActiva === 'becas' ? (
        <SearchFilterBar
          busqueda={busquedaBecas}
          onCambiarBusqueda={setBusquedaBecas}
          placeholder="Buscar por atleta o motivo..."
          filtros={FILTROS_BECAS}
          filtroActivo={filtroBecas}
          onCambiarFiltro={setFiltroBecas}
        />
      ) : null}

      {tabActiva === 'tasas' ? (
        cargandoTasas ? (
          <StateView estado="loading" titulo="Cargando historial de tasas..." />
        ) : (
          <FlatList
            data={tasas}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listaContenido}
            refreshControl={
              <RefreshControl
                refreshing={refrescando}
                onRefresh={recargarTodo}
                colors={[colors.brandInteractive]}
              />
            }
            ListHeaderComponent={
              <View
                style={[
                  styles.bannerSync,
                  { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
                ]}
              >
                <View style={styles.bannerTextos}>
                  <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                    Tasa vigente USD / VES
                  </Text>
                  <Text style={[TYPOGRAPHY.h2, TABULAR_NUMS, { color: colors.textPrimary }]}>
                    {tasaVigente ? formatearTasa(tasaVigente.valor_tasa) : 'Sin tasa'}
                  </Text>
                </View>
                <Button
                  titulo={esTasaSincronizadaHoy(tasaVigente) ? 'BCV al día' : 'Sincronizar BCV'}
                  variante={esTasaSincronizadaHoy(tasaVigente) ? 'secundario' : 'primario'}
                  anchoCompleto={false}
                  cargando={sincronizandoBcv}
                  onPress={manejarSincronizarBcv}
                  iconoIzquierdo={
                    <RefreshCw
                      size={15}
                      strokeWidth={1.75}
                      color={
                        esTasaSincronizadaHoy(tasaVigente)
                          ? colors.textPrimary
                          : colors.textOnPrimary
                      }
                    />
                  }
                />
              </View>
            }
            ListEmptyComponent={
              <StateView
                estado="empty"
                titulo="Sin tasas registradas"
                mensaje="Sincroniza con BCV o presiona (+) para cargar una cotización manual."
              />
            }
            renderItem={({ item, index }) => (
              <DataCard
                iniciales="Bs"
                titulo={`1 USD = ${formatearTasa(item.valor_tasa)}`}
                subtitulo={`Fuente: ${item.fuente}`}
                badgeEtiqueta={index === 0 ? 'Vigente' : 'Histórica'}
                badgeVariante={index === 0 ? 'exito' : 'neutro'}
                datosClave={[
                  { id: 'vig', etiqueta: 'Vigencia', valor: formatearFechaCorta(item.vigente_desde) },
                  { id: 'usr', etiqueta: 'Registro', valor: item.usuario_registro_nombre || 'Sistema' },
                ]}
              />
            )}
          />
        )
      ) : null}

      {tabActiva === 'politicas' ? (
        cargandoPoliticas ? (
          <StateView estado="loading" titulo="Cargando políticas de cobranza..." />
        ) : (
          <FlatList
            data={politicas}
            keyExtractor={(item) => String(item.id)}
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
                titulo="Sin políticas de cobranza"
                mensaje="Presiona (+) para configurar la mensualidad y el pronto-pago del club."
              />
            }
            renderItem={({ item }) => {
              const hoy = new Date().toISOString().slice(0, 10);
              const vigente =
                item.vigente_desde <= hoy && (!item.vigente_hasta || item.vigente_hasta >= hoy);
              return (
                <DataCard
                  iniciales="PL"
                  titulo={item.nombre}
                  subtitulo={`Vence día ${item.dia_vencimiento_ordinario} · Desde ${formatearFechaCorta(item.vigente_desde)}`}
                  badgeEtiqueta={vigente ? 'Vigente' : 'Cerrada'}
                  badgeVariante={vigente ? 'exito' : 'neutro'}
                  datosClave={[
                    { id: 'ord', etiqueta: 'Ordinario', valor: formatearUsd(item.monto_ordinario_usd) },
                    {
                      id: 'pp',
                      etiqueta: 'Pronto-pago',
                      valor: item.aplica_pronto_pago
                        ? `${formatearUsd(item.monto_pronto_pago_usd)} (día ${item.dia_limite_pronto_pago})`
                        : 'No aplica',
                    },
                  ]}
                  acciones={[
                    {
                      id: 'editar',
                      etiqueta: 'Editar política',
                      variante: 'primario',
                      onPress: () => {
                        setPoliticaEditar(item);
                        setModalPoliticaVisible(true);
                      },
                    },
                  ]}
                />
              );
            }}
          />
        )
      ) : null}

      {tabActiva === 'becas' ? (
        cargandoExcepciones ? (
          <StateView estado="loading" titulo="Cargando becas y exoneraciones..." />
        ) : (
          <FlatList
            data={excepcionesFiltradas}
            keyExtractor={(item) => String(item.id)}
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
                titulo="Sin becas registradas"
                mensaje="Presiona (+) para asignar una tarifa reducida o exoneración a un atleta."
              />
            }
            renderItem={({ item }) => {
              const nombreAtleta = `${item.jugador_nombre || ''} ${item.jugador_apellido || ''}`.trim();
              const esExonerado = item.tipo_excepcion === 'exoneracion';
              return (
                <DataCard
                  iniciales={(nombreAtleta.slice(0, 2) || 'BC').toUpperCase()}
                  titulo={nombreAtleta || 'Atleta'}
                  subtitulo={item.motivo}
                  badgeEtiqueta={item.esta_vigente ? 'Vigente' : 'Finalizada'}
                  badgeVariante={item.esta_vigente ? 'exito' : 'neutro'}
                  onBadgePress={
                    item.esta_vigente ? () => setExcepcionFinalizar(item) : undefined
                  }
                  datosClave={[
                    {
                      id: 'tipo',
                      etiqueta: 'Beneficio',
                      valor: esExonerado
                        ? 'Exonerado ($0.00)'
                        : `${formatearUsd(item.monto_mensual_usd)} / mes`,
                    },
                    {
                      id: 'vig',
                      etiqueta: 'Vigencia',
                      valor: item.vigente_hasta
                        ? `${formatearFechaCorta(item.vigente_desde)} - ${formatearFechaCorta(item.vigente_hasta)}`
                        : `Desde ${formatearFechaCorta(item.vigente_desde)}`,
                    },
                  ]}
                  acciones={
                    item.esta_vigente
                      ? [
                          {
                            id: 'finalizar',
                            etiqueta: 'Finalizar vigencia',
                            variante: 'peligro',
                            onPress: () => setExcepcionFinalizar(item),
                          },
                        ]
                      : []
                  }
                />
              );
            }}
          />
        )
      ) : null}

      <FloatingActionButton
        onPress={abrirAccionFab}
        accessibilityLabel="Crear registro financiero"
      />

      <TasaCambioFormModal
        visible={modalTasaVisible}
        guardando={registrandoTasa}
        onGuardar={manejarGuardarTasa}
        onCerrar={() => setModalTasaVisible(false)}
      />

      <PoliticaFormModal
        visible={modalPoliticaVisible}
        politicaEditar={politicaEditar}
        guardando={actualizandoPolitica}
        onGuardar={manejarGuardarPolitica}
        onCerrar={() => {
          setModalPoliticaVisible(false);
          setPoliticaEditar(null);
        }}
      />

      <ExcepcionFormModal
        visible={modalExcepcionVisible}
        jugadores={jugadoresQuery.data?.jugadores || []}
        guardando={creandoExcepcion}
        onGuardar={manejarGuardarExcepcion}
        onCerrar={() => setModalExcepcionVisible(false)}
      />

      <ConfirmBottomSheet
        visible={Boolean(excepcionFinalizar)}
        titulo="Finalizar vigencia de beca"
        mensaje="La beca dejará de aplicarse en próximas mensualidades, preservando el historial ya emitido."
        textoConfirmar="Finalizar vigencia"
        textoCancelar="Cancelar"
        varianteConfirmar="peligro"
        cargando={finalizandoExcepcion}
        onConfirmar={confirmarFinalizarBeca}
        onCerrar={() => setExcepcionFinalizar(null)}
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
  bannerSync: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.base,
    marginBottom: SPACING.xs,
  },
  bannerTextos: {
    flex: 1,
    gap: 2,
  },
});

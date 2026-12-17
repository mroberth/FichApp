import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CalendarCheck, CheckCircle2, ClipboardCheck, Percent } from 'lucide-react-native';
import { DataCard } from '../../../shared/components/DataCard';
import { MetricCard } from '../../../shared/components/MetricCard';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { SPACING } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { formatearFechaVE } from '../../../shared/utils/dateFormatter';
import { DetalleSesionModal } from '../components/DetalleSesionModal';
import { useAsistenciaGlobal } from '../hooks/useAsistenciaGlobal';
import { asistenciaService } from '../services/asistenciaService';

export function AsistenciaGlobalScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const {
    equipos,
    sesiones,
    resumen,
    temporada,
    idEquipoFiltro,
    setIdEquipoFiltro,
    busqueda,
    setBusqueda,
    cargando,
    refrescando,
    error,
    recargar,
  } = useAsistenciaGlobal();

  const [detalleEstado, setDetalleEstado] = useState({
    visible: false,
    sesion: null,
    registros: [],
    cargando: false,
    error: null,
  });

  const opcionesEquipos = useMemo(
    () => [
      { valor: '', etiqueta: 'Todos los equipos', descripcion: 'Vista consolidada' },
      ...equipos.map((eq) => ({
        valor: String(eq.id),
        etiqueta: eq.nombre,
        descripcion: eq.categoria_nombre || '',
      })),
    ],
    [equipos]
  );

  const abrirDetalleSesion = async (sesion) => {
    setDetalleEstado({
      visible: true,
      sesion,
      registros: [],
      cargando: true,
      error: null,
    });

    try {
      const detalle = await asistenciaService.obtenerDetalleSesion(sesion.id);
      setDetalleEstado({
        visible: true,
        sesion: detalle.sesion || sesion,
        registros: detalle.registros || [],
        cargando: false,
        error: null,
      });
    } catch (err) {
      setDetalleEstado((prev) => ({
        ...prev,
        cargando: false,
        error: err,
      }));
    }
  };

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        titulo="Asistencia global"
        subtitulo={temporada ? temporada.nombre : 'Seguimiento consolidado de prácticas'}
        onVolver={() => router.navigate('/(app)/gestion')}
      />

      <SearchFilterBar
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        placeholder="Buscar por equipo, lugar o fecha..."
        filtroExtra={
          <Select
            valor={idEquipoFiltro}
            opciones={opcionesEquipos}
            onSeleccionar={setIdEquipoFiltro}
            placeholder="Todos los equipos"
            tituloModal="Filtrar por equipo"
          />
        }
      />

      {cargando ? (
        <StateView estado="loading" titulo="Cargando sesiones de asistencia..." />
      ) : error ? (
        <StateView
          estado="error"
          titulo="No se pudo cargar la asistencia"
          mensaje={error?.message || 'Verifica tu conexión e intenta de nuevo.'}
          textoAccion="Reintentar"
          onAccion={recargar}
        />
      ) : (
        <FlatList
          data={sesiones}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.lista}
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={recargar}
              colors={[colors.brandInteractive]}
            />
          }
          ListHeaderComponent={
            <View style={styles.bloqueKpis}>
              <View style={styles.filaKpi}>
                <MetricCard
                  etiqueta="Sesiones"
                  valor={String(resumen.total_sesiones ?? 0)}
                  subtitulo={`${resumen.total_registros ?? 0} registros`}
                  icono={
                    <CalendarCheck
                      size={16}
                      strokeWidth={1.75}
                      color={colors.brandInteractive}
                    />
                  }
                />
                <MetricCard
                  etiqueta="Asistencia"
                  valor={`${resumen.porcentaje_asistencia ?? 0}%`}
                  subtitulo={`${resumen.total_asistio ?? 0} presentes`}
                  icono={
                    <Percent
                      size={16}
                      strokeWidth={1.75}
                      color={colors.success}
                    />
                  }
                />
              </View>
            </View>
          }
          ListEmptyComponent={
            <StateView
              estado="empty"
              titulo="Sin sesiones registradas"
              mensaje="Cuando los entrenadores sincronicen sus pases de lista, aparecerán aquí."
              icono={
                <ClipboardCheck
                  size={24}
                  strokeWidth={1.75}
                  color={colors.brandInteractive}
                />
              }
            />
          }
          renderItem={({ item }) => {
            const total = Number(item.total_registros || 0);
            const presentes = Number(item.total_asistio || 0);
            const pct = total > 0 ? Math.round((presentes / total) * 100) : 0;

            return (
              <DataCard
                titulo={item.equipo_nombre || 'Equipo'}
                subtitulo={[
                  formatearFechaVE(item.fecha),
                  item.categoria_nombre,
                  item.lugar || null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                badgeEtiqueta={`${pct}% asist.`}
                badgeVariante={pct >= 75 ? 'exito' : pct >= 50 ? 'advertencia' : 'peligro'}
                datosClave={[
                  {
                    id: 'presentes',
                    etiqueta: 'Presentes',
                    valor: `${presentes}/${total}`,
                  },
                  {
                    id: 'ausentes',
                    etiqueta: 'Faltas / Justif.',
                    valor: `${item.total_no_asistio ?? 0} / ${item.total_justificado ?? 0}`,
                  },
                ]}
                acciones={[
                  {
                    id: 'ver',
                    etiqueta: 'Ver pase de lista',
                    variante: 'primario',
                    icono: (
                      <CheckCircle2
                        size={15}
                        strokeWidth={1.75}
                        color={colors.textOnPrimary}
                      />
                    ),
                    onPress: () => abrirDetalleSesion(item),
                  },
                ]}
              />
            );
          }}
        />
      )}

      <DetalleSesionModal
        visible={detalleEstado.visible}
        sesion={detalleEstado.sesion}
        registros={detalleEstado.registros}
        cargando={detalleEstado.cargando}
        error={detalleEstado.error}
        onCerrar={() => setDetalleEstado((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
  },
  lista: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: 130,
    gap: SPACING.md,
  },
  bloqueKpis: {
    marginBottom: SPACING.xs,
  },
  filaKpi: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
});

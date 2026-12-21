import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DataCard } from '../../../shared/components/DataCard';
import { ListPaginationFooter } from '../../../shared/components/ListPaginationFooter';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { SPACING } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { AuditoriaDetalleModal } from '../components/AuditoriaDetalleModal';
import { useAuditoria } from '../hooks/useAuditoria';
import {
  construirResumenTarjeta,
  formatearAccionLegible,
  formatearEntidadLegible,
  formatearFechaHoraAuditoria,
  obtenerCategoriaEntidad,
  obtenerInicialesResponsable,
  obtenerNombreResponsable,
  obtenerVarianteBadgeAccion,
} from '../validators/auditoriaFormatter';

const FILTROS_DOMINIO = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'finanzas', etiqueta: 'Finanzas' },
  { valor: 'deportivo', etiqueta: 'Deportivo' },
  { valor: 'seguridad', etiqueta: 'Seguridad' },
];

export function AuditoriaScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const [busqueda, setBusqueda] = useState('');
  const [dominioFiltro, setDominioFiltro] = useState('todos');
  const [entidadFiltro, setEntidadFiltro] = useState('');
  const [registroDetalle, setRegistroDetalle] = useState(null);

  const {
    registros,
    total,
    entidadesDisponibles,
    cargando,
    refrescando,
    cargandoMas,
    tieneMas,
    cargarMas,
    error,
    recargar,
  } = useAuditoria({
    tipoEntidad: entidadFiltro || undefined,
    limite: 30,
  });

  const opcionesEntidad = useMemo(() => {
    const base = [{ valor: '', etiqueta: 'Todas las secciones' }];
    return base.concat(
      entidadesDisponibles.map((ent) => ({
        valor: ent,
        etiqueta: formatearEntidadLegible(ent),
      }))
    );
  }, [entidadesDisponibles]);

  const registrosFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    return registros.filter((item) => {
      if (
        dominioFiltro !== 'todos' &&
        obtenerCategoriaEntidad(item.tipo_entidad) !== dominioFiltro
      ) {
        return false;
      }

      if (!termino) {
        return true;
      }

      const usuario = obtenerNombreResponsable(item).toLowerCase();
      const titulo = formatearAccionLegible(item.accion).toLowerCase();
      const entidad = formatearEntidadLegible(item.tipo_entidad).toLowerCase();
      const resumen = construirResumenTarjeta(item).toLowerCase();

      return (
        usuario.includes(termino) ||
        titulo.includes(termino) ||
        entidad.includes(termino) ||
        resumen.includes(termino)
      );
    });
  }, [registros, dominioFiltro, busqueda]);

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        titulo="Bitácora de actividad"
        subtitulo={`${total} movimientos registrados`}
        onVolver={() => router.navigate('/(app)/gestion')}
      />

      <SearchFilterBar
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        placeholder="Buscar por acción, persona o detalle..."
        filtros={FILTROS_DOMINIO}
        filtroActivo={dominioFiltro}
        onCambiarFiltro={setDominioFiltro}
        filtroExtra={
          <Select
            valor={entidadFiltro}
            opciones={opcionesEntidad}
            onSeleccionar={setEntidadFiltro}
            tituloModal="Filtrar por sección"
          />
        }
      />

      {cargando ? (
        <StateView estado="loading" titulo="Cargando historial de movimientos..." />
      ) : error ? (
        <StateView
          estado="error"
          titulo="No se pudo cargar la bitácora"
          mensaje={error?.message || 'Verifica tu conexión e intenta de nuevo.'}
          textoAccion="Reintentar"
          onAccion={recargar}
        />
      ) : (
        <FlatList
          data={registrosFiltrados}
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
              cargados={registros.length}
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
              titulo="Sin movimientos en esta vista"
              mensaje="Las acciones importantes realizadas en la academia aparecerán aquí ordenadas por fecha."
            />
          }
          renderItem={({ item }) => {
            const badge = obtenerVarianteBadgeAccion(item.accion);
            const responsable = obtenerNombreResponsable(item);
            const inicialesUsuario = obtenerInicialesResponsable(item);
            const resumen = construirResumenTarjeta(item);

            return (
              <DataCard
                iniciales={inicialesUsuario}
                titulo={formatearAccionLegible(item.accion)}
                subtitulo={`Por ${responsable}`}
                badgeEtiqueta={badge.etiqueta}
                badgeVariante={badge.variante}
                datosClave={[
                  { id: 'fecha', etiqueta: 'Fecha', valor: formatearFechaHoraAuditoria(item.creado_en) },
                  { id: 'resumen', etiqueta: 'Detalle', valor: resumen },
                ]}
                acciones={[
                  {
                    id: 'detalle',
                    etiqueta: 'Ver detalle',
                    variante: 'primario',
                    onPress: () => setRegistroDetalle(item),
                  },
                ]}
              />
            );
          }}
        />
      )}

      <AuditoriaDetalleModal
        visible={Boolean(registroDetalle)}
        registro={registroDetalle}
        onCerrar={() => setRegistroDetalle(null)}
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
    paddingBottom: 120,
    gap: SPACING.md,
  },
});

import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DataCard } from '../../../shared/components/DataCard';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { SPACING } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { AuditoriaDetalleModal } from '../components/AuditoriaDetalleModal';
import { useAuditoria } from '../hooks/useAuditoria';
import {
  formatearAccionLegible,
  formatearEntidadLegible,
  formatearFechaHoraAuditoria,
  obtenerCategoriaEntidad,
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
    error,
    recargar,
  } = useAuditoria({
    tipoEntidad: entidadFiltro || undefined,
    limite: 80,
  });

  const opcionesEntidad = useMemo(() => {
    const base = [{ valor: '', etiqueta: 'Todas las entidades' }];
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

      const usuario = `${item.usuario_nombre || ''} ${item.usuario_apellido || ''} ${item.nombre_usuario || ''}`.toLowerCase();
      const meta = JSON.stringify(item.metadatos || {}).toLowerCase();
      const accion = String(item.accion || '').toLowerCase();
      const entidad = formatearEntidadLegible(item.tipo_entidad).toLowerCase();

      return (
        usuario.includes(termino) ||
        accion.includes(termino) ||
        entidad.includes(termino) ||
        meta.includes(termino)
      );
    });
  }, [registros, dominioFiltro, busqueda]);

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        titulo="Bitácora de auditoría"
        subtitulo={`${total} eventos inmutables registrados`}
        onVolver={() => router.navigate('/(app)/gestion')}
      />

      <SearchFilterBar
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        placeholder="Buscar por acción, usuario o detalle..."
        filtros={FILTROS_DOMINIO}
        filtroActivo={dominioFiltro}
        onCambiarFiltro={setDominioFiltro}
        filtroExtra={
          <Select
            valor={entidadFiltro}
            opciones={opcionesEntidad}
            onSeleccionar={setEntidadFiltro}
            tituloModal="Filtrar por entidad"
          />
        }
      />

      {cargando ? (
        <StateView estado="loading" titulo="Cargando bitácora de auditoría..." />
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
              titulo="Sin registros en esta vista"
              mensaje="Las operaciones críticas de seguridad, deporte y finanzas aparecerán aquí cronológicamente."
            />
          }
          renderItem={({ item }) => {
            const badge = obtenerVarianteBadgeAccion(item.accion);
            const usuario =
              [item.usuario_nombre, item.usuario_apellido].filter(Boolean).join(' ') ||
              item.nombre_usuario ||
              'Sistema';
            const entidadTexto = formatearEntidadLegible(item.tipo_entidad);
            const iniciales = entidadTexto.slice(0, 2).toUpperCase();

            return (
              <DataCard
                iniciales={iniciales}
                titulo={formatearAccionLegible(item.accion)}
                subtitulo={`${usuario} · ${formatearFechaHoraAuditoria(item.creado_en)}`}
                badgeEtiqueta={badge.etiqueta}
                badgeVariante={badge.variante}
                datosClave={[
                  { id: 'ent', etiqueta: 'Entidad', valor: entidadTexto },
                  {
                    id: 'id',
                    etiqueta: 'Ref.',
                    valor: String(item.id_entidad || '').slice(0, 8),
                  },
                ]}
                acciones={[
                  {
                    id: 'detalle',
                    etiqueta: 'Ver metadatos',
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

import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { DataCard } from '../../../shared/components/DataCard';
import { ListPaginationFooter } from '../../../shared/components/ListPaginationFooter';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { SPACING } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { AuditoriaDetalleModal } from '../../auditoria/components/AuditoriaDetalleModal';
import {
  construirResumenTarjeta,
  formatearAccionLegible,
  formatearEntidadLegible,
  formatearFechaHoraAuditoria,
  obtenerCategoriaEntidad,
  obtenerInicialesResponsable,
  obtenerNombreResponsable,
  obtenerVarianteBadgeAccion,
} from '../../auditoria/validators/auditoriaFormatter';
import { useAuditoriaGlobal } from '../hooks/useBackoffice';

const FILTROS_DOMINIO = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'seguridad', etiqueta: 'Seguridad' },
  { valor: 'finanzas', etiqueta: 'Finanzas' },
  { valor: 'deportivo', etiqueta: 'Deportivo' },
];

export function AuditoriaGlobalScreen() {
  const { colors } = useTheme();

  const [busqueda, setBusqueda] = useState('');
  const [dominioFiltro, setDominioFiltro] = useState('todos');
  const [academiaFiltro, setAcademiaFiltro] = useState('');
  const [registroDetalle, setRegistroDetalle] = useState(null);

  const {
    registros,
    total,
    academias,
    cargando,
    refrescando,
    cargandoMas,
    tieneMas,
    cargarMas,
    error,
    recargar,
  } = useAuditoriaGlobal({
    idAcademia: academiaFiltro || undefined,
    limite: 30,
  });

  const opcionesAcademia = useMemo(() => {
    const base = [{ valor: '', etiqueta: 'Todas', descripcion: 'Todas las academias' }];
    return base.concat(
      academias.map((ac) => ({
        valor: ac.id,
        etiqueta: ac.nombre,
        descripcion: ac.documento_fiscal || ac.estado,
      }))
    );
  }, [academias]);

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
      const academia = String(item.academia_nombre || '').toLowerCase();
      const resumen = construirResumenTarjeta(item).toLowerCase();

      return (
        usuario.includes(termino) ||
        titulo.includes(termino) ||
        entidad.includes(termino) ||
        academia.includes(termino) ||
        resumen.includes(termino)
      );
    });
  }, [registros, dominioFiltro, busqueda]);

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        indicadorMarca
        titulo="Auditoría global"
        subtitulo={`${total} movimientos registrados en la plataforma`}
      />

      <SearchFilterBar
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        placeholder="Buscar por academia, acción o persona..."
        filtros={FILTROS_DOMINIO}
        filtroActivo={dominioFiltro}
        onCambiarFiltro={setDominioFiltro}
        filtroExtra={
          <Select
            valor={academiaFiltro}
            opciones={opcionesAcademia}
            onSeleccionar={setAcademiaFiltro}
            tituloModal="Filtrar por academia"
            buscable
            placeholderBusqueda="Buscar academia..."
          />
        }
      />

      {cargando ? (
        <StateView estado="loading" titulo="Cargando auditoría global..." />
      ) : error ? (
        <StateView
          estado="error"
          titulo="No se pudo cargar la bitácora global"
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
              mensaje="Las operaciones registradas en las academias aparecerán aquí ordenadas por fecha."
            />
          }
          renderItem={({ item }) => {
            const badge = obtenerVarianteBadgeAccion(item.accion);
            const responsable = obtenerNombreResponsable(item);
            const inicialesUsuario = obtenerInicialesResponsable(item);
            const academiaNombre = item.academia_nombre || 'Plataforma global';
            const resumen = construirResumenTarjeta(item);

            return (
              <DataCard
                iniciales={inicialesUsuario}
                titulo={formatearAccionLegible(item.accion)}
                subtitulo={`${academiaNombre} · ${responsable}`}
                badgeEtiqueta={badge.etiqueta}
                badgeVariante={badge.variante}
                datosClave={[
                  {
                    id: 'fecha',
                    etiqueta: 'Fecha',
                    valor: formatearFechaHoraAuditoria(item.creado_en),
                  },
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

import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Edit3, ShieldCheck } from 'lucide-react-native';
import { DataCard } from '../../../shared/components/DataCard';
import { FloatingActionButton } from '../../../shared/components/FloatingActionButton';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import { SPACING } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { AcademiaFormModal } from '../components/AcademiaFormModal';
import { CambiarEstadoAcademiaModal } from '../components/CambiarEstadoAcademiaModal';
import { useAcademiasBackoffice } from '../hooks/useBackoffice';
import {
  BADGE_ESTADO_ACADEMIA,
  obtenerInicialesAcademia,
} from '../validators/backofficeValidator';

const FILTROS_ESTADO = [
  { valor: 'todas', etiqueta: 'Todas' },
  { valor: 'activo', etiqueta: 'Activas' },
  { valor: 'suspendido', etiqueta: 'Suspendidas' },
  { valor: 'inactivo', etiqueta: 'Inactivas' },
];

export function AcademiasScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();

  const {
    academias,
    cargando,
    refrescando,
    error,
    recargar,
    crearAcademia,
    creando,
    actualizarAcademia,
    actualizando,
    cambiarEstadoAcademia,
    cambiandoEstado,
  } = useAcademiasBackoffice();

  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('todas');
  const [modalFormVisible, setModalFormVisible] = useState(false);
  const [academiaEditando, setAcademiaEditando] = useState(null);
  const [academiaEstado, setAcademiaEstado] = useState(null);
  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'exito' });

  useEffect(() => {
    if (params?.accion === 'nuevo') {
      setAcademiaEditando(null);
      setModalFormVisible(true);
    }
  }, [params?.accion, params?.ts]);

  const mostrarToast = (mensaje, variante = 'exito') => {
    setToast({ visible: true, mensaje, variante });
  };

  const academiasFiltradas = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    return academias.filter((item) => {
      if (estadoFiltro !== 'todas' && item.estado !== estadoFiltro) {
        return false;
      }
      if (!termino) {
        return true;
      }
      return (
        String(item.nombre || '').toLowerCase().includes(termino) ||
        String(item.documento_fiscal || '').toLowerCase().includes(termino) ||
        String(item.correo || '').toLowerCase().includes(termino)
      );
    });
  }, [academias, estadoFiltro, busqueda]);

  const abrirCrear = () => {
    setAcademiaEditando(null);
    setModalFormVisible(true);
  };

  const abrirEditar = (item) => {
    setAcademiaEditando(item);
    setModalFormVisible(true);
  };

  const manejarGuardarAcademia = async (payload) => {
    if (academiaEditando?.id) {
      await actualizarAcademia({ id: academiaEditando.id, payload });
      setModalFormVisible(false);
      mostrarToast('Academia actualizada correctamente.');
    } else {
      const creada = await crearAcademia(payload);
      setModalFormVisible(false);
      mostrarToast(
        creada?.administrador_inicial
          ? 'Academia y administrador inicial creados.'
          : 'Academia creada correctamente.'
      );
    }
  };

  const manejarCambioEstado = async (payload) => {
    if (!academiaEstado?.id) {
      return;
    }
    const res = await cambiarEstadoAcademia({ id: academiaEstado.id, payload });
    setAcademiaEstado(null);
    const revocadas = Number(res?.sesiones_revocadas ?? 0);
    mostrarToast(
      revocadas > 0
        ? `Estado actualizado. Se cerraron ${revocadas} sesión(es) activa(s).`
        : 'Estado de academia actualizado.'
    );
  };

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        indicadorMarca
        titulo="Academias"
        subtitulo={`${academias.length} clubes registrados en la plataforma`}
      />

      <SearchFilterBar
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        placeholder="Buscar por nombre, RIF o correo..."
        filtros={FILTROS_ESTADO}
        filtroActivo={estadoFiltro}
        onCambiarFiltro={setEstadoFiltro}
      />

      {cargando ? (
        <StateView estado="loading" titulo="Cargando academias..." />
      ) : error ? (
        <StateView
          estado="error"
          titulo="No se pudieron cargar las academias"
          mensaje={error?.message || 'Verifica tu conexión e intenta de nuevo.'}
          textoAccion="Reintentar"
          onAccion={recargar}
        />
      ) : (
        <FlatList
          data={academiasFiltradas}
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
              titulo="Sin academias en esta vista"
              mensaje="Presiona (+) para registrar una nueva academia y su administrador inicial."
            />
          }
          renderItem={({ item }) => {
            const badge = BADGE_ESTADO_ACADEMIA[item.estado] || {
              etiqueta: item.estado,
              variante: 'neutro',
            };
            const subtitulo = item.documento_fiscal
              ? `${item.documento_fiscal} · ${item.zona_horaria || 'America/Caracas'}`
              : item.zona_horaria || 'America/Caracas';

            return (
              <DataCard
                iniciales={obtenerInicialesAcademia(item.nombre)}
                titulo={item.nombre}
                subtitulo={subtitulo}
                badgeEtiqueta={badge.etiqueta}
                badgeVariante={badge.variante}
                onBadgePress={() => setAcademiaEstado(item)}
                datosClave={[
                  {
                    id: 'admins',
                    etiqueta: 'Administradores',
                    valor: `${item.administradores_activos} activos de ${item.total_administradores}`,
                  },
                  {
                    id: 'operacion',
                    etiqueta: 'Actividad',
                    valor: `${item.total_jugadores_activos} atletas · ${item.total_equipos_activos} equipos`,
                  },
                ]}
                acciones={[
                  {
                    id: 'admins',
                    etiqueta: 'Admins',
                    variante: 'primario',
                    icono: (
                      <ShieldCheck
                        size={16}
                        strokeWidth={1.75}
                        color={colors.brandInteractive}
                      />
                    ),
                    onPress: () =>
                      router.navigate({
                        pathname: '/(app)/academia-detalle',
                        params: { id: item.id },
                      }),
                  },
                  {
                    id: 'editar',
                    etiqueta: 'Editar',
                    variante: 'secundario',
                    icono: (
                      <Edit3 size={16} strokeWidth={1.75} color={colors.textPrimary} />
                    ),
                    onPress: () => abrirEditar(item),
                  },
                ]}
              />
            );
          }}
        />
      )}

      <FloatingActionButton
        onPress={abrirCrear}
        accessibilityLabel="Registrar nueva academia"
      />

      <AcademiaFormModal
        visible={modalFormVisible}
        academia={academiaEditando}
        guardando={creando || actualizando}
        onGuardar={manejarGuardarAcademia}
        onCerrar={() => setModalFormVisible(false)}
      />

      <CambiarEstadoAcademiaModal
        visible={Boolean(academiaEstado)}
        academia={academiaEstado}
        guardando={cambiandoEstado}
        onConfirmar={manejarCambioEstado}
        onCerrar={() => setAcademiaEstado(null)}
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

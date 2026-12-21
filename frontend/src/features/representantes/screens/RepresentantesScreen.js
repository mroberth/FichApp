import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Edit3, Link2, Phone, UserCheck, Users } from 'lucide-react-native';
import { ConfirmBottomSheet } from '../../../shared/components/ConfirmBottomSheet';
import { DataCard } from '../../../shared/components/DataCard';
import { FloatingActionButton } from '../../../shared/components/FloatingActionButton';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import { SPACING } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { EstadoCuentaModal } from '../../finanzas/components/EstadoCuentaModal';
import { RepresentanteFormModal } from '../components/RepresentanteFormModal';
import { VinculosFamiliaresModal } from '../components/VinculosFamiliaresModal';
import { useRepresentantes } from '../hooks/useRepresentantes';
import { BADGE_ESTADO_REPRESENTANTE } from '../validators/representanteValidator';

const FILTROS_VINCULOS = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'con_atletas', etiqueta: 'Con atletas' },
  { valor: 'sin_atletas', etiqueta: 'Sin atletas' },
];

const OPCIONES_ESTADO = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'activo', etiqueta: 'Activos' },
  { valor: 'inactivo', etiqueta: 'Inactivos' },
];

export function RepresentantesScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const {
    esAdmin,
    representantes,
    totalRepresentantes,
    representantesFiltrados,
    busqueda,
    setBusqueda,
    filtroVinculos,
    setFiltroVinculos,
    filtroEstado,
    setFiltroEstado,
    cargando,
    refrescando,
    error,
    recargar,
    crearRepresentante,
    actualizarRepresentante,
    cambiarEstadoRepresentante,
    vincularAtleta,
    actualizarVinculo,
    desvincularAtleta,
    guardando,
    cambiandoEstado,
    guardandoVinculo,
    desvinculando,
  } = useRepresentantes();

  const [modalFormVisible, setModalFormVisible] = useState(false);
  const [representanteEditar, setRepresentanteEditar] = useState(null);
  const [representanteFamilia, setRepresentanteFamilia] = useState(null);
  const [idRepEstadoCuenta, setIdRepEstadoCuenta] = useState(null);
  const [confirmacionEstado, setConfirmacionEstado] = useState(null);
  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'info' });

  const mostrarToast = (mensaje, variante = 'success') => {
    setToast({ visible: true, mensaje, variante });
  };

  if (!esAdmin) {
    return (
      <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
        <ScreenHeader
          variante="compact"
          titulo="Representantes y familias"
          onVolver={() => router.navigate('/(app)/deportivo')}
        />
        <View style={styles.estadoCentrado}>
          <StateView
            estado="error"
            titulo="Acceso restringido"
            mensaje="Solo los administradores pueden gestionar representantes y vínculos familiares."
            textoAccion="Volver a Planteles"
            onAccion={() => router.navigate('/(app)/deportivo')}
          />
        </View>
      </View>
    );
  }

  const abrirCrear = () => {
    setRepresentanteEditar(null);
    setModalFormVisible(true);
  };

  const abrirEditar = (item) => {
    setRepresentanteEditar(item);
    setModalFormVisible(true);
  };

  const manejarGuardarRepresentante = async (payload) => {
    if (representanteEditar) {
      await actualizarRepresentante({ id: representanteEditar.id, payload });
      setModalFormVisible(false);
      mostrarToast('Cambios guardados', 'success');
    } else {
      await crearRepresentante(payload);
      setModalFormVisible(false);
      mostrarToast('Representante guardado', 'success');
    }
  };

  const solicitarCambioEstado = (item) => {
    const nuevoEstado = item.estado === 'activo' ? 'inactivo' : 'activo';
    setConfirmacionEstado({ item, nuevoEstado });
  };

  const confirmarCambioEstado = async () => {
    if (!confirmacionEstado) {
      return;
    }

    const { item, nuevoEstado } = confirmacionEstado;
    try {
      await cambiarEstadoRepresentante({ id: item.id, estado: nuevoEstado });
      setConfirmacionEstado(null);
      mostrarToast(
        nuevoEstado === 'activo' ? 'Representante activado' : 'Representante desactivado',
        'success'
      );
    } catch (err) {
      setConfirmacionEstado(null);
      mostrarToast(
        err?.mensaje || err?.message || 'No se pudo actualizar el estado del representante.',
        'error'
      );
    }
  };

  const manejarVincular = async (datos) => {
    await vincularAtleta(datos);
    mostrarToast('Atleta vinculado al representante', 'success');
  };

  const manejarActualizarVinculo = async (datos) => {
    await actualizarVinculo(datos);
    mostrarToast('Vínculo familiar actualizado', 'success');
  };

  const manejarDesvincular = async (datos) => {
    await desvincularAtleta(datos);
    mostrarToast('Atleta desvinculado', 'success');
  };

  const renderizarTarjeta = ({ item }) => {
    const iniciales = `${(item.nombre || 'R')[0] || ''}${(item.apellido || '')[0] || ''}`.toUpperCase();
    const estadoCfg = BADGE_ESTADO_REPRESENTANTE[item.estado] || BADGE_ESTADO_REPRESENTANTE.inactivo;
    const totalAtletas = Number(item.total_jugadores ?? 0);
    const textoAtletas =
      totalAtletas === 0
        ? 'Sin atletas vinculados'
        : `${totalAtletas} ${totalAtletas === 1 ? 'atleta vinculado' : 'atletas vinculados'}`;

    return (
      <DataCard
        iniciales={iniciales}
        titulo={`${item.nombre} ${item.apellido}`}
        subtitulo={`${item.tipo_cedula}-${item.cedula}`}
        badgeEtiqueta={estadoCfg.etiqueta}
        badgeVariante={estadoCfg.variante}
        onBadgePress={() => solicitarCambioEstado(item)}
        datosClave={[
          {
            id: 'telefono',
            icono: <Phone size={14} strokeWidth={1.75} color={colors.textMuted} />,
            etiqueta: 'Teléfono',
            valor: item.telefono || 'Sin teléfono',
          },
          {
            id: 'atletas',
            icono: (
              <Users
                size={14}
                strokeWidth={1.75}
                color={totalAtletas > 0 ? colors.brandInteractive : colors.textMuted}
              />
            ),
            etiqueta: 'Familia',
            valor: textoAtletas,
          },
        ]}
        acciones={[
          {
            id: 'familiares',
            etiqueta: 'Familiares',
            variante: 'primario',
            icono: <Link2 size={15} strokeWidth={1.75} color={colors.brandInteractive} />,
            onPress: () => setRepresentanteFamilia(item),
          },
          {
            id: 'editar',
            etiqueta: 'Editar',
            variante: 'secundario',
            icono: <Edit3 size={15} strokeWidth={1.75} color={colors.textPrimary} />,
            onPress: () => abrirEditar(item),
          },
        ]}
      />
    );
  };

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        titulo="Representantes y familias"
        subtitulo={`${representantesFiltrados.length} de ${totalRepresentantes} registrados`}
        onVolver={() => router.navigate('/(app)/deportivo')}
      />

      <SearchFilterBar
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        placeholder="Buscar por nombre, cédula o teléfono"
        filtros={FILTROS_VINCULOS}
        filtroActivo={filtroVinculos}
        onCambiarFiltro={setFiltroVinculos}
        filtroExtra={
          <Select
            valor={filtroEstado}
            opciones={OPCIONES_ESTADO}
            onSeleccionar={setFiltroEstado}
            tituloModal="Filtrar por estado"
          />
        }
      />

      {cargando ? (
        <View style={styles.estadoCentrado}>
          <StateView estado="loading" titulo="Cargando representantes..." />
        </View>
      ) : error ? (
        <View style={styles.estadoCentrado}>
          <StateView
            estado="error"
            titulo="No se pudieron cargar los representantes"
            mensaje={error?.mensaje || error?.message || 'Verifica tu conexión e intenta de nuevo.'}
            textoAccion="Reintentar"
            onAccion={recargar}
          />
        </View>
      ) : (
        <FlatList
          data={representantesFiltrados}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderizarTarjeta}
          contentContainerStyle={[
            styles.listaContenido,
            representantesFiltrados.length === 0 && styles.listaVacia,
          ]}
          ItemSeparatorComponent={() => <View style={styles.separador} />}
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={recargar}
              tintColor={colors.brandInteractive}
              colors={[colors.brandInteractive]}
            />
          }
          ListEmptyComponent={
            <StateView
              estado="empty"
              titulo={
                representantes.length === 0
                  ? 'Aún no hay representantes registrados'
                  : 'Sin coincidencias con el filtro'
              }
              mensaje={
                representantes.length === 0
                  ? 'Registra a los padres o tutores legales para vincularlos a uno o varios hermanos del club.'
                  : 'Ajusta el texto de búsqueda o cambia los filtros seleccionados.'
              }
              textoAccion={
                representantes.length === 0 ? 'Guardar representante' : 'Limpiar filtros'
              }
              onAccion={
                representantes.length === 0
                  ? abrirCrear
                  : () => {
                      setBusqueda('');
                      setFiltroVinculos('todos');
                      setFiltroEstado('todos');
                    }
              }
              icono={<UserCheck size={24} strokeWidth={1.75} color={colors.textMuted} />}
            />
          }
        />
      )}

      <FloatingActionButton onPress={abrirCrear} accessibilityLabel="Registrar nuevo representante" />

      <RepresentanteFormModal
        visible={modalFormVisible}
        representanteEditar={representanteEditar}
        guardando={guardando}
        onGuardar={manejarGuardarRepresentante}
        onCerrar={() => setModalFormVisible(false)}
      />

      <VinculosFamiliaresModal
        visible={Boolean(representanteFamilia)}
        representante={representanteFamilia}
        guardando={guardandoVinculo}
        desvinculando={desvinculando}
        onVincular={manejarVincular}
        onActualizarVinculo={manejarActualizarVinculo}
        onDesvincular={manejarDesvincular}
        onVerEstadoCuenta={(idRep) => {
          setRepresentanteFamilia(null);
          setIdRepEstadoCuenta(idRep);
        }}
        onCerrar={() => setRepresentanteFamilia(null)}
      />

      <EstadoCuentaModal
        visible={Boolean(idRepEstadoCuenta)}
        idRepresentante={idRepEstadoCuenta}
        onNotificar={(mensaje, variante) =>
          mostrarToast(mensaje, variante === 'exito' ? 'success' : variante)
        }
        onCerrar={() => setIdRepEstadoCuenta(null)}
      />

      <ConfirmBottomSheet
        visible={Boolean(confirmacionEstado)}
        titulo={
          confirmacionEstado?.nuevoEstado === 'activo'
            ? 'Activar representante'
            : 'Desactivar representante'
        }
        mensaje={
          confirmacionEstado?.nuevoEstado === 'activo'
            ? `¿Deseas reactivar a ${confirmacionEstado?.item?.nombre} ${confirmacionEstado?.item?.apellido}?`
            : `¿Deseas desactivar a ${confirmacionEstado?.item?.nombre} ${confirmacionEstado?.item?.apellido}?`
        }
        textoConfirmar={confirmacionEstado?.nuevoEstado === 'activo' ? 'Activar' : 'Desactivar'}
        varianteConfirmar={confirmacionEstado?.nuevoEstado === 'activo' ? 'primario' : 'peligro'}
        cargando={cambiandoEstado}
        onConfirmar={confirmarCambioEstado}
        onCerrar={() => setConfirmacionEstado(null)}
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
  estadoCentrado: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
    paddingBottom: 120,
  },
  listaContenido: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.base,
    paddingBottom: 170,
  },
  listaVacia: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  separador: {
    height: SPACING.md,
  },
});

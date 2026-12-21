import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CreditCard, Edit3, Mail, Phone, Power, Users } from 'lucide-react-native';
import { ConfirmBottomSheet } from '../../../shared/components/ConfirmBottomSheet';
import { DataCard } from '../../../shared/components/DataCard';
import { FloatingActionButton } from '../../../shared/components/FloatingActionButton';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import { useTourPantalla } from '../../../shared/components/tour/TourContext';
import { TourHelpButton } from '../../../shared/components/tour/TourHelpButton';
import { SPACING } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { RestablecerClavePersonalModal } from '../components/RestablecerClavePersonalModal';
import { UsuarioFormModal } from '../components/UsuarioFormModal';
import { useUsuarios } from '../hooks/useUsuarios';
import { GUIA_PERSONAL, TOUR_PERSONAL_ID } from '../tour/personalTour';

const FILTROS_ROL = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'administrador', etiqueta: 'Administradores' },
  { valor: 'entrenador', etiqueta: 'Entrenadores' },
];

const OPCIONES_ESTADO = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'activo', etiqueta: 'Activos' },
  { valor: 'inactivo', etiqueta: 'Inactivos' },
  { valor: 'bloqueado', etiqueta: 'Bloqueados' },
];

const BADGE_ESTADO = {
  activo: { etiqueta: 'Activo', variante: 'exito' },
  inactivo: { etiqueta: 'Inactivo', variante: 'neutro' },
  bloqueado: { etiqueta: 'Bloqueado', variante: 'peligro' },
};

const ETIQUETA_ROL = {
  administrador: 'Administrador',
  entrenador: 'Entrenador',
  superadmin: 'Superadmin',
};

export function PersonalScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const {
    usuarioActual,
    usuarios,
    usuariosFiltrados,
    busqueda,
    setBusqueda,
    filtroRol,
    setFiltroRol,
    filtroEstado,
    setFiltroEstado,
    cargando,
    refrescando,
    error,
    recargar,
    crearUsuario,
    actualizarUsuario,
    cambiarEstadoUsuario,
    restablecerClaveUsuario,
    guardando,
    cambiandoEstado,
    restableciendoClave,
  } = useUsuarios();

  const [modalVisible, setModalVisible] = useState(false);
  const [usuarioEditar, setUsuarioEditar] = useState(null);
  const [usuarioResetClave, setUsuarioResetClave] = useState(null);
  const [confirmacionEstado, setConfirmacionEstado] = useState(null);
  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'info' });

  const { lanzarTourManual } = useTourPantalla({
    idTour: TOUR_PERSONAL_ID,
    titulo: GUIA_PERSONAL.titulo,
    subtitulo: GUIA_PERSONAL.subtitulo,
    items: GUIA_PERSONAL.items,
    activo: true,
    autoIniciar: false,
  });

  const mostrarToast = (mensaje, variante = 'success') => {
    setToast({ visible: true, mensaje, variante });
  };

  const abrirCrear = () => {
    setUsuarioEditar(null);
    setModalVisible(true);
  };

  const abrirEditar = (item) => {
    setUsuarioEditar(item);
    setModalVisible(true);
  };

  const manejarGuardar = async (payload) => {
    if (usuarioEditar) {
      await actualizarUsuario({ id: usuarioEditar.id, payload });
      setModalVisible(false);
      mostrarToast('Cambios guardados', 'success');
    } else {
      await crearUsuario(payload);
      setModalVisible(false);
      mostrarToast('Usuario creado', 'success');
    }
  };

  const solicitarCambioEstado = (item) => {
    if (item.id === usuarioActual?.id) {
      mostrarToast('No puedes desactivar tu propia sesión activa.', 'warning');
      return;
    }

    const nuevoEstado = item.estado === 'activo' ? 'inactivo' : 'activo';
    setConfirmacionEstado({ item, nuevoEstado });
  };

  const manejarConfirmarResetClave = async (payload) => {
    if (!usuarioResetClave) {
      return;
    }

    const res = await restablecerClaveUsuario({ id: usuarioResetClave.id, payload });
    const cerradas = Number(res?.sesiones_revocadas ?? 0);
    setUsuarioResetClave(null);
    mostrarToast(
      cerradas === 0
        ? 'Contraseña restablecida.'
        : cerradas === 1
          ? 'Contraseña restablecida. Se cerró 1 sesión activa.'
          : `Contraseña restablecida. Se cerraron ${cerradas} sesiones activas.`,
      'success'
    );
  };

  const confirmarCambioEstado = async () => {
    if (!confirmacionEstado) {
      return;
    }

    const { item, nuevoEstado } = confirmacionEstado;
    try {
      await cambiarEstadoUsuario({ id: item.id, estado: nuevoEstado });
      setConfirmacionEstado(null);
      mostrarToast(
        nuevoEstado === 'activo' ? 'Usuario activado' : 'Usuario desactivado',
        'success'
      );
    } catch (err) {
      setConfirmacionEstado(null);
      mostrarToast(
        err?.mensaje || err?.message || 'No se pudo actualizar el estado del usuario.',
        'error'
      );
    }
  };

  const renderizarTarjeta = ({ item }) => {
    const iniciales = `${(item.nombre || 'U')[0] || ''}${(item.apellido || '')[0] || ''}`.toUpperCase();
    const rolCodigo = item.rol_codigo || item.rol || '';
    const rolLabel = ETIQUETA_ROL[rolCodigo] || rolCodigo;
    const estadoCfg = BADGE_ESTADO[item.estado] || BADGE_ESTADO.inactivo;
    const esPropio = item.id === usuarioActual?.id;
    const estaActivo = item.estado === 'activo';

    const contactoValor = item.telefono || item.correo || 'Sin contacto registrado';
    const IconoContacto = item.telefono ? Phone : Mail;

    return (
      <DataCard
        iniciales={iniciales}
        titulo={`${item.nombre} ${item.apellido}`}
        subtitulo={`@${item.nombre_usuario} (${rolLabel})`}
        badgeEtiqueta={estadoCfg.etiqueta}
        badgeVariante={estadoCfg.variante}
        onBadgePress={() => solicitarCambioEstado(item)}
        datosClave={[
          {
            id: 'doc',
            icono: <CreditCard size={14} strokeWidth={1.75} color={colors.textMuted} />,
            etiqueta: 'Documento',
            valor: `${item.tipo_cedula}-${item.cedula}`,
          },
          {
            id: 'contacto',
            icono: <IconoContacto size={14} strokeWidth={1.75} color={colors.textMuted} />,
            etiqueta: item.telefono ? 'Teléfono' : 'Correo',
            valor: contactoValor,
          },
        ]}
        acciones={[
          {
            id: 'editar',
            etiqueta: 'Editar',
            variante: 'primario',
            icono: <Edit3 size={15} strokeWidth={1.75} color={colors.brandInteractive} />,
            onPress: () => abrirEditar(item),
          },
          {
            id: 'estado',
            etiqueta: estaActivo ? 'Desactivar' : 'Activar',
            variante: estaActivo ? 'peligro' : 'secundario',
            deshabilitado: esPropio,
            icono: (
              <Power
                size={15}
                strokeWidth={1.75}
                color={estaActivo ? colors.danger : colors.textPrimary}
              />
            ),
            onPress: () => solicitarCambioEstado(item),
          },
        ]}
      />
    );
  };

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        titulo="Personal y accesos"
        subtitulo={`${usuariosFiltrados.length} de ${usuarios.length} usuarios registrados`}
        onVolver={() => router.navigate('/(app)/gestion')}
        accionDerecha={
          <TourHelpButton
            variante="compact"
            onPress={lanzarTourManual}
            accessibilityLabel="Guía de personal y accesos"
          />
        }
      />

      <SearchFilterBar
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        placeholder="Buscar por nombre, usuario o cédula"
        filtros={FILTROS_ROL}
        filtroActivo={filtroRol}
        onCambiarFiltro={setFiltroRol}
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
          <StateView estado="loading" titulo="Cargando personal de la academia..." />
        </View>
      ) : error ? (
        <View style={styles.estadoCentrado}>
          <StateView
            estado="error"
            titulo="No se pudo cargar el personal"
            mensaje={error?.mensaje || error?.message || 'Verifica tu conexión e intenta de nuevo.'}
            textoAccion="Reintentar"
            onAccion={recargar}
          />
        </View>
      ) : (
        <FlatList
          data={usuariosFiltrados}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderizarTarjeta}
          contentContainerStyle={[
            styles.listaContenido,
            usuariosFiltrados.length === 0 && styles.listaVacia,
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
                usuarios.length === 0
                  ? 'Aún no hay personal registrado'
                  : 'Sin coincidencias con el filtro'
              }
              mensaje={
                usuarios.length === 0
                  ? 'Crea tu primer entrenador o administrador para delegar la operación del club.'
                  : 'Ajusta el texto de búsqueda o cambia los filtros activos.'
              }
              textoAccion={usuarios.length === 0 ? 'Crear usuario' : 'Limpiar filtros'}
              onAccion={
                usuarios.length === 0
                  ? abrirCrear
                  : () => {
                      setBusqueda('');
                      setFiltroRol('todos');
                      setFiltroEstado('todos');
                    }
              }
              icono={<Users size={24} strokeWidth={1.75} color={colors.textMuted} />}
            />
          }
        />
      )}

      <FloatingActionButton onPress={abrirCrear} accessibilityLabel="Crear nuevo usuario" />

      <UsuarioFormModal
        visible={modalVisible}
        usuarioEditar={usuarioEditar}
        esPropio={Boolean(usuarioEditar && usuarioEditar.id === usuarioActual?.id)}
        guardando={guardando}
        onGuardar={manejarGuardar}
        onSolicitarRestablecerClave={(item) => {
          setModalVisible(false);
          setUsuarioResetClave(item);
        }}
        onCerrar={() => setModalVisible(false)}
      />

      <RestablecerClavePersonalModal
        visible={Boolean(usuarioResetClave)}
        usuario={usuarioResetClave}
        guardando={restableciendoClave}
        onConfirmar={manejarConfirmarResetClave}
        onCerrar={() => setUsuarioResetClave(null)}
      />

      <ConfirmBottomSheet
        visible={Boolean(confirmacionEstado)}
        titulo={
          confirmacionEstado?.nuevoEstado === 'activo'
            ? 'Activar usuario'
            : 'Desactivar usuario'
        }
        mensaje={
          confirmacionEstado?.nuevoEstado === 'activo'
            ? `¿Deseas reactivar el acceso de ${confirmacionEstado?.item?.nombre} ${confirmacionEstado?.item?.apellido}?`
            : `¿Deseas desactivar a ${confirmacionEstado?.item?.nombre} ${confirmacionEstado?.item?.apellido}? Se revocarán sus sesiones activas.`
        }
        textoConfirmar={
          confirmacionEstado?.nuevoEstado === 'activo' ? 'Activar' : 'Desactivar'
        }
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

import React, { useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CreditCard, Edit3, HeartPulse, Users } from 'lucide-react-native';
import { ConfirmBottomSheet } from '../../../shared/components/ConfirmBottomSheet';
import { DataCard } from '../../../shared/components/DataCard';
import { FloatingActionButton } from '../../../shared/components/FloatingActionButton';
import { ListPaginationFooter } from '../../../shared/components/ListPaginationFooter';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import { SPACING } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { AtletaFormModal } from '../components/AtletaFormModal';
import { FichaMedicaModal } from '../components/FichaMedicaModal';
import { useAtletas } from '../hooks/useAtletas';
import {
  BADGE_ESTADO_ATLETA,
  calcularEdadCumplida,
  ETIQUETA_GENERO_ATLETA,
} from '../validators/atletaValidator';

const FILTROS_GENERO = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'M', etiqueta: 'Masculino' },
  { valor: 'F', etiqueta: 'Femenino' },
];

const OPCIONES_ESTADO = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'activo', etiqueta: 'Activos' },
  { valor: 'inactivo', etiqueta: 'Inactivos' },
  { valor: 'retirado', etiqueta: 'Retirados' },
];

export function AtletasScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();
  const {
    esAdmin,
    atletas,
    totalAtletas,
    atletasFiltrados,
    busqueda,
    setBusqueda,
    filtroGenero,
    setFiltroGenero,
    filtroEstado,
    setFiltroEstado,
    cargando,
    refrescando,
    cargandoMas,
    tieneMas,
    cargarMas,
    error,
    recargar,
    crearAtleta,
    actualizarAtleta,
    cambiarEstadoAtleta,
    guardarFichaMedica,
    guardando,
    cambiandoEstado,
    guardandoFicha,
  } = useAtletas();

  const [modalAtletaVisible, setModalAtletaVisible] = useState(false);
  const [atletaEditar, setAtletaEditar] = useState(null);
  const [atletaFicha, setAtletaFicha] = useState(null);
  const [confirmacionEstado, setConfirmacionEstado] = useState(null);
  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'info' });

  useEffect(() => {
    if (params?.accion === 'nuevo' && esAdmin) {
      setAtletaEditar(null);
      setModalAtletaVisible(true);
    }
  }, [params?.accion, params?.ts, esAdmin]);

  const mostrarToast = (mensaje, variante = 'success') => {
    setToast({ visible: true, mensaje, variante });
  };

  if (!esAdmin) {
    return (
      <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
        <ScreenHeader
          variante="compact"
          titulo="Atletas"
          onVolver={() => router.navigate('/(app)/deportivo')}
        />
        <View style={styles.estadoCentrado}>
          <StateView
            estado="error"
            titulo="Acceso restringido"
            mensaje="Solo los administradores pueden gestionar el padrón de atletas."
            textoAccion="Volver a Planteles"
            onAccion={() => router.navigate('/(app)/deportivo')}
          />
        </View>
      </View>
    );
  }

  const abrirCrear = () => {
    setAtletaEditar(null);
    setModalAtletaVisible(true);
  };

  const abrirEditar = (item) => {
    setAtletaEditar(item);
    setModalAtletaVisible(true);
  };

  const manejarGuardarAtleta = async (payload, { nuevoEstado } = {}) => {
    if (atletaEditar) {
      await actualizarAtleta({ id: atletaEditar.id, payload });
      if (nuevoEstado) {
        await cambiarEstadoAtleta({ id: atletaEditar.id, estado: nuevoEstado });
      }
      setModalAtletaVisible(false);
      mostrarToast('Cambios guardados', 'success');
    } else {
      await crearAtleta(payload);
      setModalAtletaVisible(false);
      mostrarToast('Atleta guardado', 'success');
    }
  };

  const manejarGuardarFicha = async (idJugador, payload) => {
    await guardarFichaMedica({ idJugador, payload });
    setAtletaFicha(null);
    mostrarToast('Ficha médica guardada', 'success');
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
      await cambiarEstadoAtleta({ id: item.id, estado: nuevoEstado });
      setConfirmacionEstado(null);
      mostrarToast(
        nuevoEstado === 'activo' ? 'Atleta activado' : 'Atleta desactivado',
        'success'
      );
    } catch (err) {
      setConfirmacionEstado(null);
      mostrarToast(
        err?.mensaje || err?.message || 'No se pudo actualizar el estado del atleta.',
        'error'
      );
    }
  };

  const renderizarTarjeta = ({ item }) => {
    const iniciales = `${(item.nombre || 'A')[0] || ''}${(item.apellido || '')[0] || ''}`.toUpperCase();
    const generoTexto = ETIQUETA_GENERO_ATLETA[item.genero] || item.genero;
    const edad = calcularEdadCumplida(item.fecha_nacimiento);
    const subtitulo = edad !== null ? `${generoTexto}, ${edad} años` : generoTexto;
    const estadoCfg = BADGE_ESTADO_ATLETA[item.estado] || BADGE_ESTADO_ATLETA.inactivo;
    const documentoTexto =
      item.tipo_cedula && item.cedula ? `${item.tipo_cedula}-${item.cedula}` : 'Sin cédula';
    const tieneFicha = Boolean(item.tiene_ficha_medica);
    const textoFicha = tieneFicha
      ? item.grupo_sanguineo
        ? `Registrada (${item.grupo_sanguineo})`
        : 'Registrada'
      : 'Pendiente por cargar';

    return (
      <DataCard
        iniciales={iniciales}
        titulo={`${item.nombre} ${item.apellido}`}
        subtitulo={subtitulo}
        badgeEtiqueta={estadoCfg.etiqueta}
        badgeVariante={estadoCfg.variante}
        onBadgePress={() => solicitarCambioEstado(item)}
        datosClave={[
          {
            id: 'documento',
            icono: <CreditCard size={14} strokeWidth={1.75} color={colors.textMuted} />,
            etiqueta: 'Documento',
            valor: documentoTexto,
          },
          {
            id: 'ficha',
            icono: (
              <HeartPulse
                size={14}
                strokeWidth={1.75}
                color={tieneFicha ? colors.success : colors.warning}
              />
            ),
            etiqueta: 'Ficha médica',
            valor: textoFicha,
          },
        ]}
        acciones={[
          {
            id: 'ficha-medica',
            etiqueta: 'Ficha médica',
            variante: 'primario',
            icono: <HeartPulse size={15} strokeWidth={1.75} color={colors.brandInteractive} />,
            onPress: () => setAtletaFicha(item),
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
        titulo="Atletas y ficha médica"
        subtitulo={`${atletasFiltrados.length} de ${totalAtletas} atletas registrados`}
        onVolver={() => router.navigate('/(app)/deportivo')}
      />

      <SearchFilterBar
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        placeholder="Buscar por nombre, cédula o sangre"
        filtros={FILTROS_GENERO}
        filtroActivo={filtroGenero}
        onCambiarFiltro={setFiltroGenero}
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
          <StateView estado="loading" titulo="Cargando atletas de la academia..." />
        </View>
      ) : error ? (
        <View style={styles.estadoCentrado}>
          <StateView
            estado="error"
            titulo="No se pudieron cargar los atletas"
            mensaje={error?.mensaje || error?.message || 'Verifica tu conexión e intenta de nuevo.'}
            textoAccion="Reintentar"
            onAccion={recargar}
          />
        </View>
      ) : (
        <FlatList
          data={atletasFiltrados}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderizarTarjeta}
          contentContainerStyle={[
            styles.listaContenido,
            atletasFiltrados.length === 0 && styles.listaVacia,
          ]}
          ItemSeparatorComponent={() => <View style={styles.separador} />}
          onEndReached={() => {
            if (!cargandoMas && tieneMas) {
              cargarMas();
            }
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            <ListPaginationFooter
              cargados={atletas.length}
              total={totalAtletas}
              cargandoMas={cargandoMas}
              tieneMas={tieneMas}
            />
          }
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
                atletas.length === 0
                  ? 'Aún no hay atletas inscritos'
                  : 'Sin coincidencias con el filtro'
              }
              mensaje={
                atletas.length === 0
                  ? 'Inscribe al primer jugador del club. Puedes cargar su ficha médica de inmediato o después.'
                  : 'Ajusta el texto de búsqueda o cambia los filtros seleccionados.'
              }
              textoAccion={atletas.length === 0 ? 'Guardar primer atleta' : 'Limpiar filtros'}
              onAccion={
                atletas.length === 0
                  ? abrirCrear
                  : () => {
                      setBusqueda('');
                      setFiltroGenero('todos');
                      setFiltroEstado('todos');
                    }
              }
              icono={<Users size={24} strokeWidth={1.75} color={colors.textMuted} />}
            />
          }
        />
      )}

      <FloatingActionButton onPress={abrirCrear} accessibilityLabel="Registrar nuevo atleta" />

      <AtletaFormModal
        visible={modalAtletaVisible}
        atletaEditar={atletaEditar}
        guardando={guardando || cambiandoEstado}
        onGuardar={manejarGuardarAtleta}
        onCerrar={() => setModalAtletaVisible(false)}
      />

      <FichaMedicaModal
        visible={Boolean(atletaFicha)}
        atleta={atletaFicha}
        guardando={guardandoFicha}
        onGuardar={manejarGuardarFicha}
        onCerrar={() => setAtletaFicha(null)}
      />

      <ConfirmBottomSheet
        visible={Boolean(confirmacionEstado)}
        titulo={
          confirmacionEstado?.nuevoEstado === 'activo' ? 'Activar atleta' : 'Desactivar atleta'
        }
        mensaje={
          confirmacionEstado?.nuevoEstado === 'activo'
            ? `¿Deseas reactivar a ${confirmacionEstado?.item?.nombre} ${confirmacionEstado?.item?.apellido} para asignarlo a planteles?`
            : `¿Deseas desactivar a ${confirmacionEstado?.item?.nombre} ${confirmacionEstado?.item?.apellido}? Mientras esté inactivo no podrá recibir nuevas asignaciones.`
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

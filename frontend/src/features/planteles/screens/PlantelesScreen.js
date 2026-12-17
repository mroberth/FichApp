import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CreditCard,
  Edit3,
  Hash,
  HeartPulse,
  Mail,
  Phone,
  Shield,
  Trophy,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react-native';
import { ConfirmBottomSheet } from '../../../shared/components/ConfirmBottomSheet';
import { DataCard } from '../../../shared/components/DataCard';
import { FloatingActionButton } from '../../../shared/components/FloatingActionButton';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { Select } from '../../../shared/components/Select';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { calcularEdadCumplida } from '../../atletas/validators/atletaValidator';
import { esTemporadaActiva } from '../../deportivo/services/estructuraService';
import { ETIQUETA_MODALIDAD_CORTA } from '../../deportivo/validators/estructuraValidator';
import { AsignarEntrenadorModal } from '../components/AsignarEntrenadorModal';
import { AsignarJugadorModal } from '../components/AsignarJugadorModal';
import { FichaEmergenciaModal } from '../components/FichaEmergenciaModal';
import { usePlanteles } from '../hooks/usePlanteles';
import {
  ETIQUETA_ROL_TECNICO_CORTA,
  ETIQUETA_TIPO_ASIGNACION,
} from '../validators/plantelValidator';

const FILTROS_TIPO_ATLETA = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'base', etiqueta: 'Base' },
  { valor: 'refuerzo', etiqueta: 'Refuerzo' },
];

const FILTROS_ROL_TECNICO = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'principal', etiqueta: 'Principal' },
  { valor: 'asistente', etiqueta: 'Asistente' },
  { valor: 'otros', etiqueta: 'Especialistas' },
];

export function PlantelesScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();
  const idEquipoParam = typeof params?.idEquipo === 'string' ? params.idEquipo : '';

  const {
    esAdmin,
    esSuperadminGlobal,
    temporadas,
    temporadaSeleccionada,
    idTemporadaEfectiva,
    setIdTemporadaSeleccionada,
    equiposDisponibles,
    equipoSeleccionado,
    idEquipoSeleccionado,
    setIdEquipoSeleccionado,
    jugadoresPlantel,
    jugadoresFiltrados,
    cuerpoTecnico,
    cuerpoTecnicoFiltrado,
    atletasActivosCatalogo,
    entrenadoresActivosCatalogo,
    busquedaAtleta,
    setBusquedaAtleta,
    filtroTipo,
    setFiltroTipo,
    busquedaTecnico,
    setBusquedaTecnico,
    filtroRolTecnico,
    setFiltroRolTecnico,
    cargandoBase,
    errorBase,
    cargandoPlantel,
    refrescando,
    errorPlantel,
    recargar,
    asignarJugador,
    actualizarJugadorPlantel,
    retirarJugadorPlantel,
    asignarEntrenador,
    actualizarRolEntrenador,
    retirarEntrenadorPlantel,
    guardandoJugador,
    guardandoEntrenador,
    retirando,
  } = usePlanteles({ idEquipoInicial: idEquipoParam });

  const [tabActivo, setTabActivo] = useState('atletas');
  const [modalJugadorVisible, setModalJugadorVisible] = useState(false);
  const [asignacionJugadorEditar, setAsignacionJugadorEditar] = useState(null);
  const [modalEntrenadorVisible, setModalEntrenadorVisible] = useState(false);
  const [asignacionEntrenadorEditar, setAsignacionEntrenadorEditar] = useState(null);
  const [atletaEmergencia, setAtletaEmergencia] = useState(null);
  const [confirmacionRetiro, setConfirmacionRetiro] = useState(null);
  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'info' });

  const mostrarToast = (mensaje, variante = 'success') => {
    setToast({ visible: true, mensaje, variante });
  };

  const opcionesEquipos = useMemo(
    () =>
      equiposDisponibles.map((eq) => {
        const idEq = eq.id_equipo || eq.id;
        const mod = ETIQUETA_MODALIDAD_CORTA[eq.categoria_modalidad] || 'Fútbol';
        const anioBaseTxt = eq.categoria_anio_base ? ` ${eq.categoria_anio_base}` : '';
        const detalles = [
          eq.categoria_nombre ? `${eq.categoria_nombre}${anioBaseTxt} (${mod})` : mod,
          eq.estado !== 'activo' ? 'Inactivo' : '',
        ].filter(Boolean);

        return {
          valor: idEq,
          etiqueta: eq.nombre,
          descripcion: detalles.join(', '),
          textoBusqueda: `${eq.nombre} ${eq.categoria_nombre || ''} ${eq.categoria_anio_base || ''} ${mod}`,
        };
      }),
    [equiposDisponibles]
  );

  const opcionesTemporadas = useMemo(
    () =>
      temporadas.map((temp) => ({
        valor: temp.id,
        etiqueta: temp.nombre,
        descripcion: esTemporadaActiva(temp) ? 'Temporada activa' : `Ciclo ${temp.anio}`,
      })),
    [temporadas]
  );

  const abrirCrearActual = () => {
    if (!esAdmin || !equipoSeleccionado || !temporadaSeleccionada) {
      return;
    }

    if (equipoSeleccionado.estado !== 'activo') {
      mostrarToast(
        'Este equipo está inactivo. Actívalo en Estructura del club para asignar integrantes.',
        'warning'
      );
      return;
    }

    if (tabActivo === 'atletas') {
      setAsignacionJugadorEditar(null);
      setModalJugadorVisible(true);
      return;
    }

    setAsignacionEntrenadorEditar(null);
    setModalEntrenadorVisible(true);
  };

  const manejarGuardarJugador = async (payload) => {
    if (!idEquipoSeleccionado) {
      return;
    }

    if (asignacionJugadorEditar) {
      await actualizarJugadorPlantel({
        idEquipo: idEquipoSeleccionado,
        idAsignacion: asignacionJugadorEditar.id,
        payload,
      });
      setModalJugadorVisible(false);
      mostrarToast('Asignación actualizada', 'success');
    } else {
      await asignarJugador({
        idEquipo: idEquipoSeleccionado,
        payload,
      });
      setModalJugadorVisible(false);
      mostrarToast('Atleta asignado al plantel', 'success');
    }
  };

  const manejarGuardarEntrenador = async (payload) => {
    if (!idEquipoSeleccionado) {
      return;
    }

    if (asignacionEntrenadorEditar) {
      await actualizarRolEntrenador({
        idEquipo: idEquipoSeleccionado,
        idAsignacion: asignacionEntrenadorEditar.id,
        payload,
      });
      setModalEntrenadorVisible(false);
      mostrarToast('Rol técnico actualizado', 'success');
    } else {
      await asignarEntrenador({
        idEquipo: idEquipoSeleccionado,
        payload,
      });
      setModalEntrenadorVisible(false);
      mostrarToast('Entrenador asignado al equipo', 'success');
    }
  };

  const confirmarRetiro = async () => {
    if (!confirmacionRetiro || !idEquipoSeleccionado) {
      return;
    }

    try {
      if (confirmacionRetiro.tipo === 'jugador') {
        await retirarJugadorPlantel({
          idEquipo: idEquipoSeleccionado,
          idAsignacion: confirmacionRetiro.item.id,
        });
        setConfirmacionRetiro(null);
        mostrarToast('Atleta retirado del plantel', 'success');
      } else {
        await retirarEntrenadorPlantel({
          idEquipo: idEquipoSeleccionado,
          idAsignacion: confirmacionRetiro.item.id,
        });
        setConfirmacionRetiro(null);
        mostrarToast('Entrenador retirado del cuerpo técnico', 'success');
      }
    } catch (error) {
      setConfirmacionRetiro(null);
      mostrarToast(
        error?.mensaje || error?.message || 'No se pudo completar el retiro.',
        'error'
      );
    }
  };

  const renderizarTarjetaJugador = ({ item }) => {
    const iniciales = item.dorsal
      ? `#${item.dorsal}`
      : `${(item.nombre || 'A')[0] || ''}${(item.apellido || '')[0] || ''}`.toUpperCase();
    const edad = calcularEdadCumplida(item.fecha_nacimiento);
    const subtitulo = [edad !== null ? `${edad} años` : '', item.posicion || 'Sin posición']
      .filter(Boolean)
      .join(', ');
    const esBase = item.tipo_asignacion === 'base';
    const doc = item.tipo_cedula && item.cedula ? `${item.tipo_cedula}-${item.cedula}` : 'Sin cédula';

    const acciones = esAdmin
      ? [
          {
            id: 'editar',
            etiqueta: 'Editar',
            variante: 'primario',
            icono: <Edit3 size={15} strokeWidth={1.75} color={colors.brandInteractive} />,
            onPress: () => {
              setAsignacionJugadorEditar(item);
              setModalJugadorVisible(true);
            },
          },
          {
            id: 'retirar',
            etiqueta: 'Retirar',
            variante: 'peligro',
            icono: <UserMinus size={15} strokeWidth={1.75} color={colors.danger} />,
            onPress: () =>
              setConfirmacionRetiro({
                tipo: 'jugador',
                item,
                titulo: 'Retirar atleta del plantel',
                mensaje: `¿Deseas retirar a ${item.nombre} ${item.apellido} de ${equipoSeleccionado?.nombre}? Podrás volver a asignarlo cuando lo necesites.`,
              }),
          },
        ]
      : [
          {
            id: 'emergencia',
            etiqueta: 'Ficha de emergencia',
            variante: 'primario',
            icono: <HeartPulse size={15} strokeWidth={1.75} color={colors.brandInteractive} />,
            onPress: () => setAtletaEmergencia(item),
          },
        ];

    return (
      <DataCard
        iniciales={iniciales}
        titulo={`${item.nombre} ${item.apellido}`}
        subtitulo={subtitulo}
        badgeEtiqueta={ETIQUETA_TIPO_ASIGNACION[item.tipo_asignacion] || item.tipo_asignacion}
        badgeVariante={esBase ? 'marca' : 'info'}
        datosClave={[
          {
            id: 'dorsal',
            icono: <Hash size={14} strokeWidth={1.75} color={colors.textMuted} />,
            etiqueta: 'Dorsal',
            valor: item.dorsal ? `#${item.dorsal}` : 'Sin asignar',
          },
          {
            id: 'documento',
            icono: <CreditCard size={14} strokeWidth={1.75} color={colors.textMuted} />,
            etiqueta: 'Documento',
            valor: doc,
          },
        ]}
        acciones={acciones}
      />
    );
  };

  const renderizarTarjetaTecnico = ({ item }) => {
    const iniciales = `${(item.nombre || 'E')[0] || ''}${(item.apellido || '')[0] || ''}`.toUpperCase();
    const rolLabel = ETIQUETA_ROL_TECNICO_CORTA[item.rol_cuerpo_tecnico] || item.rol_cuerpo_tecnico;
    const contacto = item.telefono || item.correo || 'Sin contacto';
    const IconoContacto = item.telefono ? Phone : Mail;

    const acciones = esAdmin
      ? [
          {
            id: 'rol',
            etiqueta: 'Cambiar rol',
            variante: 'primario',
            icono: <Edit3 size={15} strokeWidth={1.75} color={colors.brandInteractive} />,
            onPress: () => {
              setAsignacionEntrenadorEditar(item);
              setModalEntrenadorVisible(true);
            },
          },
          {
            id: 'retirar',
            etiqueta: 'Retirar',
            variante: 'peligro',
            icono: <UserMinus size={15} strokeWidth={1.75} color={colors.danger} />,
            onPress: () =>
              setConfirmacionRetiro({
                tipo: 'entrenador',
                item,
                titulo: 'Retirar del cuerpo técnico',
                mensaje: `¿Deseas retirar a ${item.nombre} ${item.apellido} del cuerpo técnico de ${equipoSeleccionado?.nombre}?`,
              }),
          },
        ]
      : [];

    return (
      <DataCard
        iniciales={iniciales}
        titulo={`${item.nombre} ${item.apellido}`}
        subtitulo={`@${item.nombre_usuario}`}
        badgeEtiqueta={rolLabel}
        badgeVariante="marca"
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
            valor: contacto,
          },
        ]}
        acciones={acciones}
      />
    );
  };

  const renderizarContenido = () => {
    if (esSuperadminGlobal) {
      return (
        <View style={styles.estadoCentrado}>
          <StateView
            estado="empty"
            titulo="Sesión global sin academia"
            mensaje="Inicia sesión con un perfil de academia para gestionar planteles."
          />
        </View>
      );
    }

    if (cargandoBase) {
      return (
        <View style={styles.estadoCentrado}>
          <StateView estado="loading" titulo="Cargando equipos y temporada..." />
        </View>
      );
    }

    if (errorBase) {
      return (
        <View style={styles.estadoCentrado}>
          <StateView
            estado="error"
            titulo="No se pudo cargar la estructura de planteles"
            mensaje={errorBase?.mensaje || errorBase?.message || 'Verifica tu conexión e intenta de nuevo.'}
            textoAccion="Reintentar"
            onAccion={recargar}
          />
        </View>
      );
    }

    if (!temporadaSeleccionada) {
      return (
        <View style={styles.estadoCentrado}>
          <StateView
            estado="empty"
            titulo="Sin temporada configurada"
            mensaje={
              esAdmin
                ? 'Crea y activa una temporada en Estructura del club antes de conformar planteles.'
                : 'No hay una temporada activa configurada en este momento.'
            }
            textoAccion={esAdmin ? 'Ir a Estructura del club' : undefined}
            onAccion={
              esAdmin
                ? () => router.navigate({ pathname: '/(app)/estructura', params: { tab: 'temporadas' } })
                : undefined
            }
            icono={<Trophy size={24} strokeWidth={1.75} color={colors.textMuted} />}
          />
        </View>
      );
    }

    if (equiposDisponibles.length === 0) {
      return (
        <View style={styles.estadoCentrado}>
          <StateView
            estado="empty"
            titulo={esAdmin ? 'Aún no hay equipos creados' : 'Sin equipos asignados'}
            mensaje={
              esAdmin
                ? 'Registra al menos un equipo en Estructura del club para conformar su plantel y cuerpo técnico.'
                : 'Cuando el administrador te asigne a un equipo, podrás consultar aquí su nómina y fichas médicas.'
            }
            textoAccion={esAdmin ? 'Ir a Estructura del club' : undefined}
            onAccion={
              esAdmin
                ? () => router.navigate({ pathname: '/(app)/estructura', params: { tab: 'equipos' } })
                : undefined
            }
            icono={<Shield size={24} strokeWidth={1.75} color={colors.textMuted} />}
          />
        </View>
      );
    }

    if (cargandoPlantel) {
      return (
        <View style={styles.estadoCentrado}>
          <StateView estado="loading" titulo="Cargando nómina del equipo..." />
        </View>
      );
    }

    if (errorPlantel) {
      return (
        <View style={styles.estadoCentrado}>
          <StateView
            estado="error"
            titulo="No se pudo cargar el plantel"
            mensaje={
              errorPlantel?.mensaje || errorPlantel?.message || 'Verifica tu conexión e intenta de nuevo.'
            }
            textoAccion="Reintentar"
            onAccion={recargar}
          />
        </View>
      );
    }

    const paddingInferiorLista = esAdmin ? 170 : 120;

    if (tabActivo === 'atletas') {
      return (
        <FlatList
          data={jugadoresFiltrados}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderizarTarjetaJugador}
          contentContainerStyle={[
            styles.listaContenido,
            { paddingBottom: paddingInferiorLista },
            jugadoresFiltrados.length === 0 && styles.listaVacia,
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
                jugadoresPlantel.length === 0
                  ? 'Sin atletas en este plantel'
                  : 'Sin coincidencias con el filtro'
              }
              mensaje={
                jugadoresPlantel.length === 0
                  ? esAdmin
                    ? `Asigna atletas base o refuerzos a ${equipoSeleccionado?.nombre} para ${temporadaSeleccionada?.nombre}.`
                    : 'Aún no hay atletas inscritos en este equipo para la temporada actual.'
                  : 'Ajusta el texto de búsqueda o el tipo de asignación seleccionado.'
              }
              textoAccion={
                jugadoresPlantel.length === 0
                  ? esAdmin
                    ? 'Asignar primer atleta'
                    : undefined
                  : 'Limpiar filtros'
              }
              onAccion={
                jugadoresPlantel.length === 0
                  ? esAdmin
                    ? abrirCrearActual
                    : undefined
                  : () => {
                      setBusquedaAtleta('');
                      setFiltroTipo('todos');
                    }
              }
              icono={<Users size={24} strokeWidth={1.75} color={colors.textMuted} />}
            />
          }
        />
      );
    }

    return (
      <FlatList
        data={cuerpoTecnicoFiltrado}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderizarTarjetaTecnico}
        contentContainerStyle={[
          styles.listaContenido,
          { paddingBottom: paddingInferiorLista },
          cuerpoTecnicoFiltrado.length === 0 && styles.listaVacia,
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
              cuerpoTecnico.length === 0
                ? 'Sin cuerpo técnico asignado'
                : 'Sin coincidencias con el filtro'
            }
            mensaje={
              cuerpoTecnico.length === 0
                ? esAdmin
                  ? `Vincula al director técnico o asistentes a ${equipoSeleccionado?.nombre}.`
                  : 'No hay otros entrenadores registrados en este plantel.'
                : 'Ajusta el texto de búsqueda o cambia el rol seleccionado.'
            }
            textoAccion={
              cuerpoTecnico.length === 0
                ? esAdmin
                  ? 'Asignar entrenador'
                  : undefined
                : 'Limpiar filtros'
            }
            onAccion={
              cuerpoTecnico.length === 0
                ? esAdmin
                  ? abrirCrearActual
                  : undefined
                : () => {
                    setBusquedaTecnico('');
                    setFiltroRolTecnico('todos');
                  }
            }
            icono={<UserCheck size={24} strokeWidth={1.75} color={colors.textMuted} />}
          />
        }
      />
    );
  };

  const tieneContextoPlantel = Boolean(
    !cargandoBase && !errorBase && equipoSeleccionado && temporadaSeleccionada
  );

  const subtituloHeader = temporadaSeleccionada
    ? equipoSeleccionado
      ? `${equipoSeleccionado.categoria_nombre || 'Equipo'}${equipoSeleccionado.categoria_anio_base ? ` (${equipoSeleccionado.categoria_anio_base})` : ''}, ${temporadaSeleccionada.nombre}`
      : temporadaSeleccionada.nombre
    : esAdmin
      ? 'Atletas, dorsales y cuerpo técnico por equipo'
      : 'Consulta de nómina y fichas médicas';

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        titulo={esAdmin ? 'Planteles y cuerpo técnico' : equipoSeleccionado?.nombre || 'Plantel'}
        subtitulo={subtituloHeader}
        onVolver={() => router.navigate('/(app)/deportivo')}
      >
        {tieneContextoPlantel ? (
          <View style={styles.controlesHeader}>
            <View style={styles.filaSelectores}>
              <View style={styles.columnaSelector}>
                <Select
                  valor={idEquipoSeleccionado}
                  opciones={opcionesEquipos}
                  buscable={esAdmin && opcionesEquipos.length > 5}
                  placeholderBusqueda="Buscar equipo o categoría..."
                  onSeleccionar={setIdEquipoSeleccionado}
                  tituloModal="Seleccionar equipo"
                />
              </View>
              {esAdmin && opcionesTemporadas.length > 0 ? (
                <View style={styles.columnaSelector}>
                  <Select
                    valor={idTemporadaEfectiva}
                    opciones={opcionesTemporadas}
                    onSeleccionar={setIdTemporadaSeleccionada}
                    tituloModal="Seleccionar temporada"
                  />
                </View>
              ) : null}
            </View>

            <View
              style={[
                styles.barraSubTabs,
                {
                  backgroundColor: colors.bgSubtle,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              {[
                { id: 'atletas', etiqueta: 'Atletas', total: jugadoresPlantel.length },
                { id: 'cuerpo_tecnico', etiqueta: 'Cuerpo técnico', total: cuerpoTecnico.length },
              ].map((tab) => {
                const activo = tabActivo === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onPress={() => setTabActivo(tab.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: activo }}
                    style={[
                      styles.subTab,
                      activo && {
                        backgroundColor: colors.bgSurface,
                        borderColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        TYPOGRAPHY.caption,
                        TABULAR_NUMS,
                        { color: activo ? colors.brandInteractive : colors.textSecondary },
                      ]}
                    >
                      {tab.etiqueta} ({tab.total})
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </ScreenHeader>

      {tieneContextoPlantel ? (
        tabActivo === 'atletas' ? (
          <SearchFilterBar
            busqueda={busquedaAtleta}
            onCambiarBusqueda={setBusquedaAtleta}
            placeholder="Buscar por nombre, dorsal o posición"
            filtros={FILTROS_TIPO_ATLETA}
            filtroActivo={filtroTipo}
            onCambiarFiltro={setFiltroTipo}
          />
        ) : (
          <SearchFilterBar
            busqueda={busquedaTecnico}
            onCambiarBusqueda={setBusquedaTecnico}
            placeholder="Buscar por nombre o usuario"
            filtros={FILTROS_ROL_TECNICO}
            filtroActivo={filtroRolTecnico}
            onCambiarFiltro={setFiltroRolTecnico}
          />
        )
      ) : null}

      {renderizarContenido()}

      {esAdmin && tieneContextoPlantel ? (
        <FloatingActionButton
          onPress={abrirCrearActual}
          accessibilityLabel={
            tabActivo === 'atletas' ? 'Asignar atleta al plantel' : 'Asignar entrenador al equipo'
          }
        />
      ) : null}

      {esAdmin ? (
        <>
          <AsignarJugadorModal
            visible={modalJugadorVisible}
            asignacionEditar={asignacionJugadorEditar}
            equipo={equipoSeleccionado}
            temporada={temporadaSeleccionada}
            atletasCatalogo={atletasActivosCatalogo}
            jugadoresEnPlantel={jugadoresPlantel}
            guardando={guardandoJugador}
            onGuardar={manejarGuardarJugador}
            onCerrar={() => setModalJugadorVisible(false)}
          />

          <AsignarEntrenadorModal
            visible={modalEntrenadorVisible}
            asignacionEditar={asignacionEntrenadorEditar}
            equipo={equipoSeleccionado}
            temporada={temporadaSeleccionada}
            entrenadoresCatalogo={entrenadoresActivosCatalogo}
            cuerpoTecnicoActual={cuerpoTecnico}
            guardando={guardandoEntrenador}
            onGuardar={manejarGuardarEntrenador}
            onCerrar={() => setModalEntrenadorVisible(false)}
          />

          <ConfirmBottomSheet
            visible={Boolean(confirmacionRetiro)}
            titulo={confirmacionRetiro?.titulo}
            mensaje={confirmacionRetiro?.mensaje}
            textoConfirmar="Retirar"
            varianteConfirmar="peligro"
            cargando={retirando}
            onConfirmar={confirmarRetiro}
            onCerrar={() => setConfirmacionRetiro(null)}
          />
        </>
      ) : (
        <FichaEmergenciaModal
          visible={Boolean(atletaEmergencia)}
          atleta={atletaEmergencia}
          onCerrar={() => setAtletaEmergencia(null)}
        />
      )}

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
  controlesHeader: {
    gap: SPACING.sm,
  },
  filaSelectores: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  columnaSelector: {
    flex: 1,
  },
  barraSubTabs: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  subTab: {
    flex: 1,
    minHeight: 36,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xs,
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
  },
  listaVacia: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  separador: {
    height: SPACING.md,
  },
});

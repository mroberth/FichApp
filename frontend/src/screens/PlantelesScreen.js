// src/screens/PlantelesScreen.js
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme/tokens';
import { ScreenHeader } from '../components/ScreenHeader';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { MetricCard } from '../components/MetricCard';
import { DataCard } from '../components/DataCard';
import { StateView } from '../components/StateView';
import { FloatingActionButton } from '../components/FloatingActionButton';
import { FormModal } from '../components/FormModal';
import { ConfirmBottomSheet } from '../components/ConfirmBottomSheet';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Toast } from '../components/Toast';
import { usePlanteles } from '../hooks/usePlanteles';
import {
  sanitizarDorsal,
  validarDorsal,
  validarPosicion,
} from '../utils/validators';

const OPCIONES_TIPO_ASIGNACION = [
  {
    valor: 'base',
    etiqueta: 'Equipo Base',
    descripcion: 'Plantel principal del atleta en la temporada (máx. 1 por temporada)',
    etiquetaCorta: 'Base',
  },
  {
    valor: 'refuerzo',
    etiqueta: 'Refuerzo',
    descripcion: 'Participación adicional en otra categoría o plantel',
    etiquetaCorta: 'Refuerzo',
  },
];

const OPCIONES_ROL_TECNICO = [
  {
    valor: 'principal',
    etiqueta: 'Director Técnico Principal',
    descripcion: 'Responsable táctico y operativo del plantel',
    etiquetaCorta: 'Principal',
  },
  {
    valor: 'asistente',
    etiqueta: 'Asistente Técnico',
    descripcion: 'Apoyo en entrenamientos y dirección en cancha',
    etiquetaCorta: 'Asistente',
  },
  {
    valor: 'preparador_fisico',
    etiqueta: 'Preparador Físico',
    descripcion: 'Acondicionamiento físico y carga deportiva',
    etiquetaCorta: 'Prep. Físico',
  },
  {
    valor: 'entrenador_porteros',
    etiqueta: 'Entrenador de Porteros',
    descripcion: 'Entrenamiento específico de arqueros',
    etiquetaCorta: 'Ent. Porteros',
  },
];

const ETIQUETA_ROL_TECNICO = {
  principal: 'PRINCIPAL',
  asistente: 'ASISTENTE',
  preparador_fisico: 'PREP. FÍSICO',
  entrenador_porteros: 'PORTEROS',
};

function obtenerIniciales(nombre, apellido) {
  const n = (nombre || '').trim().charAt(0).toUpperCase();
  const a = (apellido || '').trim().charAt(0).toUpperCase();
  return `${n}${a}` || 'FA';
}

export const PlantelesScreen = React.memo(({ onVolver, onCerrarSesion }) => {
  const {
    temporadas,
    temporadaSeleccionadaId,
    setTemporadaSeleccionadaId,
    temporadaSeleccionada,
    equipos,
    equipoSeleccionadoId,
    setEquipoSeleccionadoId,
    equipoSeleccionado,
    jugadoresPlantel,
    jugadoresFiltrados,
    cuerpoTecnico,
    cuerpoTecnicoFiltrado,
    atletasActivos,
    entrenadoresActivos,
    busqueda,
    setBusqueda,
    cargandoInicial,
    cargandoPlantel,
    refrescando,
    guardando,
    error,
    refrescar,
    asignarJugador,
    actualizarAsignacionJugador,
    retirarJugador,
    asignarEntrenador,
    actualizarRolEntrenador,
    retirarEntrenador,
  } = usePlanteles();

  const [subTab, setSubTab] = useState('jugadores'); // 'jugadores' | 'cuerpo_tecnico'

  // Toast
  const [toast, setToast] = useState({ visible: false, mensaje: '', tipo: 'info' });
  const mostrarToast = (mensaje, tipo = 'info') => setToast({ visible: true, mensaje, tipo });
  const ocultarToast = () => setToast((prev) => ({ ...prev, visible: false }));

  // Modal Asignación de Jugador
  const [modalJugadorVisible, setModalJugadorVisible] = useState(false);
  const [jugadorEditando, setJugadorEditando] = useState(null);
  const [idJugadorForm, setIdJugadorForm] = useState('');
  const [tipoAsignacionForm, setTipoAsignacionForm] = useState('base');
  const [dorsalForm, setDorsalForm] = useState('');
  const [posicionForm, setPosicionForm] = useState('');
  const [errorDorsal, setErrorDorsal] = useState(null);
  const [errorPosicion, setErrorPosicion] = useState(null);
  const [errorModalJugador, setErrorModalJugador] = useState(null);

  // Modal Asignación de Entrenador
  const [modalEntrenadorVisible, setModalEntrenadorVisible] = useState(false);
  const [entrenadorEditando, setEntrenadorEditando] = useState(null);
  const [idUsuarioForm, setIdUsuarioForm] = useState('');
  const [rolTecnicoForm, setRolTecnicoForm] = useState('principal');
  const [errorModalEntrenador, setErrorModalEntrenador] = useState(null);

  // ConfirmBottomSheet
  const [confirmacion, setConfirmacion] = useState({
    visible: false,
    titulo: '',
    mensaje: '',
    textoConfirmar: 'Retirar',
    onConfirmar: null,
  });

  // Opciones para selectores de cabecera
  const opcionesEquipos = useMemo(
    () =>
      equipos.map((eq) => ({
        valor: eq.id,
        etiqueta: `${eq.nombre} (${eq.categoria_nombre || 'Sin categoría'})`,
        descripcion: `${eq.categoria_modalidad === 'futbol_sala' ? 'Fútbol Sala' : 'Fútbol Campo'} · ${eq.genero}`,
        etiquetaCorta: `${eq.nombre} · ${eq.categoria_nombre || ''}`.trim(),
      })),
    [equipos]
  );

  const opcionesTemporadas = useMemo(
    () =>
      temporadas.map((t) => ({
        valor: t.id,
        etiqueta: t.es_activa ? `${t.nombre} (Activa)` : t.nombre,
        descripcion: `${t.anio} · ${t.periodo}`,
        etiquetaCorta: t.nombre,
      })),
    [temporadas]
  );

  // Atletas disponibles (no asignados aún al equipo actual en la temporada)
  const opcionesAtletasDisponibles = useMemo(() => {
    const idsAsignados = new Set(jugadoresPlantel.map((j) => j.id_jugador));
    return atletasActivos
      .filter((a) => !idsAsignados.has(a.id))
      .map((a) => ({
        valor: a.id,
        etiqueta: `${a.nombre} ${a.apellido}`,
        descripcion: a.cedula ? `${a.tipo_cedula}-${a.cedula}` : 'Sin cédula (infantil)',
        etiquetaCorta: `${a.nombre} ${a.apellido}`,
      }));
  }, [atletasActivos, jugadoresPlantel]);

  // Entrenadores disponibles (no asignados aún al equipo actual en la temporada)
  const opcionesEntrenadoresDisponibles = useMemo(() => {
    const idsAsignados = new Set(cuerpoTecnico.map((ct) => ct.id_usuario));
    return entrenadoresActivos
      .filter((u) => !idsAsignados.has(u.id))
      .map((u) => ({
        valor: u.id,
        etiqueta: `${u.nombre} ${u.apellido}`,
        descripcion: `@${u.nombre_usuario}`,
        etiquetaCorta: `${u.nombre} ${u.apellido}`,
      }));
  }, [entrenadoresActivos, cuerpoTecnico]);

  // Métricas compactas del plantel seleccionado
  const metricas = useMemo(() => {
    const baseCount = jugadoresPlantel.filter((j) => j.tipo_asignacion === 'base').length;
    const refuerzoCount = jugadoresPlantel.filter((j) => j.tipo_asignacion === 'refuerzo').length;
    const tienePrincipal = cuerpoTecnico.some((ct) => ct.rol_cuerpo_tecnico === 'principal');

    return {
      totalJugadores: jugadoresPlantel.length,
      detalleJugadores: `${baseCount} base · ${refuerzoCount} refuerzo`,
      totalCuerpoTecnico: cuerpoTecnico.length,
      detalleCuerpoTecnico: tienePrincipal ? 'Con DT principal' : 'Sin DT principal',
    };
  }, [jugadoresPlantel, cuerpoTecnico]);

  // ========== HANDLERS FORMULARIO JUGADOR ==========

  const abrirModalAsignarJugador = () => {
    setJugadorEditando(null);
    setIdJugadorForm(opcionesAtletasDisponibles[0]?.valor || '');
    setTipoAsignacionForm('base');
    setDorsalForm('');
    setPosicionForm('');
    setErrorDorsal(null);
    setErrorPosicion(null);
    setErrorModalJugador(null);
    setModalJugadorVisible(true);
  };

  const abrirModalEditarJugador = (item) => {
    setJugadorEditando(item);
    setIdJugadorForm(item.id_jugador);
    setTipoAsignacionForm(item.tipo_asignacion || 'base');
    setDorsalForm(item.dorsal || '');
    setPosicionForm(item.posicion || '');
    setErrorDorsal(null);
    setErrorPosicion(null);
    setErrorModalJugador(null);
    setModalJugadorVisible(true);
  };

  const manejarCambioDorsal = (texto) => {
    const upper = texto.toUpperCase();
    const res = validarDorsal(upper);
    setErrorDorsal(res.valido ? null : res.mensaje);
    setDorsalForm(res.valido ? sanitizarDorsal(upper) : upper.slice(0, 5));
  };

  const manejarCambioPosicion = (texto) => {
    setPosicionForm(texto);
    const res = validarPosicion(texto);
    setErrorPosicion(res.valido ? null : res.mensaje);
  };

  const guardarJugadorModal = async () => {
    const resDorsal = validarDorsal(dorsalForm);
    const resPos = validarPosicion(posicionForm);
    if (!resDorsal.valido) {
      setErrorDorsal(resDorsal.mensaje);
      return;
    }
    if (!resPos.valido) {
      setErrorPosicion(resPos.mensaje);
      return;
    }

    setErrorModalJugador(null);

    const resp = jugadorEditando
      ? await actualizarAsignacionJugador(jugadorEditando.id, {
          tipoAsignacion: tipoAsignacionForm,
          dorsal: dorsalForm,
          posicion: posicionForm,
        })
      : await asignarJugador({
          idJugador: idJugadorForm,
          tipoAsignacion: tipoAsignacionForm,
          dorsal: dorsalForm,
          posicion: posicionForm,
        });

    if (resp.exito) {
      setModalJugadorVisible(false);
      mostrarToast(
        jugadorEditando
          ? 'Asignación del atleta actualizada.'
          : 'Atleta asignado al plantel correctamente.',
        'success'
      );
    } else {
      setErrorModalJugador(resp.mensaje);
    }
  };

  const confirmarRetirarJugador = (item) => {
    setConfirmacion({
      visible: true,
      titulo: '¿Retirar atleta del plantel?',
      mensaje: `Se desvinculará a ${item.nombre} ${item.apellido} de ${equipoSeleccionado?.nombre || 'este equipo'} en la temporada actual.`,
      textoConfirmar: 'Retirar',
      onConfirmar: async () => {
        const resp = await retirarJugador(item.id);
        setConfirmacion((prev) => ({ ...prev, visible: false }));
        if (resp.exito) {
          mostrarToast('Atleta retirado del plantel.', 'success');
        } else {
          mostrarToast(resp.mensaje, 'error');
        }
      },
    });
  };

  // ========== HANDLERS FORMULARIO ENTRENADOR ==========

  const abrirModalAsignarEntrenador = () => {
    setEntrenadorEditando(null);
    setIdUsuarioForm(opcionesEntrenadoresDisponibles[0]?.valor || '');
    setRolTecnicoForm('principal');
    setErrorModalEntrenador(null);
    setModalEntrenadorVisible(true);
  };

  const abrirModalEditarEntrenador = (item) => {
    setEntrenadorEditando(item);
    setIdUsuarioForm(item.id_usuario);
    setRolTecnicoForm(item.rol_cuerpo_tecnico || 'principal');
    setErrorModalEntrenador(null);
    setModalEntrenadorVisible(true);
  };

  const guardarEntrenadorModal = async () => {
    setErrorModalEntrenador(null);

    const resp = entrenadorEditando
      ? await actualizarRolEntrenador(entrenadorEditando.id, rolTecnicoForm)
      : await asignarEntrenador({
          idUsuario: idUsuarioForm,
          rolCuerpoTecnico: rolTecnicoForm,
        });

    if (resp.exito) {
      setModalEntrenadorVisible(false);
      mostrarToast(
        entrenadorEditando
          ? 'Rol de cuerpo técnico actualizado.'
          : 'Entrenador asignado al plantel correctamente.',
        'success'
      );
    } else {
      setErrorModalEntrenador(resp.mensaje);
    }
  };

  const confirmarRetirarEntrenador = (item) => {
    setConfirmacion({
      visible: true,
      titulo: '¿Retirar del cuerpo técnico?',
      mensaje: `Se desvinculará a ${item.nombre} ${item.apellido} del cuerpo técnico de ${equipoSeleccionado?.nombre || 'este equipo'}.`,
      textoConfirmar: 'Retirar',
      onConfirmar: async () => {
        const resp = await retirarEntrenador(item.id);
        setConfirmacion((prev) => ({ ...prev, visible: false }));
        if (resp.exito) {
          mostrarToast('Entrenador retirado del cuerpo técnico.', 'success');
        } else {
          mostrarToast(resp.mensaje, 'error');
        }
      },
    });
  };

  const formJugadorValido =
    (Boolean(jugadorEditando) || Boolean(idJugadorForm)) &&
    !errorDorsal &&
    !errorPosicion;

  const formEntrenadorValido =
    (Boolean(entrenadorEditando) || Boolean(idUsuarioForm)) &&
    Boolean(rolTecnicoForm);

  const subtituloHeader = temporadaSeleccionada
    ? `Temporada: ${temporadaSeleccionada.nombre}`
    : 'Gestiona jugadores y cuerpo técnico';

  const datosLista = subTab === 'jugadores' ? jugadoresFiltrados : cuerpoTecnicoFiltrado;
  const puedeCrear = Boolean(equipoSeleccionadoId) && Boolean(temporadaSeleccionadaId);

  const renderHeaderLista = () => (
    <View style={styles.filaMetricas}>
      <MetricCard
        etiqueta="Atletas en Plantel"
        valor={metricas.totalJugadores}
        detalle={metricas.detalleJugadores}
        icono="jugador"
      />
      <MetricCard
        etiqueta="Cuerpo Técnico"
        valor={metricas.totalCuerpoTecnico}
        detalle={metricas.detalleCuerpoTecnico}
        variante={metricas.totalCuerpoTecnico > 0 ? 'success' : 'warning'}
        icono="personal"
      />
    </View>
  );

  const renderJugadorCard = ({ item }) => {
    const esBase = item.tipo_asignacion === 'base';
    const documento = item.cedula ? `${item.tipo_cedula}-${item.cedula}` : 'Sin cédula';
    const generoTexto = item.genero === 'M' ? 'Masculino' : 'Femenino';

    return (
      <DataCard
        avatarTexto={item.dorsal ? `#${item.dorsal}` : obtenerIniciales(item.nombre, item.apellido)}
        titulo={`${item.nombre} ${item.apellido}`}
        subtitulo={`${documento} · ${generoTexto}`}
        badgeEstado={{
          texto: esBase ? 'BASE' : 'REFUERZO',
          variante: esBase ? 'success' : 'primary',
        }}
        detalles={[
          { etiqueta: 'Dorsal', valor: item.dorsal ? `#${item.dorsal}` : 'Sin dorsal' },
          { etiqueta: 'Posición', valor: item.posicion || 'Sin definir' },
        ]}
        acciones={[
          {
            titulo: 'Editar',
            variante: 'outline',
            icono: 'editar',
            onPress: () => abrirModalEditarJugador(item),
          },
          {
            titulo: 'Retirar',
            variante: 'dangerSoft',
            icono: 'cerrar',
            onPress: () => confirmarRetirarJugador(item),
          },
        ]}
      />
    );
  };

  const renderEntrenadorCard = ({ item }) => (
    <DataCard
      avatarTexto={obtenerIniciales(item.nombre, item.apellido)}
      titulo={`${item.nombre} ${item.apellido}`}
      subtitulo={`@${item.nombre_usuario}`}
      badgeEstado={{
        texto: ETIQUETA_ROL_TECNICO[item.rol_cuerpo_tecnico] || item.rol_cuerpo_tecnico,
        variante: item.rol_cuerpo_tecnico === 'principal' ? 'accent' : 'primary',
      }}
      detalles={[
        {
          etiqueta: 'Función',
          valor:
            OPCIONES_ROL_TECNICO.find((r) => r.valor === item.rol_cuerpo_tecnico)?.etiqueta ||
            item.rol_cuerpo_tecnico,
        },
        {
          etiqueta: 'Estado',
          valor: item.estado === 'activo' ? 'Activo' : item.estado,
        },
      ]}
      acciones={[
        {
          titulo: 'Editar Rol',
          variante: 'outline',
          icono: 'editar',
          onPress: () => abrirModalEditarEntrenador(item),
        },
        {
          titulo: 'Retirar',
          variante: 'dangerSoft',
          icono: 'cerrar',
          onPress: () => confirmarRetirarEntrenador(item),
        },
      ]}
    />
  );

  const renderContenido = () => {
    if (cargandoInicial) {
      return <StateView tipo="loading" titulo="Cargando equipos y temporadas..." />;
    }

    if (error && !equipoSeleccionadoId) {
      return (
        <StateView
          tipo="error"
          titulo="Error al cargar planteles"
          mensaje={error}
          textoAccion="Reintentar"
          onAccion={refrescar}
        />
      );
    }

    if (temporadas.length === 0 || equipos.length === 0) {
      return (
        <StateView
          tipo="empty"
          icono="trofeo"
          titulo={temporadas.length === 0 ? 'Sin temporadas configuradas' : 'Sin equipos activos'}
          mensaje="Crea y activa una temporada y al menos un equipo en Estructura del Club para conformar planteles."
        />
      );
    }

    if (cargandoPlantel && !refrescando) {
      return <StateView tipo="loading" titulo="Cargando conformación del plantel..." />;
    }

    return (
      <FlatList
        data={datosLista}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listaContenido}
        ListHeaderComponent={renderHeaderLista}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={refrescar}
            colors={[COLORS.brandPrimary]}
            tintColor={COLORS.brandPrimary}
          />
        }
        ListEmptyComponent={
          <StateView
            tipo="empty"
            compacto
            icono={subTab === 'jugadores' ? 'jugador' : 'personal'}
            titulo={
              busqueda.trim() !== ''
                ? 'Sin coincidencias'
                : subTab === 'jugadores'
                  ? 'Plantel sin atletas asignados'
                  : 'Sin cuerpo técnico asignado'
            }
            mensaje={
              busqueda.trim() !== ''
                ? 'Prueba con otro criterio de búsqueda.'
                : subTab === 'jugadores'
                  ? 'Presiona (+) para asignar atletas base o refuerzos a este equipo.'
                  : 'Presiona (+) para asignar entrenadores al cuerpo técnico de este equipo.'
            }
          />
        }
        renderItem={subTab === 'jugadores' ? renderJugadorCard : renderEntrenadorCard}
      />
    );
  };

  return (
    <View style={styles.pantalla}>
      <Toast
        visible={toast.visible}
        mensaje={toast.mensaje}
        tipo={toast.tipo}
        onCerrar={ocultarToast}
      />

      <ScreenHeader
        variante="compact"
        titulo="Planteles y Cuerpo Técnico"
        subtitulo={subtituloHeader}
        onVolver={onVolver}
        onCerrarSesion={onCerrarSesion}
        subTabs={[
          { id: 'jugadores', etiqueta: 'Jugadores', conteo: jugadoresPlantel.length },
          { id: 'cuerpo_tecnico', etiqueta: 'Cuerpo Técnico', conteo: cuerpoTecnico.length },
        ]}
        subTabActiva={subTab}
        onCambiarSubTab={setSubTab}
      />

      <SearchFilterBar
        busqueda={busqueda}
        onCambiarBusqueda={setBusqueda}
        placeholder={
          subTab === 'jugadores'
            ? 'Buscar por atleta, dorsal o posición...'
            : 'Buscar por entrenador o rol técnico...'
        }
        selectores={[
          {
            etiqueta: 'Equipo / Plantel',
            valor: equipoSeleccionadoId,
            opciones: opcionesEquipos,
            onSeleccionar: setEquipoSeleccionadoId,
            tituloModal: 'Seleccionar Equipo',
          },
          {
            etiqueta: 'Temporada',
            valor: temporadaSeleccionadaId,
            opciones: opcionesTemporadas,
            onSeleccionar: setTemporadaSeleccionadaId,
            tituloModal: 'Seleccionar Temporada',
          },
        ]}
      />

      {renderContenido()}

      {puedeCrear && (
        <FloatingActionButton
          onPress={
            subTab === 'jugadores' ? abrirModalAsignarJugador : abrirModalAsignarEntrenador
          }
          accessibilityLabel={
            subTab === 'jugadores' ? 'Asignar atleta al plantel' : 'Asignar entrenador al plantel'
          }
        />
      )}

      {/* Modal Asignar / Editar Atleta en Plantel */}
      <FormModal
        visible={modalJugadorVisible}
        titulo={jugadorEditando ? 'Editar Asignación' : 'Asignar Atleta al Plantel'}
        subtitulo={
          jugadorEditando
            ? `${jugadorEditando.nombre} ${jugadorEditando.apellido}`
            : `${equipoSeleccionado?.nombre || ''} · ${temporadaSeleccionada?.nombre || ''}`
        }
        textoGuardar={jugadorEditando ? 'Guardar Cambios' : 'Asignar Atleta'}
        cargando={guardando}
        deshabilitadoGuardar={!formJugadorValido}
        errorGeneral={errorModalJugador}
        onGuardar={guardarJugadorModal}
        onCerrar={() => setModalJugadorVisible(false)}
      >
        {!jugadorEditando && (
          <View style={styles.grupoCampo}>
            <Text style={styles.etiquetaCampo}>Atleta Activo *</Text>
            <Select
              valor={idJugadorForm}
              opciones={opcionesAtletasDisponibles}
              onSeleccionar={setIdJugadorForm}
              tituloModal="Seleccionar Atleta"
              placeholder={
                opcionesAtletasDisponibles.length === 0
                  ? 'No hay atletas disponibles para asignar'
                  : 'Seleccionar atleta'
              }
              deshabilitado={opcionesAtletasDisponibles.length === 0}
            />
          </View>
        )}

        <View style={styles.grupoCampo}>
          <Text style={styles.etiquetaCampo}>Tipo de Asignación *</Text>
          <Select
            valor={tipoAsignacionForm}
            opciones={OPCIONES_TIPO_ASIGNACION}
            onSeleccionar={setTipoAsignacionForm}
            tituloModal="Tipo de Asignación"
          />
        </View>

        <Input
          label="Dorsal (opcional)"
          value={dorsalForm}
          onChangeText={manejarCambioDorsal}
          placeholder="Ej. 10 o 10B"
          autoCapitalize="characters"
          maxLength={5}
          mostrarContador={true}
          error={errorDorsal}
          regla="Alfanumérico en mayúsculas, máx. 5 caracteres sin espacios"
        />

        <Input
          label="Posición (opcional)"
          value={posicionForm}
          onChangeText={manejarCambioPosicion}
          placeholder="Ej. Mediocampista, Portero..."
          autoCapitalize="words"
          maxLength={30}
          mostrarContador={true}
          error={errorPosicion}
          regla="Solo letras, espacios y guiones (máx. 30 caracteres)"
        />
      </FormModal>

      {/* Modal Asignar / Editar Cuerpo Técnico */}
      <FormModal
        visible={modalEntrenadorVisible}
        titulo={entrenadorEditando ? 'Editar Rol Técnico' : 'Asignar Cuerpo Técnico'}
        subtitulo={
          entrenadorEditando
            ? `${entrenadorEditando.nombre} ${entrenadorEditando.apellido}`
            : `${equipoSeleccionado?.nombre || ''} · ${temporadaSeleccionada?.nombre || ''}`
        }
        textoGuardar={entrenadorEditando ? 'Actualizar Rol' : 'Asignar Entrenador'}
        cargando={guardando}
        deshabilitadoGuardar={!formEntrenadorValido}
        errorGeneral={errorModalEntrenador}
        onGuardar={guardarEntrenadorModal}
        onCerrar={() => setModalEntrenadorVisible(false)}
      >
        {!entrenadorEditando && (
          <View style={styles.grupoCampo}>
            <Text style={styles.etiquetaCampo}>Entrenador Activo *</Text>
            <Select
              valor={idUsuarioForm}
              opciones={opcionesEntrenadoresDisponibles}
              onSeleccionar={setIdUsuarioForm}
              tituloModal="Seleccionar Entrenador"
              placeholder={
                opcionesEntrenadoresDisponibles.length === 0
                  ? 'No hay entrenadores disponibles para asignar'
                  : 'Seleccionar entrenador'
              }
              deshabilitado={opcionesEntrenadoresDisponibles.length === 0}
            />
          </View>
        )}

        <View style={styles.grupoCampo}>
          <Text style={styles.etiquetaCampo}>Rol en Cuerpo Técnico *</Text>
          <Select
            valor={rolTecnicoForm}
            opciones={OPCIONES_ROL_TECNICO}
            onSeleccionar={setRolTecnicoForm}
            tituloModal="Seleccionar Rol Técnico"
          />
        </View>
      </FormModal>

      {/* Confirmación de Retiro del Plantel */}
      <ConfirmBottomSheet
        visible={confirmacion.visible}
        titulo={confirmacion.titulo}
        mensaje={confirmacion.mensaje}
        textoConfirmar={confirmacion.textoConfirmar}
        esDestructivo={true}
        cargando={guardando}
        onConfirmar={confirmacion.onConfirmar}
        onCancelar={() => setConfirmacion((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORS.bgCanvas,
  },
  listaContenido: {
    padding: SPACING.base,
    paddingBottom: 130,
    gap: SPACING.md,
  },
  filaMetricas: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.xs,
  },
  grupoCampo: {
    marginBottom: SPACING.base,
  },
  etiquetaCampo: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
});

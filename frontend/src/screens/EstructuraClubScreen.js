// src/screens/EstructuraClubScreen.js
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { COLORS, SPACING, RADIUS, SHADOWS, TYPOGRAPHY } from '../theme/tokens';
import { Input } from '../components/Input';
import { Toast } from '../components/Toast';
import { ConfirmBottomSheet } from '../components/ConfirmBottomSheet';
import { CalendarPickerModal } from '../components/CalendarPickerModal';
import { Select } from '../components/Select';
import { ScreenHeader } from '../components/ScreenHeader';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { DataCard } from '../components/DataCard';
import { Badge } from '../components/Badge';
import { StateView } from '../components/StateView';
import { FloatingActionButton } from '../components/FloatingActionButton';
import { FormModal } from '../components/FormModal';
import { ToggleCheck } from '../components/ToggleCheck';
import { IconoCalendario, IconoTrofeo, IconoAlerta } from '../components/Icons';
import { useEstructuraClub } from '../hooks/useEstructuraClub';
import {
  validarNombreTemporada,
  validarAnioDeportivo,
  validarAnioBaseCategoria,
  validarNombreCategoria,
  validarNombreEquipo,
  validarCoherenciaCategoria,
  calcularSubDesdeAnioBase,
  calcularAnioBaseDesdeSub,
  extraerNumeroSub,
} from '../utils/validators';

const FILTROS_MODALIDAD = [
  { id: 'todas', etiqueta: 'Todas' },
  { id: 'futbol_campo', etiqueta: 'Fútbol Campo' },
  { id: 'futbol_sala', etiqueta: 'Fútbol Sala' },
];

const OPCIONES_PERIODO = [
  { valor: 'apertura', etiqueta: 'Apertura', etiquetaCorta: 'Apertura' },
  { valor: 'clausura', etiqueta: 'Clausura', etiquetaCorta: 'Clausura' },
  { valor: 'anual', etiqueta: 'Anual', etiquetaCorta: 'Anual' },
];

const OPCIONES_MODALIDAD = [
  { valor: 'futbol_campo', etiqueta: 'Fútbol Campo', etiquetaCorta: 'Fútbol Campo' },
  { valor: 'futbol_sala', etiqueta: 'Fútbol Sala', etiquetaCorta: 'Fútbol Sala' },
];

const OPCIONES_GENERO_EQUIPO = [
  { valor: 'masculino', etiqueta: 'Masculino', etiquetaCorta: 'Masculino' },
  { valor: 'femenino', etiqueta: 'Femenino', etiquetaCorta: 'Femenino' },
  { valor: 'mixto', etiqueta: 'Mixto', etiquetaCorta: 'Mixto' },
];

export const EstructuraClubScreen = React.memo(({
  usuarioActual,
  onVolver,
  onCerrarSesion,
}) => {
  const [subTab, setSubTab] = useState('temporadas'); // 'temporadas' | 'categorias' | 'equipos'

  const {
    temporadas,
    temporadaActiva,
    categorias,
    equipos,
    cargando,
    guardando,
    error,
    filtroModalidad,
    setFiltroModalidad,
    filtroCategoriaEquipo,
    setFiltroCategoriaEquipo,
    cargarTodo,
    crearTemporada,
    actualizarTemporada,
    activarTemporada,
    crearCategoria,
    actualizarCategoria,
    cambiarEstadoCategoria,
    crearEquipo,
    actualizarEquipo,
    cambiarEstadoEquipo,
  } = useEstructuraClub();

  // Estados de retroalimentación
  const [toast, setToast] = useState({ visible: false, mensaje: '', tipo: 'success' });
  const mostrarToast = (mensaje, tipo = 'success') => setToast({ visible: true, mensaje, tipo });

  const [sheetConfirmar, setSheetConfirmar] = useState({
    visible: false,
    titulo: '',
    mensaje: '',
    textoConfirmar: 'Confirmar',
    esDestructivo: false,
    onConfirmar: () => {},
  });

  // Modales
  const [modalTemporada, setModalTemporada] = useState({ visible: false, modo: 'crear', data: null });
  const [modalCategoria, setModalCategoria] = useState({ visible: false, modo: 'crear', data: null });
  const [modalEquipo, setModalEquipo] = useState({ visible: false, modo: 'crear', data: null });
  const [calendarioModal, setCalendarioModal] = useState({ visible: false, campo: null });

  // Formularios temporales
  const [formTemporada, setFormTemporada] = useState({
    nombre: '',
    anio: new Date().getFullYear().toString(),
    periodo: 'anual',
    esActiva: false,
    fechaInicio: '',
    fechaFin: '',
  });

  const [formCategoria, setFormCategoria] = useState({
    nombre: '',
    modalidad: 'futbol_campo',
    anioBase: '',
    estado: 'activo',
  });

  const [formEquipo, setFormEquipo] = useState({
    idCategoria: '',
    nombre: '',
    genero: 'masculino',
    estado: 'activo',
  });

  // Estados de interacción para validar en tiempo real
  const [tempNombreTocado, setTempNombreTocado] = useState(false);
  const [tempAnioTocado, setTempAnioTocado] = useState(false);
  const [catNombreTocado, setCatNombreTocado] = useState(false);
  const [eqNombreTocado, setEqNombreTocado] = useState(false);

  // Abrir Modal Temporada
  const abrirModalTemporada = (item = null) => {
    setTempNombreTocado(false);
    setTempAnioTocado(false);
    if (item) {
      setFormTemporada({
        nombre: item.nombre,
        anio: item.anio.toString(),
        periodo: item.periodo,
        esActiva: item.es_activa,
        fechaInicio: item.fecha_inicio || '',
        fechaFin: item.fecha_fin || '',
      });
      setModalTemporada({ visible: true, modo: 'editar', data: item });
    } else {
      const anioActual = new Date().getFullYear();
      setFormTemporada({
        nombre: `Temporada ${anioActual}`,
        anio: anioActual.toString(),
        periodo: 'anual',
        esActiva: temporadas.length === 0,
        fechaInicio: `${anioActual}-01-15`,
        fechaFin: `${anioActual}-12-15`,
      });
      setModalTemporada({ visible: true, modo: 'crear', data: null });
    }
  };

  // Abrir Modal Categoría
  const abrirModalCategoria = (item = null) => {
    setCatNombreTocado(false);
    if (item) {
      setFormCategoria({
        nombre: item.nombre,
        modalidad: item.modalidad,
        anioBase: item.anio_base ? item.anio_base.toString() : '',
        estado: item.estado,
      });
      setModalCategoria({ visible: true, modo: 'editar', data: item });
    } else {
      setFormCategoria({
        nombre: '',
        modalidad: 'futbol_campo',
        anioBase: '',
        estado: 'activo',
      });
      setModalCategoria({ visible: true, modo: 'crear', data: null });
    }
  };

  // Abrir Modal Equipo
  const abrirModalEquipo = (item = null) => {
    setEqNombreTocado(false);
    const primeraCat = categorias.find((c) => c.estado === 'activo')?.id || '';
    if (item) {
      setFormEquipo({
        idCategoria: item.id_categoria,
        nombre: item.nombre,
        genero: item.genero,
        estado: item.estado,
      });
      setModalEquipo({ visible: true, modo: 'editar', data: item });
    } else {
      setFormEquipo({
        idCategoria: filtroCategoriaEquipo !== 'todas' ? filtroCategoriaEquipo : primeraCat,
        nombre: '',
        genero: 'masculino',
        estado: 'activo',
      });
      setModalEquipo({ visible: true, modo: 'crear', data: null });
    }
  };

  // Guardar Temporada
  const handleGuardarTemporada = async () => {
    if (!formTemporada.nombre.trim() || !formTemporada.fechaInicio.trim()) {
      mostrarToast('Nombre y Fecha de Inicio son obligatorios.', 'error');
      return;
    }

    if (modalTemporada.modo === 'crear') {
      const res = await crearTemporada(formTemporada);
      if (res.exito) {
        setModalTemporada({ visible: false, modo: 'crear', data: null });
        mostrarToast('Temporada creada exitosamente.', 'success');
      } else {
        mostrarToast(res.error, 'error');
      }
    } else {
      const res = await actualizarTemporada(modalTemporada.data.id, formTemporada);
      if (res.exito) {
        setModalTemporada({ visible: false, modo: 'crear', data: null });
        mostrarToast('Temporada actualizada correctamente.', 'success');
      } else {
        mostrarToast(res.error, 'error');
      }
    }
  };

  // Activar Temporada con ConfirmBottomSheet
  const handleSolicitarActivarTemporada = (item) => {
    setSheetConfirmar({
      visible: true,
      titulo: '¿Activar Temporada?',
      mensaje: `Al activar "${item.nombre}", se convertirá en la temporada vigente y se desactivará cualquier otra temporada activa.`,
      textoConfirmar: 'Activar Temporada',
      esDestructivo: false,
      onConfirmar: async () => {
        setSheetConfirmar((prev) => ({ ...prev, visible: false }));
        const res = await activarTemporada(item.id);
        if (res.exito) {
          mostrarToast(`"${item.nombre}" es ahora la temporada activa.`, 'success');
        } else {
          mostrarToast(res.error, 'error');
        }
      },
    });
  };

  // Año de referencia deportivo para categorías (temporada activa, primera temporada o año actual)
  const anioReferencia = temporadaActiva?.anio
    ? parseInt(temporadaActiva.anio, 10)
    : (temporadas.length > 0 && temporadas[0]?.anio
        ? parseInt(temporadas[0].anio, 10)
        : new Date().getFullYear());

  // Validación reactiva en tiempo real para todos los inputs
  const valNombreTemporada = validarNombreTemporada(formTemporada.nombre);
  const errorNombreTemporada =
    tempNombreTocado || formTemporada.nombre.length > 0
      ? (valNombreTemporada.valido ? null : valNombreTemporada.mensaje)
      : null;

  const valAnioTemporada = validarAnioDeportivo(formTemporada.anio);
  const errorAnioTemporada =
    tempAnioTocado || formTemporada.anio.length > 0
      ? (valAnioTemporada.valido ? null : valAnioTemporada.mensaje)
      : null;

  const temporadaEsValida =
    valNombreTemporada.valido &&
    valAnioTemporada.valido &&
    Boolean(formTemporada.fechaInicio.trim());

  const valNombreCat = validarNombreCategoria(formCategoria.nombre);
  const errorNombreCategoria =
    catNombreTocado || formCategoria.nombre.length > 0
      ? (valNombreCat.valido ? null : valNombreCat.mensaje)
      : null;

  const valAnioBaseCat = validarAnioBaseCategoria(formCategoria.anioBase, anioReferencia);
  const errorAnioBaseCategoria =
    formCategoria.anioBase.length > 0
      ? (valAnioBaseCat.valido ? null : valAnioBaseCat.mensaje)
      : null;

  const valNombreEq = validarNombreEquipo(formEquipo.nombre);
  const errorNombreEquipo =
    eqNombreTocado || formEquipo.nombre.length > 0
      ? (valNombreEq.valido ? null : valNombreEq.mensaje)
      : null;

  // Coherencia deportiva entre nombre de categoría (Sub-X) y año de nacimiento base
  const coherenciaCategoria = validarCoherenciaCategoria(
    formCategoria.nombre,
    formCategoria.anioBase,
    anioReferencia
  );

  const categoriaEsValida = valNombreCat.valido && valAnioBaseCat.valido && coherenciaCategoria.valida;
  const equipoEsValido = Boolean(formEquipo.idCategoria) && valNombreEq.valido;

  // Manejo reactivo de cambios en Nombre de Categoría
  const manejarCambioNombreCategoria = (texto) => {
    setCatNombreTocado(true);
    setFormCategoria((prev) => {
      const nuevo = { ...prev, nombre: texto };
      // Si el año base está vacío y el usuario teclea "Sub-X" o "Sub X", sugerir el año de nacimiento base automáticamente
      if (!prev.anioBase || prev.anioBase.trim() === '') {
        const sub = extraerNumeroSub(texto);
        if (sub) {
          const anioSugerido = calcularAnioBaseDesdeSub(sub, anioReferencia);
          if (anioSugerido) {
            nuevo.anioBase = anioSugerido.toString();
          }
        }
      }
      return nuevo;
    });
  };

  // Manejo reactivo de cambios en Año Base
  const manejarCambioAnioBaseCategoria = (texto) => {
    const soloDigitos = texto.replace(/[^0-9]/g, '').slice(0, 4);
    setFormCategoria((prev) => {
      const nuevo = { ...prev, anioBase: soloDigitos };
      // Cuando alcanza 4 dígitos válidos (ej. 2016), autocalcular y sugerir la categoría Sub correspondiente
      if (soloDigitos.length === 4) {
        const subSugerida = calcularSubDesdeAnioBase(soloDigitos, anioReferencia);
        if (subSugerida) {
          const esSubVacioOAuto = !prev.nombre.trim() || /^sub[\s-]?\d+/i.test(prev.nombre.trim());
          if (esSubVacioOAuto) {
            nuevo.nombre = `Sub-${subSugerida}`;
          }
        }
      }
      return nuevo;
    });
  };

  // Guardar Categoría
  const handleGuardarCategoria = async () => {
    const valNombre = validarNombreCategoria(formCategoria.nombre);
    if (!valNombre.valido) {
      mostrarToast(valNombre.mensaje, 'error');
      return;
    }

    if (!coherenciaCategoria.valida) {
      mostrarToast(
        `Incoherencia deportiva: En ${anioReferencia}, los nacidos en ${formCategoria.anioBase} corresponden a Sub-${coherenciaCategoria.subSugerida}. Corrige el nombre o el año antes de guardar.`,
        'error'
      );
      return;
    }

    if (modalCategoria.modo === 'crear') {
      const res = await crearCategoria(formCategoria);
      if (res.exito) {
        setModalCategoria({ visible: false, modo: 'crear', data: null });
        mostrarToast('Categoría creada exitosamente.', 'success');
      } else {
        mostrarToast(res.error, 'error');
      }
    } else {
      const res = await actualizarCategoria(modalCategoria.data.id, formCategoria);
      if (res.exito) {
        setModalCategoria({ visible: false, modo: 'crear', data: null });
        mostrarToast('Categoría actualizada correctamente.', 'success');
      } else {
        mostrarToast(res.error, 'error');
      }
    }
  };

  // Cambiar Estado Categoría
  const handleToggleEstadoCategoria = (item) => {
    const nuevoEstado = item.estado === 'activo' ? 'inactivo' : 'activo';
    setSheetConfirmar({
      visible: true,
      titulo: nuevoEstado === 'inactivo' ? '¿Desactivar Categoría?' : '¿Activar Categoría?',
      mensaje:
        nuevoEstado === 'inactivo'
          ? `Al desactivar "${item.nombre}", no podrás crear nuevos equipos en ella.`
          : `Al activar "${item.nombre}", volverá a estar disponible para planteles.`,
      textoConfirmar: nuevoEstado === 'inactivo' ? 'Desactivar' : 'Activar',
      esDestructivo: nuevoEstado === 'inactivo',
      onConfirmar: async () => {
        setSheetConfirmar((prev) => ({ ...prev, visible: false }));
        const res = await cambiarEstadoCategoria(item.id, nuevoEstado);
        if (res.exito) {
          mostrarToast(`Categoría "${item.nombre}" actualizada a ${nuevoEstado}.`, 'success');
        } else {
          mostrarToast(res.error, 'error');
        }
      },
    });
  };

  // Guardar Equipo
  const handleGuardarEquipo = async () => {
    if (!formEquipo.idCategoria) {
      mostrarToast('Debes seleccionar una categoría para el equipo.', 'error');
      return;
    }

    const valNombre = validarNombreEquipo(formEquipo.nombre);
    if (!valNombre.valido) {
      mostrarToast(valNombre.mensaje, 'error');
      return;
    }

    if (modalEquipo.modo === 'crear') {
      const res = await crearEquipo(formEquipo);
      if (res.exito) {
        setModalEquipo({ visible: false, modo: 'crear', data: null });
        mostrarToast('Equipo registrado exitosamente.', 'success');
      } else {
        mostrarToast(res.error, 'error');
      }
    } else {
      const res = await actualizarEquipo(modalEquipo.data.id, formEquipo);
      if (res.exito) {
        setModalEquipo({ visible: false, modo: 'crear', data: null });
        mostrarToast('Equipo actualizado correctamente.', 'success');
      } else {
        mostrarToast(res.error, 'error');
      }
    }
  };

  // Cambiar Estado Equipo
  const handleToggleEstadoEquipo = (item) => {
    const nuevoEstado = item.estado === 'activo' ? 'inactivo' : 'activo';
    setSheetConfirmar({
      visible: true,
      titulo: nuevoEstado === 'inactivo' ? '¿Desactivar Equipo?' : '¿Activar Equipo?',
      mensaje: `Cambiarás el estado del equipo "${item.nombre}" a ${nuevoEstado}.`,
      textoConfirmar: nuevoEstado === 'inactivo' ? 'Desactivar' : 'Activar',
      esDestructivo: nuevoEstado === 'inactivo',
      onConfirmar: async () => {
        setSheetConfirmar((prev) => ({ ...prev, visible: false }));
        const res = await cambiarEstadoEquipo(item.id, nuevoEstado);
        if (res.exito) {
          mostrarToast(`Equipo "${item.nombre}" marcado como ${nuevoEstado}.`, 'success');
        } else {
          mostrarToast(res.error, 'error');
        }
      },
    });
  };

  const filtrosCategoriaEquipo = useMemo(
    () => [
      { id: 'todas', etiqueta: 'Todas' },
      ...categorias.map((cat) => ({
        id: cat.id,
        etiqueta: `${cat.nombre} (${cat.modalidad === 'futbol_sala' ? 'Sala' : 'Campo'})`,
      })),
    ],
    [categorias]
  );

  const opcionesCategoriaSelect = useMemo(
    () =>
      categorias.map((c) => ({
        valor: c.id,
        etiqueta: `${c.nombre} (${c.modalidad === 'futbol_sala' ? 'Fútbol Sala' : 'Fútbol Campo'})`,
        etiquetaCorta: `${c.nombre} (${c.modalidad === 'futbol_sala' ? 'Sala' : 'Campo'})`,
      })),
    [categorias]
  );

  return (
    <View style={styles.pantalla}>
      <Toast
        visible={toast.visible}
        mensaje={toast.mensaje}
        tipo={toast.tipo}
        onCerrar={() => setToast((prev) => ({ ...prev, visible: false }))}
      />

      <ScreenHeader
        variante="compact"
        titulo="Estructura del Club"
        subtitulo={usuarioActual?.academia_nombre || 'Obelisco FC'}
        onVolver={onVolver}
        onCerrarSesion={onCerrarSesion}
        subTabs={[
          { id: 'temporadas', etiqueta: 'Temporadas', conteo: temporadas.length },
          { id: 'categorias', etiqueta: 'Categorías', conteo: categorias.length },
          { id: 'equipos', etiqueta: 'Equipos', conteo: equipos.length },
        ]}
        subTabActiva={subTab}
        onCambiarSubTab={setSubTab}
      />

      {subTab === 'categorias' && (
        <SearchFilterBar
          filtrosPildora={FILTROS_MODALIDAD}
          filtroActivo={filtroModalidad}
          onSeleccionarFiltro={setFiltroModalidad}
        />
      )}

      {subTab === 'equipos' && (
        <SearchFilterBar
          filtrosPildora={filtrosCategoriaEquipo}
          filtroActivo={filtroCategoriaEquipo}
          onSeleccionarFiltro={setFiltroCategoriaEquipo}
        />
      )}

      {/* Contenido Principal con Pull-To-Refresh */}
      <ScrollView
        style={styles.cuerpoScroll}
        contentContainerStyle={styles.scrollContenido}
        refreshControl={
          <RefreshControl
            refreshing={cargando}
            onRefresh={() => cargarTodo(true)}
            tintColor={COLORS.brandPrimary}
            colors={[COLORS.brandPrimary]}
          />
        }
      >
        {/* ================= PESTAÑA: TEMPORADAS ================= */}
        {subTab === 'temporadas' && (
          <View style={styles.seccionContenido}>
            {/* Tarjeta Hero de Temporada Activa */}
            {temporadaActiva ? (
              <View style={styles.tarjetaTemporadaActiva}>
                <View style={styles.filaTemporadaActivaHeader}>
                  <View style={styles.iconoTrofeoContenedor}>
                    <IconoTrofeo size={22} color={COLORS.brandPrimary} />
                  </View>
                  <View style={styles.infoTemporadaActiva}>
                    <Badge texto="TEMPORADA VIGENTE" variante="accent" style={styles.badgeVigente} />
                    <Text style={styles.tituloTemporadaActiva}>{temporadaActiva.nombre}</Text>
                  </View>
                </View>

                <View style={styles.separadorTarjeta} />

                <View style={styles.filaDatosTemporada}>
                  <View style={styles.columnaDato}>
                    <Text style={styles.etiquetaDato}>Año:</Text>
                    <Text style={styles.valorDato}>{temporadaActiva.anio}</Text>
                  </View>
                  <View style={styles.columnaDato}>
                    <Text style={styles.etiquetaDato}>Período:</Text>
                    <Text style={styles.valorDato}>
                      {temporadaActiva.periodo ? temporadaActiva.periodo.toUpperCase() : 'ANUAL'}
                    </Text>
                  </View>
                  <View style={styles.columnaDato}>
                    <Text style={styles.etiquetaDato}>Inicio:</Text>
                    <Text style={styles.valorDato}>{temporadaActiva.fecha_inicio}</Text>
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.avisoSinTemporadaActiva}>
                <Text style={styles.tituloAvisoSinTemp}>Sin Temporada Activa</Text>
                <Text style={styles.cuerpoAvisoSinTemp}>
                  El club no tiene una temporada deportiva activa en este momento. Activa una temporada existente o crea una nueva con (+).
                </Text>
              </View>
            )}

            <Text style={styles.tituloListado}>Historial de Temporadas</Text>

            {temporadas.length === 0 && !cargando ? (
              <StateView
                tipo="empty"
                compacto
                titulo="Sin temporadas registradas"
                mensaje="Presiona (+) para registrar el primer ciclo deportivo."
              />
            ) : (
              temporadas.map((item) => {
                const esLaActiva = item.es_activa;
                const acciones = [];
                if (!esLaActiva) {
                  acciones.push({
                    titulo: 'Activar',
                    variante: 'primarySoft',
                    onPress: () => handleSolicitarActivarTemporada(item),
                  });
                }
                acciones.push({
                  titulo: 'Editar',
                  variante: 'outline',
                  icono: 'editar',
                  onPress: () => abrirModalTemporada(item),
                });

                return (
                  <DataCard
                    key={item.id}
                    titulo={item.nombre}
                    subtitulo={`Año ${item.anio} • ${item.periodo?.toUpperCase() || 'ANUAL'}`}
                    badgeEstado={{
                      texto: esLaActiva ? 'Vigente' : 'Inactiva',
                      variante: esLaActiva ? 'success' : 'neutral',
                      icono: esLaActiva ? 'check' : null,
                    }}
                    detalles={[
                      {
                        etiqueta: 'Rango',
                        valor: `${item.fecha_inicio} ${item.fecha_fin ? `al ${item.fecha_fin}` : '(En curso)'}`,
                      },
                    ]}
                    acciones={acciones}
                  />
                );
              })
            )}
          </View>
        )}

        {/* ================= PESTAÑA: CATEGORÍAS ================= */}
        {subTab === 'categorias' && (
          <View style={styles.seccionContenido}>
            <Text style={styles.tituloListado}>Categorías Formativas</Text>

            {categorias.length === 0 && !cargando ? (
              <StateView
                tipo="empty"
                compacto
                titulo="Sin categorías registradas"
                mensaje="Presiona (+) para crear una categoría formativa."
              />
            ) : (
              categorias.map((item) => {
                const esActivo = item.estado === 'activo';
                const esSala = item.modalidad === 'futbol_sala';
                return (
                  <DataCard
                    key={item.id}
                    titulo={item.nombre}
                    subtitulo={item.anio_base ? `Nacidos en ${item.anio_base}` : 'Edad libre / Sin año base'}
                    badgeEstado={{
                      texto: esActivo ? 'Activa' : 'Inactiva',
                      variante: esActivo ? 'success' : 'danger',
                      onPress: () => handleToggleEstadoCategoria(item),
                    }}
                    badgesSecundarios={[
                      {
                        texto: esSala ? 'FÚTSAL' : 'CAMPO',
                        variante: esSala ? 'accent' : 'primary',
                      },
                      {
                        texto: `${item.total_equipos ?? 0} ${item.total_equipos === 1 ? 'equipo' : 'equipos'}`,
                        variante: 'neutral',
                      },
                    ]}
                    acciones={[
                      {
                        titulo: 'Editar',
                        variante: 'outline',
                        icono: 'editar',
                        onPress: () => abrirModalCategoria(item),
                      },
                      {
                        titulo: esActivo ? 'Desactivar' : 'Activar',
                        variante: esActivo ? 'dangerSoft' : 'successSoft',
                        onPress: () => handleToggleEstadoCategoria(item),
                      },
                    ]}
                  />
                );
              })
            )}
          </View>
        )}

        {/* ================= PESTAÑA: EQUIPOS ================= */}
        {subTab === 'equipos' && (
          <View style={styles.seccionContenido}>
            <Text style={styles.tituloListado}>Planteles Deportivos</Text>

            {equipos.length === 0 && !cargando ? (
              <StateView
                tipo="empty"
                compacto
                titulo="Sin equipos en este filtro"
                mensaje="Presiona (+) para registrar un nuevo plantel deportivo."
              />
            ) : (
              equipos.map((item) => {
                const esActivo = item.estado === 'activo';
                return (
                  <DataCard
                    key={item.id}
                    titulo={item.nombre}
                    subtitulo={`${item.categoria_nombre} • ${item.categoria_modalidad === 'futbol_sala' ? 'Fútbol Sala' : 'Fútbol Campo'}`}
                    badgeEstado={{
                      texto: esActivo ? 'Activo' : 'Inactivo',
                      variante: esActivo ? 'success' : 'danger',
                      onPress: () => handleToggleEstadoEquipo(item),
                    }}
                    badgesSecundarios={[
                      {
                        texto: item.genero ? item.genero.toUpperCase() : 'MASCULINO',
                        variante: 'neutral',
                      },
                    ]}
                    acciones={[
                      {
                        titulo: 'Editar',
                        variante: 'outline',
                        icono: 'editar',
                        onPress: () => abrirModalEquipo(item),
                      },
                      {
                        titulo: esActivo ? 'Desactivar' : 'Activar',
                        variante: esActivo ? 'dangerSoft' : 'successSoft',
                        onPress: () => handleToggleEstadoEquipo(item),
                      },
                    ]}
                  />
                );
              })
            )}
          </View>
        )}
      </ScrollView>

      <FloatingActionButton
        onPress={() => {
          if (subTab === 'temporadas') abrirModalTemporada();
          else if (subTab === 'categorias') abrirModalCategoria();
          else abrirModalEquipo();
        }}
        accessibilityLabel="Crear nuevo registro"
      />

      {/* ================= MODAL TEMPORADA ================= */}
      <FormModal
        visible={modalTemporada.visible}
        titulo={modalTemporada.modo === 'crear' ? 'Nueva Temporada' : 'Editar Temporada'}
        subtitulo="Ciclo deportivo anual o por torneo"
        textoGuardar="Guardar"
        cargando={guardando}
        deshabilitadoGuardar={!temporadaEsValida}
        onGuardar={handleGuardarTemporada}
        onCerrar={() => setModalTemporada({ visible: false, modo: 'crear', data: null })}
      >
        <Input
          label="Nombre de la Temporada *"
          value={formTemporada.nombre}
          onChangeText={(t) => {
            setTempNombreTocado(true);
            setFormTemporada({ ...formTemporada, nombre: t });
          }}
          placeholder="Ej. Temporada 2026-I"
          error={errorNombreTemporada}
          regla="Obligatorio. Entre 3 y 50 caracteres"
          maxLength={50}
        />

        <Input
          label="Año Deportivo *"
          value={formTemporada.anio}
          onChangeText={(t) => {
            setTempAnioTocado(true);
            setFormTemporada({ ...formTemporada, anio: t.replace(/[^0-9]/g, '') });
          }}
          placeholder="2026"
          error={errorAnioTemporada}
          regla="Obligatorio. 4 dígitos (2020 - 2100)"
          keyboardType="numeric"
          maxLength={4}
        />

        <View style={styles.campoSelector}>
          <Text style={styles.etiquetaCampo}>Período *</Text>
          <Select
            valor={formTemporada.periodo}
            opciones={OPCIONES_PERIODO}
            onSeleccionar={(p) => setFormTemporada({ ...formTemporada, periodo: p })}
            tituloModal="Seleccionar Período"
          />
        </View>

        <View style={styles.contenedorCampoFecha}>
          <Text style={styles.etiquetaCampo}>Fecha de Inicio *</Text>
          <TouchableOpacity
            style={styles.campoFechaBoton}
            onPress={() => setCalendarioModal({ visible: true, campo: 'fechaInicio' })}
            activeOpacity={0.7}
          >
            <IconoCalendario size={18} color={COLORS.brandPrimary} />
            <Text
              style={[
                styles.textoCampoFecha,
                !formTemporada.fechaInicio && styles.textoCampoFechaPlaceholder,
              ]}
            >
              {formTemporada.fechaInicio || 'Toca para seleccionar fecha'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.contenedorCampoFecha}>
          <View style={styles.filaEtiquetaFechaFin}>
            <Text style={styles.etiquetaCampo}>Fecha de Fin (Opcional)</Text>
            {Boolean(formTemporada.fechaFin) && (
              <TouchableOpacity
                onPress={() => setFormTemporada({ ...formTemporada, fechaFin: '' })}
                activeOpacity={0.7}
              >
                <Text style={styles.textoLimpiarFecha}>Limpiar</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={styles.campoFechaBoton}
            onPress={() => setCalendarioModal({ visible: true, campo: 'fechaFin' })}
            activeOpacity={0.7}
          >
            <IconoCalendario size={18} color={COLORS.textSecondary} />
            <Text
              style={[
                styles.textoCampoFecha,
                !formTemporada.fechaFin && styles.textoCampoFechaPlaceholder,
              ]}
            >
              {formTemporada.fechaFin || 'Sin fecha de fin (En curso)'}
            </Text>
          </TouchableOpacity>
        </View>

        {modalTemporada.modo === 'crear' && (
          <ToggleCheck
            etiqueta="Activar inmediatamente como temporada vigente"
            valor={formTemporada.esActiva}
            onCambiar={(val) => setFormTemporada({ ...formTemporada, esActiva: val })}
          />
        )}
      </FormModal>

      {/* ================= MODAL CATEGORÍA ================= */}
      <FormModal
        visible={modalCategoria.visible}
        titulo={modalCategoria.modo === 'crear' ? 'Nueva Categoría' : 'Editar Categoría'}
        subtitulo="División formativa y coherencia por año base"
        textoGuardar="Guardar"
        cargando={guardando}
        deshabilitadoGuardar={!categoriaEsValida}
        onGuardar={handleGuardarCategoria}
        onCerrar={() => setModalCategoria({ visible: false, modo: 'crear', data: null })}
      >
        <Input
          label="Nombre de Categoría *"
          value={formCategoria.nombre}
          onChangeText={manejarCambioNombreCategoria}
          placeholder="Ej. Sub-11, Sub-13, Libre"
          error={errorNombreCategoria}
          regla="Obligatorio. Letras y números (ej. Sub-11, Libre)"
          maxLength={50}
        />

        <View style={styles.campoSelector}>
          <Text style={styles.etiquetaCampo}>Modalidad Deportiva *</Text>
          <Select
            valor={formCategoria.modalidad}
            opciones={OPCIONES_MODALIDAD}
            onSeleccionar={(m) => setFormCategoria({ ...formCategoria, modalidad: m })}
            tituloModal="Seleccionar Modalidad"
          />
        </View>

        <Input
          label="Año de Nacimiento Base (Opcional)"
          value={formCategoria.anioBase}
          onChangeText={manejarCambioAnioBaseCategoria}
          placeholder="Ej. 2016"
          keyboardType="numeric"
          maxLength={4}
          error={errorAnioBaseCategoria}
          regla={`Opcional. 4 dígitos (sugerido ${anioReferencia - 10} para Sub-11)`}
        />

        {Boolean(coherenciaCategoria.advertencia) && (
          <View style={styles.cajaIncoherencia}>
            <View style={styles.filaHeaderIncoherencia}>
              <IconoAlerta size={16} color={COLORS.warning} />
              <Text style={styles.tituloIncoherencia}>Incoherencia Deportiva</Text>
            </View>
            <Text style={styles.textoIncoherencia}>
              {coherenciaCategoria.advertencia}
            </Text>
            <View style={styles.filaAccionesIncoherencia}>
              <TouchableOpacity
                style={styles.botonAjusteIncoherencia}
                onPress={() => {
                  setFormCategoria((prev) => ({
                    ...prev,
                    nombre: `Sub-${coherenciaCategoria.subSugerida}`,
                  }));
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.textoBotonAjusteIncoherencia}>
                  Ajustar a Sub-{coherenciaCategoria.subSugerida}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.botonAjusteIncoherencia, styles.botonAjusteIncoherenciaSecundario]}
                onPress={() => {
                  setFormCategoria((prev) => ({
                    ...prev,
                    anioBase: coherenciaCategoria.anioSugerido.toString(),
                  }));
                }}
                activeOpacity={0.7}
              >
                <Text style={[styles.textoBotonAjusteIncoherencia, styles.textoBotonAjusteSecundario]}>
                  Cambiar año a {coherenciaCategoria.anioSugerido}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {Boolean(!coherenciaCategoria.advertencia && coherenciaCategoria.info) && (
          <View style={styles.cajaInfoCoherencia}>
            <Text style={styles.textoInfoCoherencia}>{coherenciaCategoria.info}</Text>
          </View>
        )}
      </FormModal>

      {/* ================= MODAL EQUIPO ================= */}
      <FormModal
        visible={modalEquipo.visible}
        titulo={modalEquipo.modo === 'crear' ? 'Nuevo Equipo' : 'Editar Equipo'}
        subtitulo="Plantel competitivo vinculado a una categoría"
        textoGuardar="Guardar"
        cargando={guardando}
        deshabilitadoGuardar={!equipoEsValido}
        onGuardar={handleGuardarEquipo}
        onCerrar={() => setModalEquipo({ visible: false, modo: 'crear', data: null })}
      >
        <View style={styles.campoSelector}>
          <Text style={styles.etiquetaCampo}>Categoría Formativa *</Text>
          <Select
            valor={formEquipo.idCategoria}
            opciones={opcionesCategoriaSelect}
            onSeleccionar={(idCat) => setFormEquipo({ ...formEquipo, idCategoria: idCat })}
            tituloModal="Seleccionar Categoría"
            placeholder="Elegir categoría..."
          />
        </View>

        <Input
          label="Nombre del Equipo / Plantel *"
          value={formEquipo.nombre}
          onChangeText={(t) => {
            setEqNombreTocado(true);
            setFormEquipo({ ...formEquipo, nombre: t });
          }}
          placeholder="Ej. Equipo A, Competición, Rojinegro"
          error={errorNombreEquipo}
          regla="Obligatorio. Al menos una letra (ej. Equipo A)"
          maxLength={50}
        />

        <View style={styles.campoSelector}>
          <Text style={styles.etiquetaCampo}>Género *</Text>
          <Select
            valor={formEquipo.genero}
            opciones={OPCIONES_GENERO_EQUIPO}
            onSeleccionar={(g) => setFormEquipo({ ...formEquipo, genero: g })}
            tituloModal="Seleccionar Género"
          />
        </View>
      </FormModal>

      {/* Selector de Calendario */}
      <CalendarPickerModal
        visible={calendarioModal.visible}
        fechaSeleccionada={
          calendarioModal.campo === 'fechaInicio'
            ? formTemporada.fechaInicio
            : formTemporada.fechaFin
        }
        titulo={
          calendarioModal.campo === 'fechaInicio'
            ? 'Seleccionar Fecha de Inicio'
            : 'Seleccionar Fecha de Fin'
        }
        permitirLimpiar={calendarioModal.campo === 'fechaFin'}
        onConfirmar={(fecha) => {
          if (calendarioModal.campo === 'fechaInicio') {
            setFormTemporada((prev) => ({ ...prev, fechaInicio: fecha }));
          } else {
            setFormTemporada((prev) => ({ ...prev, fechaFin: fecha }));
          }
          setCalendarioModal({ visible: false, campo: null });
        }}
        onCancelar={() => setCalendarioModal({ visible: false, campo: null })}
      />

      {/* ConfirmBottomSheet */}
      <ConfirmBottomSheet
        visible={sheetConfirmar.visible}
        titulo={sheetConfirmar.titulo}
        mensaje={sheetConfirmar.mensaje}
        textoConfirmar={sheetConfirmar.textoConfirmar}
        esDestructivo={sheetConfirmar.esDestructivo}
        cargando={guardando}
        onConfirmar={sheetConfirmar.onConfirmar}
        onCancelar={() => setSheetConfirmar((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORS.bgCanvas,
  },
  cuerpoScroll: {
    flex: 1,
  },
  scrollContenido: {
    padding: SPACING.base,
    paddingBottom: 130,
  },
  seccionContenido: {
    gap: SPACING.md,
  },
  tarjetaTemporadaActiva: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
    borderWidth: 1.5,
    borderColor: COLORS.brandAccent,
    ...SHADOWS.card,
  },
  filaTemporadaActivaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconoTrofeoContenedor: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.brandAccentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  infoTemporadaActiva: {
    flex: 1,
  },
  badgeVigente: {
    marginBottom: SPACING.xs,
  },
  tituloTemporadaActiva: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  separadorTarjeta: {
    height: 1,
    backgroundColor: COLORS.borderSubtle,
    marginVertical: SPACING.md,
  },
  filaDatosTemporada: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  columnaDato: {
    flex: 1,
  },
  etiquetaDato: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginBottom: 2,
  },
  valorDato: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  avisoSinTemporadaActiva: {
    backgroundColor: COLORS.warningBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
  },
  tituloAvisoSinTemp: {
    ...TYPOGRAPHY.body,
    fontWeight: '700',
    color: COLORS.warningText,
    marginBottom: SPACING.xs,
  },
  cuerpoAvisoSinTemp: {
    ...TYPOGRAPHY.caption,
    color: COLORS.warningText,
    lineHeight: 18,
  },
  tituloListado: {
    ...TYPOGRAPHY.sectionTitle,
    color: COLORS.textPrimary,
    marginTop: SPACING.xs,
  },
  campoSelector: {
    marginBottom: SPACING.base,
  },
  etiquetaCampo: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  contenedorCampoFecha: {
    marginBottom: SPACING.base,
  },
  filaEtiquetaFechaFin: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  textoLimpiarFecha: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.danger,
  },
  campoFechaBoton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    minHeight: 48,
    gap: SPACING.sm,
  },
  textoCampoFecha: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
  },
  textoCampoFechaPlaceholder: {
    color: COLORS.textMuted,
  },
  cajaIncoherencia: {
    backgroundColor: COLORS.warningBg,
    borderColor: COLORS.warningBorder,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.base,
  },
  filaHeaderIncoherencia: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
    gap: SPACING.xs,
  },
  tituloIncoherencia: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.warningText,
  },
  textoIncoherencia: {
    ...TYPOGRAPHY.caption,
    color: COLORS.warningText,
    lineHeight: 18,
    marginBottom: SPACING.sm,
  },
  filaAccionesIncoherencia: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  botonAjusteIncoherencia: {
    flex: 1,
    backgroundColor: COLORS.brandPrimary,
    paddingVertical: SPACING.xs + 2,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  botonAjusteIncoherenciaSecundario: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  textoBotonAjusteIncoherencia: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textOnPrimary,
  },
  textoBotonAjusteSecundario: {
    color: COLORS.textPrimary,
  },
  cajaInfoCoherencia: {
    backgroundColor: COLORS.brandPrimarySoft,
    borderColor: COLORS.borderSubtle,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    marginBottom: SPACING.base,
  },
  textoInfoCoherencia: {
    ...TYPOGRAPHY.caption,
    color: COLORS.brandPrimary,
  },
});

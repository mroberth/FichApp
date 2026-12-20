import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertTriangle,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Edit3,
  Layers,
  Power,
  Shield,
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
import { CategoriaFormModal } from '../components/CategoriaFormModal';
import { EquipoFormModal } from '../components/EquipoFormModal';
import { TemporadaFormModal } from '../components/TemporadaFormModal';
import { TransicionCategoriasModal } from '../components/TransicionCategoriasModal';
import { useEstructuraClub } from '../hooks/useEstructuraClub';
import { esTemporadaActiva } from '../services/estructuraService';
import {
  detectarDesfaseCategoria,
  ETIQUETA_GENERO,
  ETIQUETA_MODALIDAD,
  ETIQUETA_MODALIDAD_CORTA,
  ETIQUETA_PERIODO_SEMESTRE,
  formatearFechaCorta,
  obtenerAnioActual,
  obtenerCategoriasDesfasadas,
} from '../validators/estructuraValidator';

const TABS_VALIDOS = ['temporadas', 'categorias', 'equipos'];

const FILTROS_PERIODO = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'apertura', etiqueta: 'Apertura' },
  { valor: 'clausura', etiqueta: 'Clausura' },
];

const OPCIONES_ESTADO_TEMPORADA = [
  { valor: 'todas', etiqueta: 'Todas' },
  { valor: 'activa', etiqueta: 'Activa' },
  { valor: 'inactivas', etiqueta: 'Inactivas' },
];

const FILTROS_MODALIDAD = [
  { valor: 'todas', etiqueta: 'Todas' },
  { valor: 'futbol_campo', etiqueta: 'Fútbol campo' },
  { valor: 'futbol_sala', etiqueta: 'Fútbol sala' },
];

const OPCIONES_ESTADO_BASE = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'activo', etiqueta: 'Activos' },
  { valor: 'inactivo', etiqueta: 'Inactivos' },
];

const OPCIONES_ESTADO_CATEGORIA = [
  { valor: 'todos', etiqueta: 'Todas' },
  { valor: 'activo', etiqueta: 'Activas' },
  { valor: 'inactivo', etiqueta: 'Inactivas' },
];

const FILTROS_GENERO = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'masculino', etiqueta: 'Masculino' },
  { valor: 'femenino', etiqueta: 'Femenino' },
  { valor: 'mixto', etiqueta: 'Mixto' },
];

function inicialesCategoria(nombre) {
  const limpio = String(nombre || '').trim();
  const coincidenciaSub = limpio.match(/sub[\s-]*(\d{1,2})/i);
  if (coincidenciaSub) {
    return `S${coincidenciaSub[1]}`;
  }
  const palabras = limpio.split(/\s+/).filter(Boolean);
  if (palabras.length >= 2) {
    return `${palabras[0][0] || ''}${palabras[1][0] || ''}`.toUpperCase();
  }
  return limpio.slice(0, 2).toUpperCase() || 'CT';
}

function inicialesEquipo(nombre) {
  const palabras = String(nombre || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (palabras.length === 0) {
    return 'EQ';
  }
  if (palabras.length === 1) {
    return palabras[0].slice(0, 2).toUpperCase();
  }
  return `${palabras[0][0] || ''}${palabras[1][0] || ''}`.toUpperCase();
}

export function EstructuraClubScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();

  const {
    esAdmin,
    temporadas,
    temporadasFiltradas,
    categorias,
    categoriasActivas,
    categoriasFiltradas,
    equipos,
    equiposFiltrados,
    busquedaTemporada,
    setBusquedaTemporada,
    filtroPeriodo,
    setFiltroPeriodo,
    filtroEstadoTemporada,
    setFiltroEstadoTemporada,
    busquedaCategoria,
    setBusquedaCategoria,
    filtroModalidad,
    setFiltroModalidad,
    filtroEstadoCategoria,
    setFiltroEstadoCategoria,
    busquedaEquipo,
    setBusquedaEquipo,
    filtroGenero,
    setFiltroGenero,
    filtroEstadoEquipo,
    setFiltroEstadoEquipo,
    cargandoTemporadas,
    refrescandoTemporadas,
    errorTemporadas,
    recargarTemporadas,
    cargandoCategorias,
    refrescandoCategorias,
    errorCategorias,
    recargarCategorias,
    cargandoEquipos,
    refrescandoEquipos,
    errorEquipos,
    recargarEquipos,
    crearTemporada,
    actualizarTemporada,
    activarTemporada,
    guardandoTemporada,
    activandoTemporada,
    crearCategoria,
    actualizarCategoria,
    cambiarEstadoCategoria,
    guardandoCategoria,
    cambiandoEstadoCategoria,
    crearEquipo,
    actualizarEquipo,
    cambiarEstadoEquipo,
    guardandoEquipo,
    cambiandoEstadoEquipo,
  } = useEstructuraClub();

  const tabInicial = TABS_VALIDOS.includes(String(params?.tab || ''))
    ? String(params.tab)
    : 'temporadas';

  const [tabActivo, setTabActivo] = useState(tabInicial);

  const [modalTemporadaVisible, setModalTemporadaVisible] = useState(false);
  const [temporadaEditar, setTemporadaEditar] = useState(null);

  const [modalCategoriaVisible, setModalCategoriaVisible] = useState(false);
  const [categoriaEditar, setCategoriaEditar] = useState(null);
  const [modalTransicionVisible, setModalTransicionVisible] = useState(false);
  const [procesandoTransicion, setProcesandoTransicion] = useState(false);

  const [modalEquipoVisible, setModalEquipoVisible] = useState(false);
  const [equipoEditar, setEquipoEditar] = useState(null);

  const [confirmacion, setConfirmacion] = useState(null);
  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'info' });

  const anioActual = useMemo(() => obtenerAnioActual(), []);
  const categoriasDesfasadas = useMemo(
    () => obtenerCategoriasDesfasadas(categorias, anioActual),
    [categorias, anioActual]
  );

  useEffect(() => {
    const tabParam = String(params?.tab || '');
    if (TABS_VALIDOS.includes(tabParam)) {
      setTabActivo(tabParam);
    }
  }, [params?.tab]);

  const mostrarToast = (mensaje, variante = 'success') => {
    setToast({ visible: true, mensaje, variante });
  };

  if (!esAdmin) {
    return (
      <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
        <ScreenHeader
          variante="compact"
          titulo="Estructura del club"
          onVolver={() => router.navigate('/(app)/deportivo')}
        />
        <View style={styles.estadoCentrado}>
          <StateView
            estado="error"
            titulo="Acceso restringido"
            mensaje="Solo los administradores pueden gestionar temporadas, categorías y equipos."
            textoAccion="Volver a Planteles"
            onAccion={() => router.navigate('/(app)/deportivo')}
          />
        </View>
      </View>
    );
  }

  const abrirCrearActual = () => {
    if (tabActivo === 'temporadas') {
      setTemporadaEditar(null);
      setModalTemporadaVisible(true);
      return;
    }

    if (tabActivo === 'categorias') {
      setCategoriaEditar(null);
      setModalCategoriaVisible(true);
      return;
    }

    if (categoriasActivas.length === 0) {
      mostrarToast(
        'Crea y activa al menos una categoría antes de registrar un equipo.',
        'warning'
      );
      setTabActivo('categorias');
      return;
    }
    setEquipoEditar(null);
    setModalEquipoVisible(true);
  };

  const manejarGuardarTemporada = async (payload) => {
    if (temporadaEditar) {
      await actualizarTemporada({ id: temporadaEditar.id, payload });
      setModalTemporadaVisible(false);
      mostrarToast('Cambios guardados', 'success');
    } else {
      await crearTemporada(payload);
      setModalTemporadaVisible(false);
      mostrarToast('Temporada creada', 'success');
    }
  };

  const manejarGuardarCategoria = async (payload) => {
    if (categoriaEditar) {
      await actualizarCategoria({ id: categoriaEditar.id, payload });
      setModalCategoriaVisible(false);
      mostrarToast('Cambios guardados', 'success');
    } else {
      await crearCategoria(payload);
      setModalCategoriaVisible(false);
      mostrarToast('Categoría creada', 'success');
    }
  };

  const ejecutarTransicionAnual = async ({ modo, desfasadas }) => {
    setProcesandoTransicion(true);
    try {
      if (modo === 'promover') {
        const ordenadas = [...desfasadas].sort((a, b) => b.numeroSub - a.numeroSub);
        for (const item of ordenadas) {
          await actualizarCategoria({
            id: item.id,
            payload: {
              nombre: item.nombrePromovido,
              modalidad: item.categoria.modalidad,
              anio_base: item.anioBase,
            },
          });
        }
        setModalTransicionVisible(false);
        mostrarToast(
          `${desfasadas.length} ${desfasadas.length === 1 ? 'categoría promovida' : 'categorías promovidas'} al ciclo ${anioActual}`,
          'success'
        );
        return;
      }

      for (const item of desfasadas) {
        const nombreArchivo = `${item.anioBase} ${item.categoria.nombre}`.slice(0, 50);
        await actualizarCategoria({
          id: item.id,
          payload: {
            nombre: nombreArchivo,
            modalidad: item.categoria.modalidad,
            anio_base: item.anioBase,
          },
        });
        await cambiarEstadoCategoria({
          id: item.id,
          estado: 'inactivo',
        });
        await crearCategoria({
          nombre: item.categoria.nombre,
          modalidad: item.categoria.modalidad,
          anio_base: item.anioBaseNuevo,
          estado: 'activo',
        });
      }

      setModalTransicionVisible(false);
      mostrarToast(
        `Categorías archivadas y creadas para el ciclo ${anioActual}`,
        'success'
      );
    } finally {
      setProcesandoTransicion(false);
    }
  };

  const manejarGuardarEquipo = async (payload) => {
    if (equipoEditar) {
      await actualizarEquipo({ id: equipoEditar.id, payload });
      setModalEquipoVisible(false);
      mostrarToast('Cambios guardados', 'success');
    } else {
      await crearEquipo(payload);
      setModalEquipoVisible(false);
      mostrarToast('Equipo creado', 'success');
    }
  };

  const solicitarActivarTemporada = (item) => {
    if (esTemporadaActiva(item)) {
      mostrarToast('Esta temporada ya está activa en la academia.', 'info');
      return;
    }
    setConfirmacion({
      tipo: 'activar_temporada',
      item,
      titulo: 'Activar temporada',
      mensaje: `¿Deseas establecer "${item.nombre}" como temporada activa? Cualquier otra temporada vigente pasará a inactiva automáticamente.`,
      textoConfirmar: 'Activar',
      varianteConfirmar: 'primario',
    });
  };

  const solicitarEstadoCategoria = (item) => {
    const nuevoEstado = item.estado === 'activo' ? 'inactivo' : 'activo';
    const activar = nuevoEstado === 'activo';
    setConfirmacion({
      tipo: 'estado_categoria',
      item,
      nuevoEstado,
      titulo: activar ? 'Activar categoría' : 'Desactivar categoría',
      mensaje: activar
        ? `¿Deseas reactivar la categoría "${item.nombre}" para crear nuevos equipos?`
        : `¿Deseas desactivar la categoría "${item.nombre}"? No podrás crear nuevos equipos en ella mientras permanezca inactiva.`,
      textoConfirmar: activar ? 'Activar' : 'Desactivar',
      varianteConfirmar: activar ? 'primario' : 'peligro',
    });
  };

  const solicitarEstadoEquipo = (item) => {
    const nuevoEstado = item.estado === 'activo' ? 'inactivo' : 'activo';
    const activar = nuevoEstado === 'activo';
    setConfirmacion({
      tipo: 'estado_equipo',
      item,
      nuevoEstado,
      titulo: activar ? 'Activar equipo' : 'Desactivar equipo',
      mensaje: activar
        ? `¿Deseas reactivar el equipo "${item.nombre}" para asignar atletas y cuerpo técnico?`
        : `¿Deseas desactivar el equipo "${item.nombre}"? Mientras esté inactivo no admitirá nuevas asignaciones.`,
      textoConfirmar: activar ? 'Activar' : 'Desactivar',
      varianteConfirmar: activar ? 'primario' : 'peligro',
    });
  };

  const ejecutarConfirmacion = async () => {
    if (!confirmacion) {
      return;
    }

    try {
      if (confirmacion.tipo === 'activar_temporada') {
        await activarTemporada(confirmacion.item.id);
        setConfirmacion(null);
        mostrarToast('Temporada activada', 'success');
        return;
      }

      if (confirmacion.tipo === 'estado_categoria') {
        await cambiarEstadoCategoria({
          id: confirmacion.item.id,
          estado: confirmacion.nuevoEstado,
        });
        setConfirmacion(null);
        mostrarToast(
          confirmacion.nuevoEstado === 'activo' ? 'Categoría activada' : 'Categoría desactivada',
          'success'
        );
        return;
      }

      if (confirmacion.tipo === 'estado_equipo') {
        await cambiarEstadoEquipo({
          id: confirmacion.item.id,
          estado: confirmacion.nuevoEstado,
        });
        setConfirmacion(null);
        mostrarToast(
          confirmacion.nuevoEstado === 'activo' ? 'Equipo activado' : 'Equipo desactivado',
          'success'
        );
      }
    } catch (error) {
      setConfirmacion(null);
      mostrarToast(
        error?.mensaje || error?.message || 'No se pudo completar la operación.',
        'error'
      );
    }
  };

  const subtituloHeader =
    tabActivo === 'temporadas'
      ? `${temporadasFiltradas.length} de ${temporadas.length} temporadas`
      : tabActivo === 'categorias'
        ? `${categoriasFiltradas.length} de ${categorias.length} categorías`
        : `${equiposFiltrados.length} de ${equipos.length} equipos`;

  const etiquetaFab =
    tabActivo === 'temporadas'
      ? 'Crear nueva temporada'
      : tabActivo === 'categorias'
        ? 'Crear nueva categoría'
        : 'Crear nuevo equipo';

  const renderizarTarjetaTemporada = ({ item }) => {
    const activa = esTemporadaActiva(item);
    const semestreTexto = ETIQUETA_PERIODO_SEMESTRE[item.periodo] || `Año ${item.anio}`;
    const inicio = formatearFechaCorta(item.fecha_inicio) || 'Sin fecha';
    const cierre = item.fecha_fin ? formatearFechaCorta(item.fecha_fin) : 'Sin cierre definido';

    return (
      <DataCard
        iniciales={String(item.anio || '').slice(-2) || 'TM'}
        titulo={item.nombre}
        subtitulo={semestreTexto}
        badgeEtiqueta={activa ? 'Activa' : 'Inactiva'}
        badgeVariante={activa ? 'exito' : 'neutro'}
        onBadgePress={() => solicitarActivarTemporada(item)}
        datosClave={[
          {
            id: 'inicio',
            icono: <Calendar size={14} strokeWidth={1.75} color={colors.textMuted} />,
            etiqueta: 'Inicio',
            valor: inicio,
          },
          {
            id: 'cierre',
            icono: <CalendarCheck size={14} strokeWidth={1.75} color={colors.textMuted} />,
            etiqueta: 'Cierre',
            valor: cierre,
          },
        ]}
        acciones={[
          {
            id: 'editar',
            etiqueta: 'Editar',
            variante: 'primario',
            icono: <Edit3 size={15} strokeWidth={1.75} color={colors.brandInteractive} />,
            onPress: () => {
              setTemporadaEditar(item);
              setModalTemporadaVisible(true);
            },
          },
          {
            id: 'activar',
            etiqueta: activa ? 'Vigente' : 'Activar',
            variante: 'secundario',
            deshabilitado: activa,
            icono: <CheckCircle2 size={15} strokeWidth={1.75} color={colors.textPrimary} />,
            onPress: () => solicitarActivarTemporada(item),
          },
        ]}
      />
    );
  };

  const renderizarTarjetaCategoria = ({ item }) => {
    const estaActiva = item.estado === 'activo';
    const desfase = detectarDesfaseCategoria(item, anioActual);
    const modalidadTexto = ETIQUETA_MODALIDAD[item.modalidad] || item.modalidad;
    const totalEquipos = Number(item.total_equipos ?? 0);

    return (
      <DataCard
        iniciales={inicialesCategoria(item.nombre)}
        titulo={item.nombre}
        subtitulo={
          desfase
            ? `${modalidadTexto} · Corresponde a Sub-${desfase.subEsperada} en ${anioActual}`
            : modalidadTexto
        }
        badgeEtiqueta={
          desfase ? `Ciclo ${desfase.anioOrigen}` : estaActiva ? 'Activa' : 'Inactiva'
        }
        badgeVariante={desfase ? 'advertencia' : estaActiva ? 'exito' : 'neutro'}
        onBadgePress={() => solicitarEstadoCategoria(item)}
        datosClave={[
          {
            id: 'anio-base',
            icono: <Calendar size={14} strokeWidth={1.75} color={colors.textMuted} />,
            etiqueta: 'Año base',
            valor: item.anio_base ? String(item.anio_base) : 'Libre (sin año fijo)',
          },
          {
            id: 'equipos',
            icono: <Shield size={14} strokeWidth={1.75} color={colors.textMuted} />,
            etiqueta: 'Equipos',
            valor: `${totalEquipos} ${totalEquipos === 1 ? 'registrado' : 'registrados'}`,
          },
        ]}
        acciones={[
          {
            id: 'editar',
            etiqueta: 'Editar',
            variante: 'primario',
            icono: <Edit3 size={15} strokeWidth={1.75} color={colors.brandInteractive} />,
            onPress: () => {
              setCategoriaEditar(item);
              setModalCategoriaVisible(true);
            },
          },
          {
            id: 'estado',
            etiqueta: estaActiva ? 'Desactivar' : 'Activar',
            variante: estaActiva ? 'peligro' : 'secundario',
            icono: (
              <Power
                size={15}
                strokeWidth={1.75}
                color={estaActiva ? colors.danger : colors.textPrimary}
              />
            ),
            onPress: () => solicitarEstadoCategoria(item),
          },
        ]}
      />
    );
  };

  const renderizarTarjetaEquipo = ({ item }) => {
    const estaActivo = item.estado === 'activo';
    const modalidadCorta =
      ETIQUETA_MODALIDAD_CORTA[item.categoria_modalidad] || item.categoria_modalidad || 'Fútbol';
    const generoTexto = ETIQUETA_GENERO[item.genero] || item.genero;
    const categoriaDetalle = item.categoria_anio_base
      ? `${item.categoria_nombre} (${item.categoria_anio_base})`
      : item.categoria_nombre;

    return (
      <DataCard
        iniciales={inicialesEquipo(item.nombre)}
        titulo={item.nombre}
        subtitulo={`${item.categoria_nombre} (${modalidadCorta})`}
        badgeEtiqueta={estaActivo ? 'Activo' : 'Inactivo'}
        badgeVariante={estaActivo ? 'exito' : 'neutro'}
        onBadgePress={() => solicitarEstadoEquipo(item)}
        datosClave={[
          {
            id: 'genero',
            icono: <Users size={14} strokeWidth={1.75} color={colors.textMuted} />,
            etiqueta: 'Rama',
            valor: generoTexto,
          },
          {
            id: 'categoria',
            icono: <Layers size={14} strokeWidth={1.75} color={colors.textMuted} />,
            etiqueta: 'División',
            valor: categoriaDetalle,
          },
        ]}
        acciones={[
          {
            id: 'editar',
            etiqueta: 'Editar',
            variante: 'primario',
            icono: <Edit3 size={15} strokeWidth={1.75} color={colors.brandInteractive} />,
            onPress: () => {
              setEquipoEditar(item);
              setModalEquipoVisible(true);
            },
          },
          {
            id: 'estado',
            etiqueta: estaActivo ? 'Desactivar' : 'Activar',
            variante: estaActivo ? 'peligro' : 'secundario',
            icono: (
              <Power
                size={15}
                strokeWidth={1.75}
                color={estaActivo ? colors.danger : colors.textPrimary}
              />
            ),
            onPress: () => solicitarEstadoEquipo(item),
          },
        ]}
      />
    );
  };

  const renderizarCuerpoTab = () => {
    if (tabActivo === 'temporadas') {
      if (cargandoTemporadas) {
        return (
          <View style={styles.estadoCentrado}>
            <StateView estado="loading" titulo="Cargando temporadas..." />
          </View>
        );
      }
      if (errorTemporadas) {
        return (
          <View style={styles.estadoCentrado}>
            <StateView
              estado="error"
              titulo="No se pudieron cargar las temporadas"
              mensaje={
                errorTemporadas?.mensaje ||
                errorTemporadas?.message ||
                'Verifica tu conexión e intenta de nuevo.'
              }
              textoAccion="Reintentar"
              onAccion={recargarTemporadas}
            />
          </View>
        );
      }

      return (
        <FlatList
          data={temporadasFiltradas}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderizarTarjetaTemporada}
          contentContainerStyle={[
            styles.listaContenido,
            temporadasFiltradas.length === 0 && styles.listaVacia,
          ]}
          ItemSeparatorComponent={() => <View style={styles.separador} />}
          refreshControl={
            <RefreshControl
              refreshing={refrescandoTemporadas}
              onRefresh={recargarTemporadas}
              tintColor={colors.brandInteractive}
              colors={[colors.brandInteractive]}
            />
          }
          ListEmptyComponent={
            <StateView
              estado="empty"
              titulo={
                temporadas.length === 0
                  ? 'Aún no hay temporadas registradas'
                  : 'Sin coincidencias con el filtro'
              }
              mensaje={
                temporadas.length === 0
                  ? 'Crea la primera temporada deportiva del club para organizar tus planteles y asistencia.'
                  : 'Ajusta el texto de búsqueda o los filtros seleccionados.'
              }
              textoAccion={temporadas.length === 0 ? 'Crear temporada' : 'Limpiar filtros'}
              onAccion={
                temporadas.length === 0
                  ? abrirCrearActual
                  : () => {
                      setBusquedaTemporada('');
                      setFiltroPeriodo('todos');
                      setFiltroEstadoTemporada('todas');
                    }
              }
              icono={<Calendar size={24} strokeWidth={1.75} color={colors.textMuted} />}
            />
          }
        />
      );
    }

    if (tabActivo === 'categorias') {
      if (cargandoCategorias) {
        return (
          <View style={styles.estadoCentrado}>
            <StateView estado="loading" titulo="Cargando categorías..." />
          </View>
        );
      }
      if (errorCategorias) {
        return (
          <View style={styles.estadoCentrado}>
            <StateView
              estado="error"
              titulo="No se pudieron cargar las categorías"
              mensaje={
                errorCategorias?.mensaje ||
                errorCategorias?.message ||
                'Verifica tu conexión e intenta de nuevo.'
              }
              textoAccion="Reintentar"
              onAccion={recargarCategorias}
            />
          </View>
        );
      }

      return (
        <FlatList
          data={categoriasFiltradas}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderizarTarjetaCategoria}
          ListHeaderComponent={
            categoriasDesfasadas.length > 0 ? (
              <Pressable
                onPress={() => setModalTransicionVisible(true)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.bannerDesfase,
                  {
                    backgroundColor: colors.warningBg,
                    borderColor: colors.warningBorder,
                    opacity: pressed ? 0.88 : 1,
                  },
                ]}
              >
                <AlertTriangle size={18} strokeWidth={1.75} color={colors.warning} />
                <View style={styles.textosDesfase}>
                  <Text style={[TYPOGRAPHY.label, { color: colors.warning }]}>
                    {categoriasDesfasadas.length}{' '}
                    {categoriasDesfasadas.length === 1
                      ? 'categoría requiere revisión'
                      : 'categorías requieren revisión'}{' '}
                    ({anioActual})
                  </Text>
                  <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                    Toca aquí para promover o archivar y crear el nuevo ciclo.
                  </Text>
                </View>
              </Pressable>
            ) : null
          }
          contentContainerStyle={[
            styles.listaContenido,
            categoriasFiltradas.length === 0 && styles.listaVacia,
          ]}
          ItemSeparatorComponent={() => <View style={styles.separador} />}
          refreshControl={
            <RefreshControl
              refreshing={refrescandoCategorias}
              onRefresh={recargarCategorias}
              tintColor={colors.brandInteractive}
              colors={[colors.brandInteractive]}
            />
          }
          ListEmptyComponent={
            <StateView
              estado="empty"
              titulo={
                categorias.length === 0
                  ? 'Aún no hay categorías registradas'
                  : 'Sin coincidencias con el filtro'
              }
              mensaje={
                categorias.length === 0
                  ? 'Define tus divisiones de fútbol campo o fútbol sala para organizar los equipos.'
                  : 'Ajusta el texto de búsqueda o cambia la modalidad o el estado.'
              }
              textoAccion={categorias.length === 0 ? 'Crear categoría' : 'Limpiar filtros'}
              onAccion={
                categorias.length === 0
                  ? abrirCrearActual
                  : () => {
                      setBusquedaCategoria('');
                      setFiltroModalidad('todas');
                      setFiltroEstadoCategoria('todos');
                    }
              }
              icono={<Layers size={24} strokeWidth={1.75} color={colors.textMuted} />}
            />
          }
        />
      );
    }

    if (cargandoEquipos) {
      return (
        <View style={styles.estadoCentrado}>
          <StateView estado="loading" titulo="Cargando equipos..." />
        </View>
      );
    }
    if (errorEquipos) {
      return (
        <View style={styles.estadoCentrado}>
          <StateView
            estado="error"
            titulo="No se pudieron cargar los equipos"
            mensaje={
              errorEquipos?.mensaje ||
              errorEquipos?.message ||
              'Verifica tu conexión e intenta de nuevo.'
            }
            textoAccion="Reintentar"
            onAccion={recargarEquipos}
          />
        </View>
      );
    }

    return (
      <FlatList
        data={equiposFiltrados}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderizarTarjetaEquipo}
        contentContainerStyle={[
          styles.listaContenido,
          equiposFiltrados.length === 0 && styles.listaVacia,
        ]}
        ItemSeparatorComponent={() => <View style={styles.separador} />}
        refreshControl={
          <RefreshControl
            refreshing={refrescandoEquipos}
            onRefresh={recargarEquipos}
            tintColor={colors.brandInteractive}
            colors={[colors.brandInteractive]}
          />
        }
        ListEmptyComponent={
          <StateView
            estado="empty"
            titulo={
              equipos.length === 0
                ? 'Aún no hay equipos registrados'
                : 'Sin coincidencias con el filtro'
            }
            mensaje={
              equipos.length === 0
                ? categoriasActivas.length === 0
                  ? 'Crea primero una categoría activa para poder registrar los equipos del club.'
                  : 'Registra el primer plantel dentro de tus categorías activas.'
                : 'Ajusta el texto de búsqueda o cambia los filtros activos.'
            }
            textoAccion={
              equipos.length === 0
                ? categoriasActivas.length === 0
                  ? 'Ir a Categorías'
                  : 'Crear equipo'
                : 'Limpiar filtros'
            }
            onAccion={
              equipos.length === 0
                ? categoriasActivas.length === 0
                  ? () => setTabActivo('categorias')
                  : abrirCrearActual
                : () => {
                    setBusquedaEquipo('');
                    setFiltroGenero('todos');
                    setFiltroEstadoEquipo('todos');
                  }
            }
            icono={<Shield size={24} strokeWidth={1.75} color={colors.textMuted} />}
          />
        }
      />
    );
  };

  const tabsConfig = [
    { id: 'temporadas', etiqueta: 'Temporadas', total: temporadas.length },
    { id: 'categorias', etiqueta: 'Categorías', total: categorias.length },
    { id: 'equipos', etiqueta: 'Equipos', total: equipos.length },
  ];

  const cargandoConfirmacion =
    activandoTemporada || cambiandoEstadoCategoria || cambiandoEstadoEquipo;

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        titulo="Estructura del club"
        subtitulo={subtituloHeader}
        onVolver={() => router.navigate('/(app)/deportivo')}
      >
        <View
          style={[
            styles.barraSubTabs,
            {
              backgroundColor: colors.bgSubtle,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          {tabsConfig.map((tab) => {
            const seleccionado = tabActivo === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setTabActivo(tab.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: seleccionado }}
                style={[
                  styles.subTab,
                  seleccionado && {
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
                    {
                      color: seleccionado ? colors.brandInteractive : colors.textSecondary,
                    },
                  ]}
                >
                  {tab.etiqueta} ({tab.total})
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScreenHeader>

      {tabActivo === 'temporadas' ? (
        <SearchFilterBar
          busqueda={busquedaTemporada}
          onCambiarBusqueda={setBusquedaTemporada}
          placeholder="Buscar por nombre o año"
          filtros={FILTROS_PERIODO}
          filtroActivo={filtroPeriodo}
          onCambiarFiltro={setFiltroPeriodo}
          filtroExtra={
            <Select
              valor={filtroEstadoTemporada}
              opciones={OPCIONES_ESTADO_TEMPORADA}
              onSeleccionar={setFiltroEstadoTemporada}
              tituloModal="Filtrar temporadas"
            />
          }
        />
      ) : tabActivo === 'categorias' ? (
        <SearchFilterBar
          busqueda={busquedaCategoria}
          onCambiarBusqueda={setBusquedaCategoria}
          placeholder="Buscar por nombre o año base"
          filtros={FILTROS_MODALIDAD}
          filtroActivo={filtroModalidad}
          onCambiarFiltro={setFiltroModalidad}
          filtroExtra={
            <Select
              valor={filtroEstadoCategoria}
              opciones={OPCIONES_ESTADO_CATEGORIA}
              onSeleccionar={setFiltroEstadoCategoria}
              tituloModal="Filtrar por estado"
            />
          }
        />
      ) : (
        <SearchFilterBar
          busqueda={busquedaEquipo}
          onCambiarBusqueda={setBusquedaEquipo}
          placeholder="Buscar equipo o categoría"
          filtros={FILTROS_GENERO}
          filtroActivo={filtroGenero}
          onCambiarFiltro={setFiltroGenero}
          filtroExtra={
            <Select
              valor={filtroEstadoEquipo}
              opciones={OPCIONES_ESTADO_BASE}
              onSeleccionar={setFiltroEstadoEquipo}
              tituloModal="Filtrar por estado"
            />
          }
        />
      )}

      {renderizarCuerpoTab()}

      <FloatingActionButton onPress={abrirCrearActual} accessibilityLabel={etiquetaFab} />

      <TemporadaFormModal
        visible={modalTemporadaVisible}
        temporadaEditar={temporadaEditar}
        guardando={guardandoTemporada}
        onGuardar={manejarGuardarTemporada}
        onCerrar={() => setModalTemporadaVisible(false)}
      />

      <CategoriaFormModal
        visible={modalCategoriaVisible}
        categoriaEditar={categoriaEditar}
        guardando={guardandoCategoria}
        onGuardar={manejarGuardarCategoria}
        onCerrar={() => setModalCategoriaVisible(false)}
      />

      <TransicionCategoriasModal
        visible={modalTransicionVisible}
        desfasadas={categoriasDesfasadas}
        procesando={procesandoTransicion}
        onEjecutar={ejecutarTransicionAnual}
        onCerrar={() => setModalTransicionVisible(false)}
      />

      <EquipoFormModal
        visible={modalEquipoVisible}
        equipoEditar={equipoEditar}
        categorias={categorias}
        guardando={guardandoEquipo}
        onGuardar={manejarGuardarEquipo}
        onCerrar={() => setModalEquipoVisible(false)}
      />

      <ConfirmBottomSheet
        visible={Boolean(confirmacion)}
        titulo={confirmacion?.titulo}
        mensaje={confirmacion?.mensaje}
        textoConfirmar={confirmacion?.textoConfirmar}
        varianteConfirmar={confirmacion?.varianteConfirmar || 'primario'}
        cargando={cargandoConfirmacion}
        onConfirmar={ejecutarConfirmacion}
        onCerrar={() => setConfirmacion(null)}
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
    paddingBottom: 170,
  },
  listaVacia: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  separador: {
    height: SPACING.md,
  },
  bannerDesfase: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginBottom: SPACING.md,
  },
  textosDesfase: {
    flex: 1,
    gap: 2,
  },
});

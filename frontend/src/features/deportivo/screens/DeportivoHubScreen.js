import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Calendar,
  ChevronRight,
  ClipboardList,
  Layers,
  Shield,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { DataCard } from '../../../shared/components/DataCard';
import { MetricCard } from '../../../shared/components/MetricCard';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { useDeportivoHub } from '../hooks/useDeportivoHub';
import {
  ETIQUETA_GENERO,
  ETIQUETA_MODALIDAD_CORTA,
  ETIQUETA_PERIODO_SEMESTRE,
  ETIQUETA_ROL_TECNICO,
} from '../validators/estructuraValidator';

const FILTROS_MODALIDAD_ENTRENADOR = [
  { valor: 'todas', etiqueta: 'Todas' },
  { valor: 'futbol_campo', etiqueta: 'Fútbol campo' },
  { valor: 'futbol_sala', etiqueta: 'Fútbol sala' },
];

function obtenerInicialesEquipo(nombre) {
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

function FilaModulo({ icono, fondoIcono, titulo, subtitulo, badge = null, onPress, divisor = false }) {
  const { colors } = useTheme();

  return (
    <>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.fila,
          pressed && { backgroundColor: colors.bgSubtle },
        ]}
      >
        <View
          style={[
            styles.iconoCaja,
            { backgroundColor: fondoIcono || colors.brandPrimarySoft },
          ]}
        >
          {icono}
        </View>
        <View style={styles.textos}>
          <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {titulo}
          </Text>
          <Text
            style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {subtitulo}
          </Text>
        </View>
        {badge}
        <ChevronRight size={18} strokeWidth={1.75} color={colors.textMuted} />
      </Pressable>
      {divisor ? <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} /> : null}
    </>
  );
}

export function DeportivoHubScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const {
    esAdmin,
    esSuperadminGlobal,
    resumenAdmin,
    temporadaEntrenador,
    equiposEntrenador,
    equiposEntrenadorFiltrados,
    totalAtletasEntrenador,
    busquedaPlantel,
    setBusquedaPlantel,
    filtroModalidad,
    setFiltroModalidad,
    cargando,
    refrescando,
    error,
    recargar,
  } = useDeportivoHub();

  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'info' });

  const abrirEstructura = (tab = 'temporadas') => {
    router.navigate({ pathname: '/(app)/estructura', params: { tab } });
  };

  const renderizarVistaAdmin = () => {
    if (esSuperadminGlobal) {
      return (
        <View style={styles.estadoCentrado}>
          <StateView
            estado="empty"
            titulo="Sesión global sin academia"
            mensaje="El Hub Deportivo opera sobre una academia específica. Inicia sesión con un perfil de academia para gestionar su operación."
          />
        </View>
      );
    }

    if (cargando) {
      return (
        <View style={styles.estadoCentrado}>
          <StateView estado="loading" titulo="Cargando módulo deportivo..." />
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.estadoCentrado}>
          <StateView
            estado="error"
            titulo="No se pudo cargar el área deportiva"
            mensaje={error?.mensaje || error?.message || 'Verifica tu conexión e intenta de nuevo.'}
            textoAccion="Reintentar"
            onAccion={recargar}
          />
        </View>
      );
    }

    const { temporadaActiva, siguientePaso } = resumenAdmin;
    const semestreTexto = temporadaActiva
      ? ETIQUETA_PERIODO_SEMESTRE[temporadaActiva.periodo] || `Ciclo ${temporadaActiva.anio}`
      : '';

    return (
      <ScrollView
        contentContainerStyle={styles.contenidoAdmin}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={recargar}
            tintColor={colors.brandInteractive}
            colors={[colors.brandInteractive]}
          />
        }
      >
        {siguientePaso ? (
          <View style={styles.seccion}>
            <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
              Siguiente paso sugerido
            </Text>
            <View
              style={[
                styles.listaCard,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.warningBorder,
                },
              ]}
            >
              <FilaModulo
                icono={<AlertTriangle size={20} strokeWidth={1.75} color={colors.warning} />}
                fondoIcono={colors.warningBg}
                titulo={siguientePaso.titulo}
                subtitulo={siguientePaso.descripcion}
                onPress={() => abrirEstructura(siguientePaso.tab)}
              />
            </View>
          </View>
        ) : null}

        <View style={styles.seccion}>
          <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
            Operación diaria
          </Text>

          <View
            style={[
              styles.listaCard,
              {
                backgroundColor: colors.bgSurface,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <FilaModulo
              icono={<Users size={20} strokeWidth={1.75} color={colors.brandInteractive} />}
              titulo="Atletas y ficha médica"
              subtitulo={`Inscribir jugadores y emergencias (${resumenAdmin.atletasActivos} activos)`}
              badge={
                resumenAdmin.totalAtletas > 0 ? (
                  <Badge etiqueta={String(resumenAdmin.totalAtletas)} variante="neutro" />
                ) : null
              }
              onPress={() => router.navigate('/(app)/atletas')}
              divisor
            />

            <FilaModulo
              icono={<UserCheck size={20} strokeWidth={1.75} color={colors.brandInteractive} />}
              titulo="Representantes y familias"
              subtitulo={`Padres, tutores y vínculos (${resumenAdmin.representantesActivos} activos)`}
              badge={
                resumenAdmin.totalRepresentantes > 0 ? (
                  <Badge etiqueta={String(resumenAdmin.totalRepresentantes)} variante="neutro" />
                ) : null
              }
              onPress={() => router.navigate('/(app)/representantes')}
              divisor
            />

            <FilaModulo
              icono={<Trophy size={20} strokeWidth={1.75} color={colors.brandInteractive} />}
              titulo="Planteles y cuerpo técnico"
              subtitulo="Asignar atletas, dorsales y entrenadores por equipo"
              onPress={() => router.navigate('/(app)/planteles')}
            />
          </View>
        </View>

        <View style={styles.seccion}>
          <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
            Organización del club
          </Text>

          <View
            style={[
              styles.listaCard,
              {
                backgroundColor: colors.bgSurface,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <FilaModulo
              icono={
                temporadaActiva ? (
                  <Calendar size={20} strokeWidth={1.75} color={colors.brandInteractive} />
                ) : (
                  <AlertTriangle size={20} strokeWidth={1.75} color={colors.warning} />
                )
              }
              fondoIcono={temporadaActiva ? colors.brandPrimarySoft : colors.warningBg}
              titulo="Temporadas"
              subtitulo={
                temporadaActiva
                  ? `${temporadaActiva.nombre}, ${semestreTexto}`
                  : 'Crea y activa el torneo vigente (Apertura o Clausura)'
              }
              badge={
                <Badge
                  etiqueta={temporadaActiva ? 'Activa' : 'Pendiente'}
                  variante={temporadaActiva ? 'exito' : 'advertencia'}
                />
              }
              onPress={() => abrirEstructura('temporadas')}
              divisor
            />

            <FilaModulo
              icono={<Layers size={20} strokeWidth={1.75} color={colors.brandInteractive} />}
              titulo="Categorías"
              subtitulo={`Fútbol campo y sala (${resumenAdmin.categoriasActivas} de ${resumenAdmin.totalCategorias} activas)`}
              badge={<Badge etiqueta={String(resumenAdmin.totalCategorias)} variante="neutro" />}
              onPress={() => abrirEstructura('categorias')}
              divisor
            />

            <FilaModulo
              icono={<Shield size={20} strokeWidth={1.75} color={colors.brandInteractive} />}
              titulo="Equipos"
              subtitulo={`Equipos por categoría y rama (${resumenAdmin.equiposActivos} de ${resumenAdmin.totalEquipos} activos)`}
              badge={<Badge etiqueta={String(resumenAdmin.totalEquipos)} variante="neutro" />}
              onPress={() => abrirEstructura('equipos')}
            />
          </View>
        </View>
      </ScrollView>
    );
  };

  const renderizarTarjetaPlantel = ({ item }) => {
    const modalidadTexto =
      ETIQUETA_MODALIDAD_CORTA[item.categoria_modalidad] || item.categoria_modalidad || 'Fútbol';
    const rolTexto = ETIQUETA_ROL_TECNICO[item.rol_cuerpo_tecnico] || item.rol_cuerpo_tecnico;
    const generoTexto = ETIQUETA_GENERO[item.genero] || item.genero;

    return (
      <DataCard
        iniciales={obtenerInicialesEquipo(item.nombre)}
        titulo={item.nombre}
        subtitulo={`${item.categoria_nombre} (${modalidadTexto})`}
        badgeEtiqueta={rolTexto}
        badgeVariante="marca"
        datosClave={[
          {
            id: 'atletas',
            icono: <Users size={14} strokeWidth={1.75} color={colors.textMuted} />,
            etiqueta: 'Atletas',
            valor: `${item.total_jugadores ?? 0} inscritos`,
          },
          {
            id: 'genero',
            icono: <Shield size={14} strokeWidth={1.75} color={colors.textMuted} />,
            etiqueta: 'Rama',
            valor: generoTexto,
          },
        ]}
        acciones={[
          {
            id: 'ver-plantel',
            etiqueta: 'Ver plantel y emergencias',
            variante: 'primario',
            icono: <ClipboardList size={15} strokeWidth={1.75} color={colors.brandInteractive} />,
            onPress: () =>
              router.navigate({
                pathname: '/(app)/planteles',
                params: { idEquipo: item.id_equipo || item.id },
              }),
          },
        ]}
      />
    );
  };

  const renderizarVistaEntrenador = () => {
    if (cargando) {
      return (
        <View style={styles.estadoCentrado}>
          <StateView estado="loading" titulo="Cargando tus planteles..." />
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.estadoCentrado}>
          <StateView
            estado="error"
            titulo="No se pudieron cargar tus planteles"
            mensaje={error?.mensaje || error?.message || 'Verifica tu conexión e intenta de nuevo.'}
            textoAccion="Reintentar"
            onAccion={recargar}
          />
        </View>
      );
    }

    return (
      <>
        <SearchFilterBar
          busqueda={busquedaPlantel}
          onCambiarBusqueda={setBusquedaPlantel}
          placeholder="Buscar por equipo o categoría"
          filtros={FILTROS_MODALIDAD_ENTRENADOR}
          filtroActivo={filtroModalidad}
          onCambiarFiltro={setFiltroModalidad}
        />

        <FlatList
          data={equiposEntrenadorFiltrados}
          keyExtractor={(item) => String(item.id_asignacion || item.id)}
          renderItem={renderizarTarjetaPlantel}
          contentContainerStyle={[
            styles.listaPlanteles,
            equiposEntrenadorFiltrados.length === 0 && styles.listaVacia,
          ]}
          ItemSeparatorComponent={() => <View style={styles.separadorLista} />}
          ListHeaderComponent={
            equiposEntrenador.length > 0 ? (
              <View style={styles.cabeceraPlanteles}>
                <View style={styles.filaKpi}>
                  <MetricCard
                    etiqueta="Mis equipos"
                    valor={String(equiposEntrenador.length)}
                    subtitulo={temporadaEntrenador ? temporadaEntrenador.nombre : 'Temporada activa'}
                    icono={<Trophy size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
                  />
                  <MetricCard
                    etiqueta="Atletas a cargo"
                    valor={String(totalAtletasEntrenador)}
                    subtitulo="Inscritos en tus planteles"
                    icono={<Users size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
                  />
                </View>
              </View>
            ) : null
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
                equiposEntrenador.length === 0
                  ? 'Aún no tienes planteles asignados'
                  : 'Sin coincidencias con el filtro'
              }
              mensaje={
                equiposEntrenador.length === 0
                  ? temporadaEntrenador
                    ? `No tienes equipos vinculados en ${temporadaEntrenador.nombre}. Solicita al administrador tu asignación.`
                    : 'No hay una temporada activa configurada en este momento.'
                  : 'Ajusta el texto de búsqueda o cambia la modalidad seleccionada.'
              }
              textoAccion={equiposEntrenador.length > 0 ? 'Limpiar filtros' : undefined}
              onAccion={
                equiposEntrenador.length > 0
                  ? () => {
                      setBusquedaPlantel('');
                      setFiltroModalidad('todas');
                    }
                  : undefined
              }
              icono={<Trophy size={24} strokeWidth={1.75} color={colors.textMuted} />}
            />
          }
        />
      </>
    );
  };

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        indicadorMarca
        titulo={esAdmin ? 'Deportivo' : 'Planteles'}
        subtitulo={
          esAdmin
            ? 'Operación diaria y organización del club'
            : temporadaEntrenador
              ? `Temporada activa: ${temporadaEntrenador.nombre}`
              : 'Consulta de tus equipos asignados'
        }
      />

      {esAdmin ? renderizarVistaAdmin() : renderizarVistaEntrenador()}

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
  contenidoAdmin: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 120,
    gap: SPACING.xl,
  },
  seccion: {
    gap: SPACING.md,
  },
  filaKpi: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  listaCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.base,
    minHeight: 68,
  },
  iconoCaja: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: {
    flex: 1,
    gap: 2,
  },
  divisor: {
    height: 1,
    marginLeft: 68,
  },
  listaPlanteles: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.base,
    paddingBottom: 120,
  },
  listaVacia: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  cabeceraPlanteles: {
    marginBottom: SPACING.base,
  },
  separadorLista: {
    height: SPACING.md,
  },
});

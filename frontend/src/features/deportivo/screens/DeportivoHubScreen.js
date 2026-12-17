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
  formatearFechaCorta,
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

  const mostrarToast = (mensaje, variante = 'info') => {
    setToast({ visible: true, mensaje, variante });
  };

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
            mensaje="El Hub Deportivo opera sobre una academia específica. Inicia sesión con un perfil de academia para gestionar su estructura."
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

    const { temporadaActiva } = resumenAdmin;
    const semestreTexto = temporadaActiva
      ? ETIQUETA_PERIODO_SEMESTRE[temporadaActiva.periodo] || `Año ${temporadaActiva.anio}`
      : '';
    const inicioTexto = temporadaActiva ? formatearFechaCorta(temporadaActiva.fecha_inicio) : '';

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
        <View style={styles.seccion}>
          <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
            Resumen estructural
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
            <Pressable
              onPress={() => abrirEstructura('temporadas')}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.fila,
                pressed && { backgroundColor: colors.bgSubtle },
              ]}
            >
              <View
                style={[
                  styles.iconoCaja,
                  {
                    backgroundColor: temporadaActiva ? colors.brandPrimarySoft : colors.warningBg,
                  },
                ]}
              >
                {temporadaActiva ? (
                  <Calendar size={20} strokeWidth={1.75} color={colors.brandInteractive} />
                ) : (
                  <AlertTriangle size={20} strokeWidth={1.75} color={colors.warning} />
                )}
              </View>
              <View style={styles.textos}>
                <Text
                  style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {temporadaActiva ? temporadaActiva.nombre : 'Sin temporada activa'}
                </Text>
                <Text
                  style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {temporadaActiva
                    ? `${semestreTexto}, inicio ${inicioTexto}`
                    : 'Configura o activa un ciclo deportivo vigente'}
                </Text>
              </View>
              <Badge
                etiqueta={temporadaActiva ? 'Activa' : 'Pendiente'}
                variante={temporadaActiva ? 'exito' : 'advertencia'}
              />
              <ChevronRight size={18} strokeWidth={1.75} color={colors.textMuted} />
            </Pressable>
          </View>

          <View style={styles.filaKpi}>
            <MetricCard
              etiqueta="Categorías activas"
              valor={String(resumenAdmin.categoriasActivas)}
              subtitulo={`de ${resumenAdmin.totalCategorias} registradas`}
              icono={<Layers size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
              onPress={() => abrirEstructura('categorias')}
            />
            <MetricCard
              etiqueta="Equipos activos"
              valor={String(resumenAdmin.equiposActivos)}
              subtitulo={`de ${resumenAdmin.totalEquipos} registrados`}
              icono={<Shield size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
              onPress={() => abrirEstructura('equipos')}
            />
          </View>
        </View>

        <View style={styles.seccion}>
          <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
            Módulos deportivos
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
            <Pressable
              onPress={() => abrirEstructura('temporadas')}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.fila,
                pressed && { backgroundColor: colors.bgSubtle },
              ]}
            >
              <View style={[styles.iconoCaja, { backgroundColor: colors.brandPrimarySoft }]}>
                <Layers size={20} strokeWidth={1.75} color={colors.brandInteractive} />
              </View>
              <View style={styles.textos}>
                <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                  Estructura del club
                </Text>
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  Temporadas, categorías de fútbol campo o sala y equipos
                </Text>
              </View>
              <ChevronRight size={18} strokeWidth={1.75} color={colors.textMuted} />
            </Pressable>

            <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />

            <Pressable
              onPress={() => router.navigate('/(app)/atletas')}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.fila,
                pressed && { backgroundColor: colors.bgSubtle },
              ]}
            >
              <View style={[styles.iconoCaja, { backgroundColor: colors.brandPrimarySoft }]}>
                <Users size={20} strokeWidth={1.75} color={colors.brandInteractive} />
              </View>
              <View style={styles.textos}>
                <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                  Atletas y ficha médica
                </Text>
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  Inscripción de jugadores, cédula opcional y datos de emergencia
                </Text>
              </View>
              <ChevronRight size={18} strokeWidth={1.75} color={colors.textMuted} />
            </Pressable>

            <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />

            <Pressable
              onPress={() => router.navigate('/(app)/representantes')}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.fila,
                pressed && { backgroundColor: colors.bgSubtle },
              ]}
            >
              <View style={[styles.iconoCaja, { backgroundColor: colors.brandPrimarySoft }]}>
                <UserCheck size={20} strokeWidth={1.75} color={colors.brandInteractive} />
              </View>
              <View style={styles.textos}>
                <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                  Representantes y familias
                </Text>
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  Vínculos familiares, parentescos y contactos principales
                </Text>
              </View>
              <ChevronRight size={18} strokeWidth={1.75} color={colors.textMuted} />
            </Pressable>

            <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />

            <View style={[styles.fila, styles.filaInactiva]}>
              <View style={[styles.iconoCaja, { backgroundColor: colors.bgSubtle }]}>
                <Trophy size={20} strokeWidth={1.75} color={colors.textMuted} />
              </View>
              <View style={styles.textos}>
                <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                  Planteles y cuerpo técnico
                </Text>
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  Equipo base, refuerzos, dorsales y asignación de entrenadores
                </Text>
              </View>
              <Badge etiqueta="Módulo 4.4" variante="neutro" />
            </View>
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
              mostrarToast(
                'La vista detallada de nómina y ficha médica se habilitará en el Módulo 4.4.',
                'info'
              ),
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
            ? 'Estructura del club, atletas, familias y planteles'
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
  filaInactiva: {
    opacity: 0.72,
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

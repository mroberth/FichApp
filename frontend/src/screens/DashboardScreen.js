// src/screens/DashboardScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { COLORS, SPACING, RADIUS, SHADOWS, TYPOGRAPHY } from '../theme/tokens';
import { ScreenHeader } from '../components/ScreenHeader';
import { MetricCard } from '../components/MetricCard';
import { DataCard } from '../components/DataCard';
import { StateView } from '../components/StateView';
import { Toast } from '../components/Toast';
import { Icono, IconoFlechaDerecha } from '../components/Icons';
import { useDashboard } from '../hooks/useDashboard';

const ETIQUETA_ROL_TECNICO = {
  principal: 'PRINCIPAL',
  asistente: 'ASISTENTE',
  preparador_fisico: 'PREP. FÍSICO',
  entrenador_porteros: 'PORTEROS',
};

function capitalizarTexto(texto) {
  if (!texto || typeof texto !== 'string') return '';
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function TarjetaAcceso({ icono, titulo, subtitulo, destacado = false, onPress }) {
  return (
    <TouchableOpacity
      style={[styles.tarjetaAcceso, destacado && styles.tarjetaAccesoDestacada]}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={titulo}
    >
      <View style={[styles.iconoAccesoCaja, destacado && styles.iconoAccesoCajaDestacada]}>
        <Icono nombre={icono} size={20} color={COLORS.brandPrimary} />
      </View>

      <View style={styles.infoAcceso}>
        <Text style={styles.tituloAcceso} numberOfLines={1}>
          {titulo}
        </Text>
        <Text style={styles.subtituloAcceso} numberOfLines={2}>
          {subtitulo}
        </Text>
      </View>

      <IconoFlechaDerecha size={18} color={COLORS.brandPrimary} />
    </TouchableOpacity>
  );
}

function AdminDashboardContent({ datos, cargando, onNavegar }) {
  const {
    temporadaActiva,
    categoriasActivas,
    equiposActivos,
    atletasActivos,
    atletasSinFicha,
    totalRepresentantes,
    personalActivo,
  } = datos;

  const tieneAlertas = !cargando && (!temporadaActiva || atletasSinFicha > 0);
  const textoTemporada = temporadaActiva ? temporadaActiva.nombre : 'Sin temporada activa';

  return (
    <>
      <Text style={styles.seccionTitulo}>Resumen del Club</Text>

      {/* Cuadrícula 2x2 de métricas reales */}
      <View style={styles.cuadriculaMetricas}>
        <View style={styles.filaMetricas}>
          <MetricCard
            etiqueta="Atletas activos"
            valor={cargando ? '—' : atletasActivos}
            icono="jugador"
          />
          <MetricCard
            etiqueta="Equipos activos"
            valor={cargando ? '—' : equiposActivos}
            icono="trofeo"
          />
        </View>

        <View style={styles.filaMetricas}>
          <MetricCard
            etiqueta="Personal activo"
            valor={cargando ? '—' : personalActivo}
            icono="personal"
          />
          <MetricCard
            etiqueta="Sin ficha médica"
            valor={cargando ? '—' : atletasSinFicha}
            variante={cargando ? 'default' : atletasSinFicha > 0 ? 'warning' : 'success'}
            icono="corazon"
          />
        </View>
      </View>

      {/* Alertas Operativas (solo visible si hay pendientes accionables) */}
      {tieneAlertas && (
        <View style={styles.bloqueSeccion}>
          <Text style={styles.seccionTitulo}>Alertas Operativas</Text>

          {!temporadaActiva && (
            <DataCard
              titulo="Sin temporada activa"
              subtitulo="Configura la temporada vigente para habilitar inscripciones y planteles."
              badgeEstado={{
                texto: 'Configurar',
                variante: 'warning',
                icono: 'alerta',
              }}
              onPress={onNavegar ? () => onNavegar('club') : null}
            />
          )}

          {atletasSinFicha > 0 && (
            <DataCard
              titulo="Fichas médicas pendientes"
              subtitulo={`${atletasSinFicha} ${
                atletasSinFicha === 1 ? 'atleta activo no tiene' : 'atletas activos no tienen'
              } ficha médica registrada.`}
              badgeEstado={{
                texto: 'Revisar',
                variante: 'warning',
                icono: 'corazon',
              }}
              onPress={onNavegar ? () => onNavegar('atletas') : null}
            />
          )}
        </View>
      )}

      {/* Accesos Operativos del Club */}
      {Boolean(onNavegar) && (
        <View style={styles.bloqueSeccion}>
          <Text style={styles.seccionTitulo}>Gestión del Club</Text>

          <TarjetaAcceso
            icono="escudo"
            titulo="Estructura del Club"
            subtitulo={`${textoTemporada} · ${categoriasActivas} ${
              categoriasActivas === 1 ? 'categoría' : 'categorías'
            } · ${equiposActivos} ${equiposActivos === 1 ? 'equipo' : 'equipos'}`}
            destacado
            onPress={() => onNavegar('club')}
          />

          <TarjetaAcceso
            icono="trofeo"
            titulo="Planteles y Cuerpo Técnico"
            subtitulo="Asigna atletas base, refuerzos, dorsales y cuerpo técnico"
            onPress={() => onNavegar('planteles')}
          />

          <TarjetaAcceso
            icono="jugador"
            titulo="Atletas y Ficha Médica"
            subtitulo={`${atletasActivos} ${
              atletasActivos === 1 ? 'atleta activo' : 'atletas activos'
            } en el club`}
            onPress={() => onNavegar('atletas')}
          />

          <TarjetaAcceso
            icono="personal"
            titulo="Representantes y Familias"
            subtitulo={`${totalRepresentantes} ${
              totalRepresentantes === 1 ? 'representante activo' : 'representantes activos'
            } registrados`}
            onPress={() => onNavegar('representantes')}
          />

          <TarjetaAcceso
            icono="personal"
            titulo="Personal y Accesos"
            subtitulo={`${personalActivo} ${
              personalActivo === 1 ? 'miembro activo' : 'miembros activos'
            } en nómina`}
            onPress={() => onNavegar('personal')}
          />
        </View>
      )}

      {/* Espacio modular reservado para Fase 5: Finanzas y Cobranzas */}
      <View style={styles.bloqueSeccion}>
        <Text style={styles.seccionTitulo}>Finanzas del Club</Text>

        <DataCard
          titulo="Caja y Tasa BCV"
          subtitulo="Resumen de ingresos y cuentas por cobrar"
          badgeEstado={{
            texto: 'Próximamente',
            variante: 'neutral',
            icono: 'caja',
          }}
          detalles={[
            { etiqueta: 'Recaudado del mes', valor: 'Pendiente' },
            { etiqueta: 'Por cobrar', valor: 'Pendiente' },
          ]}
        />
      </View>
    </>
  );
}

function EntrenadorDashboardContent({ datos, cargando, onNavegar, onPasarAsistencia }) {
  const { temporadaActiva, misEquipos = [], misAtletasTotal = 0 } = datos;
  const tieneEquipos = misEquipos.length > 0;

  return (
    <>
      <Text style={styles.seccionTitulo}>Mi Alcance en Cancha</Text>

      <View style={styles.filaMetricas}>
        <MetricCard
          etiqueta="Mis Equipos"
          valor={cargando ? '—' : misEquipos.length}
          detalle={temporadaActiva ? temporadaActiva.nombre : 'Sin temporada activa'}
          icono="trofeo"
        />
        <MetricCard
          etiqueta="Mis Atletas"
          valor={cargando ? '—' : misAtletasTotal}
          detalle={tieneEquipos ? 'Total en tus planteles' : 'Sin asignaciones aún'}
          icono="jugador"
        />
      </View>

      <View style={styles.bloqueSeccion}>
        <Text style={styles.seccionTitulo}>Mis Planteles Asignados</Text>

        {cargando && !tieneEquipos ? (
          <StateView tipo="loading" compacto titulo="Cargando tus planteles..." />
        ) : !tieneEquipos ? (
          <StateView
            tipo="empty"
            compacto
            icono="trofeo"
            titulo="Sin planteles asignados"
            mensaje={
              temporadaActiva
                ? `Aún no tienes equipos asignados en ${temporadaActiva.nombre}. Aquí aparecerán tus planteles para pasar asistencia en 1 toque.`
                : 'Aún no tienes equipos asignados en la temporada vigente. Aquí aparecerán tus planteles para pasar asistencia en 1 toque.'
            }
          />
        ) : (
          misEquipos.map((eq) => {
            const modalidad = eq.categoria_modalidad === 'futbol_sala' ? 'Fútbol Sala' : 'Fútbol Campo';
            const totalAtletas = Number(eq.total_jugadores) || 0;
            const avatar = (eq.nombre || 'EQ').trim().slice(0, 2).toUpperCase();

            return (
              <DataCard
                key={eq.id_asignacion || eq.id}
                avatarTexto={avatar}
                titulo={eq.nombre}
                subtitulo={`${eq.categoria_nombre || 'Categoría'} · ${modalidad}`}
                badgeEstado={{
                  texto: ETIQUETA_ROL_TECNICO[eq.rol_cuerpo_tecnico] || eq.rol_cuerpo_tecnico,
                  variante: eq.rol_cuerpo_tecnico === 'principal' ? 'accent' : 'primary',
                }}
                detalles={[
                  {
                    etiqueta: 'Plantel',
                    valor: `${totalAtletas} ${totalAtletas === 1 ? 'atleta' : 'atletas'}`,
                  },
                  {
                    etiqueta: 'Género',
                    valor: capitalizarTexto(eq.genero),
                  },
                ]}
                acciones={[
                  {
                    titulo: 'Pasar Asistencia',
                    variante: 'primarySoft',
                    icono: 'check',
                    onPress: () => onPasarAsistencia && onPasarAsistencia(eq),
                  },
                ]}
              />
            );
          })
        )}
      </View>

      {Boolean(onNavegar) && (
        <View style={styles.bloqueSeccion}>
          <Text style={styles.seccionTitulo}>Acceso Rápido en Cancha</Text>

          <TarjetaAcceso
            icono="corazon"
            titulo="Consulta Médica Rápida"
            subtitulo="Consulta alergias, tipo de sangre y contactos de emergencia"
            destacado
            onPress={() => onNavegar('atletas')}
          />
        </View>
      )}
    </>
  );
}

export const DashboardScreen = React.memo(({
  usuario,
  esVisible = true,
  onNavegar,
  onCerrarSesion,
}) => {
  const { esAdmin, datos, cargando, refrescando, sinConexion, refrescar } = useDashboard(
    usuario,
    esVisible
  );

  const [toast, setToast] = useState({ visible: false, mensaje: '', tipo: 'info' });
  const mostrarToast = (mensaje, tipo = 'info') => setToast({ visible: true, mensaje, tipo });
  const ocultarToast = () => setToast((prev) => ({ ...prev, visible: false }));

  const manejarPasarAsistencia = (equipo) => {
    mostrarToast(
      `Plantel ${equipo.nombre} (${equipo.total_jugadores || 0} atletas): pase de asistencia offline listo para Fase 4.`,
      'info'
    );
  };

  // Fecha en formato legible
  const opcionesFecha = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const fechaHoy = new Date().toLocaleDateString('es-ES', opcionesFecha);
  const fechaCapitalizada = fechaHoy.charAt(0).toUpperCase() + fechaHoy.slice(1);
  const nombreCompleto = `${usuario?.nombre || ''} ${usuario?.apellido || ''}`.trim();

  const contextoHero = esAdmin
    ? {
        texto: datos.temporadaActiva ? datos.temporadaActiva.nombre : 'Sin temporada activa',
        variante: datos.temporadaActiva ? 'primary' : 'warning',
        icono: datos.temporadaActiva ? 'trofeo' : 'alerta',
      }
    : {
        texto: sinConexion ? 'Sin conexión' : 'En línea',
        variante: sinConexion ? 'warning' : 'success',
        icono: sinConexion ? 'alerta' : 'check',
      };

  return (
    <View style={styles.pantalla}>
      <Toast
        visible={toast.visible}
        mensaje={toast.mensaje}
        tipo={toast.tipo}
        onCerrar={ocultarToast}
      />

      <ScrollView
        style={styles.pantalla}
        contentContainerStyle={styles.scrollContenido}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={refrescar}
            colors={[COLORS.brandPrimary]}
            tintColor={COLORS.brandPrimary}
          />
        }
      >
        <ScreenHeader
          variante="hero"
          superTitulo={fechaCapitalizada}
          titulo={nombreCompleto}
          subtitulo={`@${usuario?.nombre_usuario || ''}`}
          etiquetaRol={esAdmin ? 'ADMINISTRADOR' : 'ENTRENADOR'}
          nombreAcademia={usuario?.academia_nombre || 'Obelisco FC'}
          contextoHero={contextoHero}
          onCerrarSesion={onCerrarSesion}
        />

        <View style={styles.cuerpo}>
          {esAdmin ? (
            <AdminDashboardContent
              datos={datos}
              cargando={cargando}
              onNavegar={onNavegar}
            />
          ) : (
            <EntrenadorDashboardContent
              datos={datos}
              cargando={cargando}
              onNavegar={onNavegar}
              onPasarAsistencia={manejarPasarAsistencia}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORS.bgCanvas,
  },
  scrollContenido: {
    paddingBottom: 110,
  },
  cuerpo: {
    padding: SPACING.base,
    gap: SPACING.base,
  },
  bloqueSeccion: {
    gap: SPACING.md,
  },
  seccionTitulo: {
    ...TYPOGRAPHY.sectionTitle,
    color: COLORS.textPrimary,
    marginLeft: SPACING.xs,
  },
  cuadriculaMetricas: {
    gap: SPACING.md,
  },
  filaMetricas: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  tarjetaAcceso: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    ...SHADOWS.card,
  },
  tarjetaAccesoDestacada: {
    borderWidth: 1.5,
    borderColor: COLORS.brandAccent,
  },
  iconoAccesoCaja: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.brandPrimarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  iconoAccesoCajaDestacada: {
    backgroundColor: COLORS.brandAccentSoft,
  },
  infoAcceso: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  tituloAcceso: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  subtituloAcceso: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});

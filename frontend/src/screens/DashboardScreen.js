// src/screens/DashboardScreen.js
import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { COLORS, SPACING, RADIUS, SHADOWS, TYPOGRAPHY } from '../theme/tokens';
import { ScreenHeader } from '../components/ScreenHeader';
import { MetricCard } from '../components/MetricCard';
import {
  IconoCheck,
  IconoEscudo,
  IconoReloj,
  IconoJugador,
  IconoFlechaDerecha,
} from '../components/Icons';

export const DashboardScreen = React.memo(({ usuario, onNavegar, onCerrarSesion }) => {
  const esAdmin = usuario?.rol === 'administrador' || usuario?.rol === 'superadmin';

  // Fecha en formato legible
  const opcionesFecha = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const fechaHoy = new Date().toLocaleDateString('es-ES', opcionesFecha);
  const fechaCapitalizada = fechaHoy.charAt(0).toUpperCase() + fechaHoy.slice(1);
  const nombreCompleto = `${usuario?.nombre || ''} ${usuario?.apellido || ''}`.trim();

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.scrollContenido}>
      <ScreenHeader
        variante="hero"
        superTitulo={fechaCapitalizada}
        titulo={nombreCompleto}
        subtitulo={`@${usuario?.nombre_usuario || ''}`}
        etiquetaRol={esAdmin ? 'ADMINISTRADOR' : 'ENTRENADOR'}
        nombreAcademia={usuario?.academia_nombre || 'Obelisco FC'}
        onCerrarSesion={onCerrarSesion}
      />

      <View style={styles.cuerpo}>
        {esAdmin ? (
          // ================= VISTA ADMINISTRADOR =================
          <>
            <Text style={styles.seccionTitulo}>Resumen Operativo del Club</Text>

            <View style={styles.filaMetricas}>
              <MetricCard
                etiqueta="Estado del Club"
                valor="Al día"
                detalle="Tenant verificado"
                variante="success"
                icono="check"
              />
              <MetricCard
                etiqueta="Seguridad & Acceso"
                valor="Activa"
                detalle="Sesión cifrada"
              />
            </View>

            {/* Tarjeta de Acceso Rápido a Estructura Deportiva */}
            {Boolean(onNavegar) && (
              <TouchableOpacity
                style={styles.tarjetaAccesoClub}
                onPress={() => onNavegar('club')}
                activeOpacity={0.8}
              >
                <View style={styles.filaAccesoClub}>
                  <View style={styles.iconoAccesoClubContenedor}>
                    <IconoEscudo size={20} color={COLORS.brandPrimary} />
                  </View>
                  <View style={styles.infoAccesoClub}>
                    <Text style={styles.tituloAccesoClub}>Estructura del Club</Text>
                    <Text style={styles.subtituloAccesoClub}>
                      Temporadas, Categorías y Equipos
                    </Text>
                  </View>
                  <IconoFlechaDerecha size={18} color={COLORS.brandPrimary} />
                </View>
              </TouchableOpacity>
            )}

            {/* Tarjeta de Acceso Rápido a Atletas y Ficha Médica */}
            {Boolean(onNavegar) && (
              <TouchableOpacity
                style={styles.tarjetaAccesoClub}
                onPress={() => onNavegar('atletas')}
                activeOpacity={0.8}
              >
                <View style={styles.filaAccesoClub}>
                  <View style={styles.iconoAccesoClubContenedor}>
                    <IconoJugador size={20} color={COLORS.brandPrimary} />
                  </View>
                  <View style={styles.infoAccesoClub}>
                    <Text style={styles.tituloAccesoClub}>Atletas y Ficha Médica</Text>
                    <Text style={styles.subtituloAccesoClub}>
                      Inscripción, Cédula Opcional y Ficha Satélite
                    </Text>
                  </View>
                  <IconoFlechaDerecha size={18} color={COLORS.brandPrimary} />
                </View>
              </TouchableOpacity>
            )}

            {/* Tarjeta de Identidad y Configuración del Club */}
            <View style={styles.tarjetaClub}>
              <View style={styles.cabeceraTarjetaClub}>
                <View style={styles.iconoClubContenedor}>
                  <IconoEscudo size={20} color={COLORS.brandPrimary} />
                </View>
                <View style={styles.infoClubContenedor}>
                  <Text style={styles.tituloClub}>
                    {usuario?.academia_nombre || 'Obelisco FC'}
                  </Text>
                  <Text style={styles.subtituloClub}>Sede Barquisimeto • Venezuela</Text>
                </View>
              </View>

              <View style={styles.divisor} />

              <View style={styles.filaDetalleClub}>
                <Text style={styles.etiquetaDetalle}>Zona Horaria:</Text>
                <View style={styles.valorConIcono}>
                  <IconoReloj size={16} color={COLORS.textSecondary} />
                  <Text style={styles.textoDetalle}>America/Caracas (UTC-4)</Text>
                </View>
              </View>

              <View style={styles.filaDetalleClub}>
                <Text style={styles.etiquetaDetalle}>Moneda de Operación:</Text>
                <Text style={styles.textoDetalle}>USD / VES (Tasa Oficial BCV)</Text>
              </View>

              <View style={styles.filaDetalleClub}>
                <Text style={styles.etiquetaDetalle}>Modo de Red:</Text>
                <Text style={styles.textoDetalle}>Sincronización en tiempo real</Text>
              </View>
            </View>

            {/* Aviso Informativo de Arquitectura */}
            <View style={styles.tarjetaInfo}>
              <Text style={styles.tituloInfo}>Control de Gestión Deportiva</Text>
              <Text style={styles.cuerpoInfo}>
                Utiliza la barra inferior para administrar la nómina del personal, asignar roles técnicos o consultar tu perfil de usuario.
              </Text>
            </View>
          </>
        ) : (
          // ================= VISTA ENTRENADOR =================
          <>
            <Text style={styles.seccionTitulo}>Operación en Cancha</Text>

            <View style={styles.tarjetaClub}>
              <View style={styles.cabeceraTarjetaClub}>
                <View style={styles.iconoClubContenedor}>
                  <IconoEscudo size={20} color={COLORS.brandPrimary} />
                </View>
                <View style={styles.infoClubContenedor}>
                  <Text style={styles.tituloClub}>Cuerpo Técnico Asignado</Text>
                  <Text style={styles.subtituloClub}>
                    {usuario?.academia_nombre || 'Obelisco FC'}
                  </Text>
                </View>
              </View>

              <View style={styles.divisor} />

              <View style={styles.filaDetalleClub}>
                <Text style={styles.etiquetaDetalle}>Estado de Conexión:</Text>
                <View style={styles.valorConIcono}>
                  <IconoCheck size={16} color={COLORS.success} />
                  <Text style={styles.textoDetalle}>En línea (Listo para sincronizar)</Text>
                </View>
              </View>

              <View style={styles.filaDetalleClub}>
                <Text style={styles.etiquetaDetalle}>Modo Asistencia:</Text>
                <Text style={styles.textoDetalle}>Offline-First habilitado</Text>
              </View>
            </View>

            <View style={styles.tarjetaInfo}>
              <Text style={styles.tituloInfo}>Próxima Etapa: Planteles Deportivos</Text>
              <Text style={styles.cuerpoInfo}>
                Tu usuario se encuentra activo para cuando la administración habilite las categorías y equipos de la temporada.
              </Text>
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORS.bgCanvas,
  },
  scrollContenido: {
    paddingBottom: 110, // Espacio para que el Floating Tab Bar no tape el contenido
  },
  cuerpo: {
    padding: SPACING.base,
    gap: SPACING.base,
  },
  seccionTitulo: {
    ...TYPOGRAPHY.sectionTitle,
    color: COLORS.textPrimary,
    marginTop: SPACING.xs,
    marginLeft: SPACING.xs,
  },
  filaMetricas: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  tarjetaClub: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    ...SHADOWS.card,
  },
  cabeceraTarjetaClub: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconoClubContenedor: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.brandPrimarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  infoClubContenedor: {
    flex: 1,
  },
  tituloClub: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subtituloClub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  divisor: {
    height: 1,
    backgroundColor: COLORS.borderSubtle,
    marginVertical: SPACING.md,
  },
  filaDetalleClub: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  etiquetaDetalle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  valorConIcono: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
  },
  textoDetalle: {
    fontSize: 13,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  tarjetaInfo: {
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  tituloInfo: {
    ...TYPOGRAPHY.body,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  cuerpoInfo: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  tarjetaAccesoClub: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
    borderWidth: 1.5,
    borderColor: COLORS.brandAccent,
    ...SHADOWS.card,
  },
  filaAccesoClub: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconoAccesoClubContenedor: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.brandAccentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  infoAccesoClub: {
    flex: 1,
  },
  tituloAccesoClub: {
    ...TYPOGRAPHY.cardTitle,
    color: COLORS.textPrimary,
  },
  subtituloAccesoClub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});

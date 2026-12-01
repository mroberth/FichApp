// src/screens/PerfilScreen.js
import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { COLORS, SPACING, RADIUS, SHADOWS, TYPOGRAPHY } from '../theme/tokens';

export const PerfilScreen = ({
  usuario,
  cargando = false,
  onVolver,
  onCerrarSesion,
}) => {
  const nombreAcademia = usuario?.academia_nombre || 'Mi Academia';

  return (
    <View style={styles.contenedor}>
      <ScreenHeader
        variante="compact"
        titulo="Mi Perfil"
        subtitulo={nombreAcademia}
        onVolver={onVolver}
        onCerrarSesion={onCerrarSesion}
      />

      <ScrollView contentContainerStyle={styles.contenidoPerfil}>
        <View style={styles.tarjetaUsuario}>
          <Badge
            texto={usuario?.rol?.toUpperCase() || 'USUARIO'}
            variante="primary"
            style={styles.badgeRol}
          />

          <Text style={styles.nombreUsuario}>
            {usuario?.nombre} {usuario?.apellido}
          </Text>
          <Text style={styles.usuarioHandle}>@{usuario?.nombre_usuario}</Text>

          <View style={styles.separador} />

          <View style={styles.filaDato}>
            <Text style={styles.etiquetaDato}>Academia:</Text>
            <Text style={styles.valorDato}>{nombreAcademia}</Text>
          </View>

          <View style={styles.filaDato}>
            <Text style={styles.etiquetaDato}>Identificación:</Text>
            <Text style={styles.valorDato}>
              {usuario?.tipo_cedula}-{usuario?.cedula}
            </Text>
          </View>

          {Boolean(usuario?.correo) && (
            <View style={styles.filaDato}>
              <Text style={styles.etiquetaDato}>Correo:</Text>
              <Text style={styles.valorDato}>{usuario.correo}</Text>
            </View>
          )}

          {Boolean(usuario?.telefono) && (
            <View style={styles.filaDato}>
              <Text style={styles.etiquetaDato}>Teléfono:</Text>
              <Text style={styles.valorDato}>{usuario.telefono}</Text>
            </View>
          )}

          <Button
            titulo="Cerrar Sesión"
            onPress={onCerrarSesion}
            cargando={cargando}
            variante="outline"
            style={styles.botonLogout}
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: COLORS.bgCanvas,
  },
  contenidoPerfil: {
    flexGrow: 1,
    padding: SPACING.base,
    paddingBottom: 110,
    justifyContent: 'center',
  },
  tarjetaUsuario: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    ...SHADOWS.card,
  },
  badgeRol: {
    marginBottom: SPACING.md,
  },
  nombreUsuario: {
    ...TYPOGRAPHY.h1,
    color: COLORS.textPrimary,
  },
  usuarioHandle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
  },
  separador: {
    height: 1,
    backgroundColor: COLORS.borderSubtle,
    marginVertical: SPACING.base,
  },
  filaDato: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  etiquetaDato: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  valorDato: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  botonLogout: {
    marginTop: SPACING.xl,
  },
});

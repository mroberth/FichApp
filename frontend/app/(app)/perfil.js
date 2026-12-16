import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LogOut } from 'lucide-react-native';
import { Badge } from '../../src/shared/components/Badge';
import { Button } from '../../src/shared/components/Button';
import { ConfirmBottomSheet } from '../../src/shared/components/ConfirmBottomSheet';
import { ScreenHeader } from '../../src/shared/components/ScreenHeader';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../src/shared/theme/tokens';
import { useTheme } from '../../src/shared/theme/ThemeContext';
import { useAuth } from '../../src/features/auth/context/AuthContext';

const ETIQUETAS_ROL = {
  administrador: 'Administrador',
  superadmin: 'Superadministrador',
  entrenador: 'Entrenador',
};

export default function PerfilRoute() {
  const { colors } = useTheme();
  const { usuario, cerrarSesion } = useAuth();
  const [mostrarConfirmar, setMostrarConfirmar] = useState(false);
  const [cerrando, setCerrando] = useState(false);

  const iniciales = `${(usuario?.nombre || 'F')[0] || ''}${(usuario?.apellido || '')[0] || ''}`.toUpperCase();
  const rolTexto = ETIQUETAS_ROL[usuario?.rol] || usuario?.rol || 'Personal';

  const confirmarSalida = async () => {
    setCerrando(true);
    try {
      await cerrarSesion();
    } finally {
      setCerrando(false);
      setMostrarConfirmar(false);
    }
  };

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        indicadorMarca
        titulo="Mi Perfil"
        subtitulo="Cuenta y sesión activa"
      />

      <ScrollView contentContainerStyle={styles.contenido}>
        <View
          style={[
            styles.tarjeta,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          <View style={styles.cabeceraPerfil}>
            <View style={[styles.avatar, { backgroundColor: colors.brandPrimarySoft }]}>
              <Text style={[TYPOGRAPHY.h2, { color: colors.brandInteractive }]}>{iniciales}</Text>
            </View>
            <View style={styles.datosNombre}>
              <Text style={[TYPOGRAPHY.h2, { color: colors.textPrimary }]} numberOfLines={1}>
                {usuario?.nombre} {usuario?.apellido}
              </Text>
              <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                @{usuario?.nombre_usuario}
              </Text>
            </View>
            <Badge etiqueta={rolTexto} variante="marca" />
          </View>

          <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />

          <View style={styles.filaDato}>
            <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>Academia</Text>
            <Text style={[TYPOGRAPHY.bodyMedium, { color: colors.textPrimary }]}>
              {usuario?.academia_nombre || 'Global'}
            </Text>
          </View>

          <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />

          <View style={styles.filaDato}>
            <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>Correo</Text>
            <Text style={[TYPOGRAPHY.bodyMedium, { color: colors.textPrimary }]}>
              {usuario?.correo || 'No registrado'}
            </Text>
          </View>

          <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />

          <View style={styles.filaDato}>
            <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>Teléfono</Text>
            <Text style={[TYPOGRAPHY.bodyMedium, { color: colors.textPrimary }]}>
              {usuario?.telefono || 'No registrado'}
            </Text>
          </View>
        </View>

        <Button
          titulo="Cerrar sesión"
          variante="peligro"
          onPress={() => setMostrarConfirmar(true)}
          iconoIzquierdo={<LogOut size={18} strokeWidth={1.75} color={colors.danger} />}
        />

        <View style={styles.pieFirma}>
          <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>by DMR Stack</Text>
        </View>
      </ScrollView>

      <ConfirmBottomSheet
        visible={mostrarConfirmar}
        titulo="Cerrar sesión"
        mensaje="Se cerrará tu sesión actual en este dispositivo y deberás ingresar tus credenciales nuevamente."
        textoConfirmar="Cerrar sesión"
        textoCancelar="Cancelar"
        varianteConfirmar="peligro"
        cargando={cerrando}
        onConfirmar={confirmarSalida}
        onCerrar={() => setMostrarConfirmar(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
  },
  contenido: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 120,
    gap: SPACING.lg,
  },
  tarjeta: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
  },
  cabeceraPerfil: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  datosNombre: {
    flex: 1,
    gap: 2,
  },
  filaDato: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    gap: SPACING.md,
  },
  divisor: {
    height: 1,
  },
  pieFirma: {
    alignItems: 'center',
    paddingTop: SPACING.sm,
  },
});

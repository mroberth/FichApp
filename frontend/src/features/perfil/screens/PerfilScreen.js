import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Building2,
  ChevronRight,
  CreditCard,
  Edit3,
  Lock,
  LogOut,
  Mail,
  MonitorSmartphone,
  Moon,
  Phone,
  RotateCcw,
  Sun,
} from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { ConfirmBottomSheet } from '../../../shared/components/ConfirmBottomSheet';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { Toast } from '../../../shared/components/Toast';
import {
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { useTour } from '../../../shared/components/tour/TourContext';
import { useAuth } from '../../auth/context/AuthContext';
import { authService } from '../../auth/services/authService';
import { CambiarClaveModal } from '../components/CambiarClaveModal';
import { EditarPerfilModal } from '../components/EditarPerfilModal';
import { SesionesActivasModal } from '../components/SesionesActivasModal';

const ETIQUETAS_ROL = {
  administrador: 'Administrador',
  superadmin: 'Superadministrador',
  entrenador: 'Entrenador',
};

function FilaInfoCuenta({ icono, etiqueta, valor, tabular = false, mostrarDivisor = false }) {
  const { colors } = useTheme();

  return (
    <>
      <View style={styles.filaInfo}>
        <View style={[styles.iconoCaja, { backgroundColor: colors.bgSubtle }]}>
          {icono}
        </View>
        <View style={styles.textosInfo}>
          <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>{etiqueta}</Text>
          <Text
            style={[
              TYPOGRAPHY.bodyMedium,
              tabular && TABULAR_NUMS,
              { color: colors.textPrimary },
            ]}
            numberOfLines={1}
          >
            {valor}
          </Text>
        </View>
      </View>
      {mostrarDivisor ? (
        <View style={[styles.divisorInfo, { backgroundColor: colors.borderSubtle }]} />
      ) : null}
    </>
  );
}

export function PerfilScreen() {
  const { colors, modo, cambiarModo } = useTheme();
  const { reiniciarTours } = useTour();
  const { usuario, actualizarUsuarioLocal, cerrarSesion } = useAuth();

  const [modalEditarVisible, setModalEditarVisible] = useState(false);
  const [modalClaveVisible, setModalClaveVisible] = useState(false);
  const [modalSesionesVisible, setModalSesionesVisible] = useState(false);
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);
  const [guardandoClave, setGuardandoClave] = useState(false);
  const [mostrarConfirmar, setMostrarConfirmar] = useState(false);
  const [cerrando, setCerrando] = useState(false);
  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'exito' });

  const iniciales = `${(usuario?.nombre || 'F')[0] || ''}${(usuario?.apellido || '')[0] || ''}`.toUpperCase();
  const nombreCompleto =
    [usuario?.nombre, usuario?.apellido].filter(Boolean).join(' ') || 'Usuario';
  const rolTexto = ETIQUETAS_ROL[usuario?.rol] || usuario?.rol || 'Personal';
  const cedulaTexto =
    usuario?.tipo_cedula && usuario?.cedula
      ? `${usuario.tipo_cedula}-${usuario.cedula}`
      : 'No registrada';

  const mostrarToast = (mensaje, variante = 'exito') => {
    setToast({ visible: true, mensaje, variante });
  };

  const manejarGuardarPerfil = async (payload) => {
    setGuardandoPerfil(true);
    try {
      const actualizado = await authService.actualizarPerfil(payload);
      await actualizarUsuarioLocal({ ...usuario, ...actualizado });
      setModalEditarVisible(false);
      mostrarToast('Datos personales actualizados.');
    } finally {
      setGuardandoPerfil(false);
    }
  };

  const manejarCambiarClave = async (payload) => {
    setGuardandoClave(true);
    try {
      const res = await authService.cambiarClave(payload);
      setModalClaveVisible(false);
      const cerradas = Number(res?.sesiones_cerradas ?? 0);
      mostrarToast(
        cerradas > 0
          ? `Contraseña actualizada. Se cerraron ${cerradas} sesiones anteriores.`
          : 'Contraseña actualizada correctamente.'
      );
    } finally {
      setGuardandoClave(false);
    }
  };

  const manejarReiniciarTours = async () => {
    await reiniciarTours();
    mostrarToast('Recorridos guiados reiniciados. Aparecerán al visitar Inicio y Asistencia.', 'info');
  };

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
        titulo="Mi perfil"
        subtitulo="Cuenta, seguridad y preferencias"
      />

      <ScrollView contentContainerStyle={styles.contenido}>
        {/* Tarjeta de identidad */}
        <View
          style={[
            styles.tarjetaIdentidad,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.cabeceraPerfil}>
            <View style={[styles.avatar, { backgroundColor: colors.brandPrimarySoft }]}>
              <Text style={[TYPOGRAPHY.h2, { color: colors.brandInteractive }]}>
                {iniciales}
              </Text>
            </View>

            <View style={styles.datosNombre}>
              <Text
                style={[TYPOGRAPHY.h2, { color: colors.textPrimary }]}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
              >
                {nombreCompleto}
              </Text>
              <View style={styles.filaMetaPerfil}>
                <Text
                  style={[
                    TYPOGRAPHY.caption,
                    styles.textoUsuario,
                    { color: colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  @{usuario?.nombre_usuario}
                </Text>
                <Badge etiqueta={rolTexto} variante="marca" />
              </View>
            </View>
          </View>

          <Button
            titulo="Editar datos personales"
            variante="secundario"
            onPress={() => setModalEditarVisible(true)}
            iconoIzquierdo={
              <Edit3 size={16} strokeWidth={1.75} color={colors.textPrimary} />
            }
          />
        </View>

        {/* Bloque de datos personales */}
        <View style={styles.seccion}>
          <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
            Información de la cuenta
          </Text>

          <View
            style={[
              styles.contenedorLista,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <FilaInfoCuenta
              icono={<Building2 size={18} strokeWidth={1.75} color={colors.brandInteractive} />}
              etiqueta="Academia"
              valor={usuario?.academia_nombre || 'Administración global'}
              mostrarDivisor
            />
            <FilaInfoCuenta
              icono={<CreditCard size={18} strokeWidth={1.75} color={colors.brandInteractive} />}
              etiqueta="Documento de identidad"
              valor={cedulaTexto}
              tabular
              mostrarDivisor
            />
            <FilaInfoCuenta
              icono={<Mail size={18} strokeWidth={1.75} color={colors.brandInteractive} />}
              etiqueta="Correo electrónico"
              valor={usuario?.correo || 'No registrado'}
              mostrarDivisor
            />
            <FilaInfoCuenta
              icono={<Phone size={18} strokeWidth={1.75} color={colors.brandInteractive} />}
              etiqueta="Teléfono móvil"
              valor={usuario?.telefono || 'No registrado'}
              tabular
            />
          </View>
        </View>

        {/* Bloque de seguridad y apariencia */}
        <View style={styles.seccion}>
          <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
            Seguridad y apariencia
          </Text>

          <View
            style={[
              styles.contenedorLista,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <Pressable
              onPress={() => setModalClaveVisible(true)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.filaInteractiva,
                pressed && { backgroundColor: colors.bgSubtle },
              ]}
            >
              <View style={[styles.iconoCaja, { backgroundColor: colors.brandPrimarySoft }]}>
                <Lock size={18} strokeWidth={1.75} color={colors.brandInteractive} />
              </View>
              <View style={styles.textosInfo}>
                <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                  Cambiar contraseña
                </Text>
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  Actualiza tu clave de acceso y revoca otros dispositivos
                </Text>
              </View>
              <ChevronRight size={18} strokeWidth={1.75} color={colors.textMuted} />
            </Pressable>

            <View style={[styles.divisorInfo, { backgroundColor: colors.borderSubtle }]} />

            <Pressable
              onPress={() => setModalSesionesVisible(true)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.filaInteractiva,
                pressed && { backgroundColor: colors.bgSubtle },
              ]}
            >
              <View style={[styles.iconoCaja, { backgroundColor: colors.brandPrimarySoft }]}>
                <MonitorSmartphone size={18} strokeWidth={1.75} color={colors.brandInteractive} />
              </View>
              <View style={styles.textosInfo}>
                <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                  Sesiones activas
                </Text>
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  Revisa y cierra dispositivos con acceso a tu cuenta
                </Text>
              </View>
              <ChevronRight size={18} strokeWidth={1.75} color={colors.textMuted} />
            </Pressable>

            <View style={[styles.divisorInfo, { backgroundColor: colors.borderSubtle }]} />

            <View style={styles.filaTema}>
              <View style={[styles.iconoCaja, { backgroundColor: colors.brandPrimarySoft }]}>
                {modo === 'dark' ? (
                  <Moon size={18} strokeWidth={1.75} color={colors.brandInteractive} />
                ) : (
                  <Sun size={18} strokeWidth={1.75} color={colors.brandInteractive} />
                )}
              </View>
              <View style={styles.textosInfo}>
                <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                  Tema visual
                </Text>
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  {modo === 'dark' ? 'Modo oscuro activo' : 'Modo claro activo'}
                </Text>
              </View>

              <View style={[styles.selectorTema, { backgroundColor: colors.bgSubtle }]}>
                <Pressable
                  onPress={() => cambiarModo('light')}
                  accessibilityRole="button"
                  style={[
                    styles.opcionTema,
                    modo === 'light' && {
                      backgroundColor: colors.bgSurface,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      TYPOGRAPHY.caption,
                      {
                        color:
                          modo === 'light' ? colors.brandInteractive : colors.textSecondary,
                      },
                    ]}
                  >
                    Claro
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => cambiarModo('dark')}
                  accessibilityRole="button"
                  style={[
                    styles.opcionTema,
                    modo === 'dark' && {
                      backgroundColor: colors.bgSurface,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      TYPOGRAPHY.caption,
                      {
                        color:
                          modo === 'dark' ? colors.brandInteractive : colors.textSecondary,
                      },
                    ]}
                  >
                    Oscuro
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={[styles.divisorInfo, { backgroundColor: colors.borderSubtle }]} />

            <Pressable
              onPress={manejarReiniciarTours}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.filaInteractiva,
                pressed && { backgroundColor: colors.bgSubtle },
              ]}
            >
              <View style={[styles.iconoCaja, { backgroundColor: colors.brandPrimarySoft }]}>
                <RotateCcw size={18} strokeWidth={1.75} color={colors.brandInteractive} />
              </View>
              <View style={styles.textosInfo}>
                <Text style={[TYPOGRAPHY.cardTitle, { color: colors.textPrimary }]}>
                  Reiniciar recorridos guiados
                </Text>
                <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
                  Vuelve a mostrar la ayuda interactiva para nuevos usuarios
                </Text>
              </View>
              <ChevronRight size={18} strokeWidth={1.75} color={colors.textMuted} />
            </Pressable>
          </View>
        </View>

        <Button
          titulo="Cerrar sesión"
          variante="peligro"
          onPress={() => setMostrarConfirmar(true)}
          iconoIzquierdo={<LogOut size={18} strokeWidth={1.75} color={colors.danger} />}
        />

        <View style={styles.pieFirma}>
          <Text
            style={[
              TYPOGRAPHY.caption,
              styles.textoPieFirma,
              { color: colors.textMuted },
            ]}
          >
            FichApp · DMR Stack | Todos los derechos reservados.
          </Text>
        </View>
      </ScrollView>

      <EditarPerfilModal
        visible={modalEditarVisible}
        usuario={usuario}
        guardando={guardandoPerfil}
        onGuardar={manejarGuardarPerfil}
        onCerrar={() => setModalEditarVisible(false)}
      />

      <CambiarClaveModal
        visible={modalClaveVisible}
        guardando={guardandoClave}
        onGuardar={manejarCambiarClave}
        onCerrar={() => setModalClaveVisible(false)}
      />

      <SesionesActivasModal
        visible={modalSesionesVisible}
        onNotificar={mostrarToast}
        onCerrar={() => setModalSesionesVisible(false)}
      />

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
  contenido: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 120,
    gap: SPACING.xl,
  },
  tarjetaIdentidad: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.base,
    gap: SPACING.base,
  },
  cabeceraPerfil: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  datosNombre: {
    flex: 1,
    gap: SPACING.xs,
  },
  filaMetaPerfil: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  textoUsuario: {
    flexShrink: 1,
  },
  seccion: {
    gap: SPACING.md,
  },
  contenedorLista: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  filaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.md,
  },
  filaInteractiva: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.md + 2,
    minHeight: 64,
  },
  filaTema: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.md + 2,
    minHeight: 64,
  },
  iconoCaja: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textosInfo: {
    flex: 1,
    gap: 2,
  },
  divisorInfo: {
    height: 1,
    marginLeft: 66,
  },
  selectorTema: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    padding: 3,
    gap: 3,
  },
  opcionTema: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  pieFirma: {
    alignItems: 'center',
    paddingTop: SPACING.xs,
  },
  textoPieFirma: {
    textAlign: 'center',
  },
});

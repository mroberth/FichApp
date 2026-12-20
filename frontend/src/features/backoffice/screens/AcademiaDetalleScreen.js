import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Building2,
  Edit3,
  Globe,
  KeyRound,
  Mail,
  Phone,
} from 'lucide-react-native';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { ConfirmBottomSheet } from '../../../shared/components/ConfirmBottomSheet';
import { DataCard } from '../../../shared/components/DataCard';
import { FloatingActionButton } from '../../../shared/components/FloatingActionButton';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import {
  RADIUS,
  SPACING,
  TABULAR_NUMS,
  TYPOGRAPHY,
} from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { formatearFechaVE } from '../../../shared/utils/dateFormatter';
import { AcademiaFormModal } from '../components/AcademiaFormModal';
import { AdminAcademiaFormModal } from '../components/AdminAcademiaFormModal';
import { CambiarEstadoAcademiaModal } from '../components/CambiarEstadoAcademiaModal';
import { RestablecerClaveModal } from '../components/RestablecerClaveModal';
import { useAcademiaDetalleBackoffice } from '../hooks/useBackoffice';
import {
  BADGE_ESTADO_ACADEMIA,
  BADGE_ESTADO_USUARIO,
} from '../validators/backofficeValidator';

function FilaDatoFicha({ icono, etiqueta, valor, mostrarDivisor = false }) {
  const { colors } = useTheme();
  return (
    <>
      <View style={styles.filaInfo}>
        <View style={[styles.iconoInfo, { backgroundColor: colors.bgSubtle }]}>
          {icono}
        </View>
        <View style={styles.textosInfo}>
          <Text style={[TYPOGRAPHY.caption, { color: colors.textMuted }]}>{etiqueta}</Text>
          <Text
            style={[TYPOGRAPHY.bodyMedium, TABULAR_NUMS, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {valor}
          </Text>
        </View>
      </View>
      {mostrarDivisor ? (
        <View style={[styles.divisor, { backgroundColor: colors.borderSubtle }]} />
      ) : null}
    </>
  );
}

export function AcademiaDetalleScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams();
  const idAcademia = typeof params?.id === 'string' ? params.id : '';

  const {
    academia,
    administradores,
    cargando,
    refrescando,
    error,
    recargar,
    actualizarAcademia,
    actualizandoAcademia,
    cambiarEstadoAcademia,
    cambiandoEstadoAcademia,
    crearAdministrador,
    creandoAdmin,
    actualizarAdministrador,
    actualizandoAdmin,
    cambiarEstadoAdministrador,
    cambiandoEstadoAdmin,
    restablecerClaveAdministrador,
    restableciendoClave,
  } = useAcademiaDetalleBackoffice(idAcademia);

  const [modalEditarAcademia, setModalEditarAcademia] = useState(false);
  const [modalEstadoAcademia, setModalEstadoAcademia] = useState(false);
  const [modalAdminVisible, setModalAdminVisible] = useState(false);
  const [adminEditando, setAdminEditando] = useState(null);
  const [adminClave, setAdminClave] = useState(null);
  const [adminEstadoConfirm, setAdminEstadoConfirm] = useState(null);
  const [toast, setToast] = useState({ visible: false, mensaje: '', variante: 'exito' });

  const mostrarToast = (mensaje, variante = 'exito') => {
    setToast({ visible: true, mensaje, variante });
  };

  const manejarGuardarAcademia = async (payload) => {
    await actualizarAcademia(payload);
    setModalEditarAcademia(false);
    mostrarToast('Datos de la academia actualizados.');
  };

  const manejarEstadoAcademia = async (payload) => {
    const res = await cambiarEstadoAcademia(payload);
    setModalEstadoAcademia(false);
    const revocadas = Number(res?.sesiones_revocadas ?? 0);
    mostrarToast(
      revocadas > 0
        ? `Estado actualizado. Se cerraron ${revocadas} sesión(es) activa(s).`
        : 'Estado de academia actualizado.'
    );
  };

  const manejarGuardarAdmin = async (payload) => {
    if (adminEditando?.id) {
      await actualizarAdministrador({ idUsuario: adminEditando.id, payload });
      setModalAdminVisible(false);
      mostrarToast('Administrador actualizado correctamente.');
    } else {
      await crearAdministrador(payload);
      setModalAdminVisible(false);
      mostrarToast('Administrador aprovisionado correctamente.');
    }
  };

  const manejarConfirmarEstadoAdmin = async () => {
    if (!adminEstadoConfirm?.id) {
      return;
    }
    const nuevoEstado = adminEstadoConfirm.estado === 'activo' ? 'inactivo' : 'activo';
    const res = await cambiarEstadoAdministrador({
      idUsuario: adminEstadoConfirm.id,
      estado: nuevoEstado,
    });
    setAdminEstadoConfirm(null);
    const revocadas = Number(res?.sesiones_revocadas ?? 0);
    mostrarToast(
      nuevoEstado === 'activo'
        ? 'Administrador reactivado.'
        : revocadas > 0
          ? `Administrador desactivado (${revocadas} sesión cerrada).`
          : 'Administrador desactivado.'
    );
  };

  const manejarRestablecerClave = async (payload) => {
    if (!adminClave?.id) {
      return;
    }
    const res = await restablecerClaveAdministrador({
      idUsuario: adminClave.id,
      payload,
    });
    setAdminClave(null);
    const cerradas = Number(res?.sesiones_revocadas ?? 0);
    mostrarToast(
      cerradas > 0
        ? `Contraseña restablecida (${cerradas} sesión cerrada).`
        : 'Contraseña restablecida correctamente.'
    );
  };

  const badgeAcademia = BADGE_ESTADO_ACADEMIA[academia?.estado] || {
    etiqueta: academia?.estado || 'Estado',
    variante: 'neutro',
  };

  const renderizarCabeceraLista = () => {
    if (!academia) {
      return null;
    }

    return (
      <View style={styles.bloquesSuperiores}>
        <View
          style={[
            styles.tarjetaResumen,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.filaTituloResumen}>
            <View style={styles.textosInfo}>
              <Text style={[TYPOGRAPHY.h2, { color: colors.textPrimary }]} numberOfLines={2}>
                {academia.nombre}
              </Text>
              <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}>
                Alta el {formatearFechaVE(academia.creado_en)} · {academia.total_jugadores_activos} atletas
              </Text>
            </View>
            <Badge
              etiqueta={badgeAcademia.etiqueta}
              variante={badgeAcademia.variante}
              onPress={() => setModalEstadoAcademia(true)}
            />
          </View>

          <View
            style={[
              styles.listaInfo,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
            ]}
          >
            <FilaDatoFicha
              icono={<Building2 size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
              etiqueta="Documento fiscal"
              valor={academia.documento_fiscal || 'No registrado'}
              mostrarDivisor
            />
            <FilaDatoFicha
              icono={<Mail size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
              etiqueta="Correo institucional"
              valor={academia.correo || 'No registrado'}
              mostrarDivisor
            />
            <FilaDatoFicha
              icono={<Phone size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
              etiqueta="Teléfono"
              valor={academia.telefono || 'No registrado'}
              mostrarDivisor
            />
            <FilaDatoFicha
              icono={<Globe size={16} strokeWidth={1.75} color={colors.brandInteractive} />}
              etiqueta="Zona horaria"
              valor={academia.zona_horaria || 'America/Caracas'}
            />
          </View>

          <View style={styles.filaBotonesFicha}>
            <Button
              titulo="Editar datos"
              variante="secundario"
              onPress={() => setModalEditarAcademia(true)}
              style={styles.botonMitad}
            />
            <Button
              titulo="Estado"
              variante="secundario"
              onPress={() => setModalEstadoAcademia(true)}
              style={styles.botonMitad}
            />
          </View>
        </View>

        <View style={styles.cabeceraAdmins}>
          <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
            Administradores de la academia
          </Text>
          <Text style={[TYPOGRAPHY.caption, TABULAR_NUMS, { color: colors.textSecondary }]}>
            {administradores.length} registrado(s) · Toca el estado para activar o desactivar
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
      <ScreenHeader
        variante="compact"
        titulo={academia?.nombre || 'Ficha de academia'}
        subtitulo="Datos institucionales y administradores"
        onVolver={() => router.navigate('/(app)/academias')}
      />

      {cargando ? (
        <StateView
          estado="loading"
          varianteCarga="detalle"
          titulo="Cargando ficha de la academia..."
        />
      ) : error || !academia ? (
        <StateView
          estado="error"
          titulo="No se pudo cargar la academia"
          mensaje={error?.message || 'Verifica tu conexión e intenta de nuevo.'}
          textoAccion="Reintentar"
          onAccion={recargar}
        />
      ) : (
        <FlatList
          data={administradores}
          keyExtractor={(item) => String(item.id)}
          ListHeaderComponent={renderizarCabeceraLista}
          contentContainerStyle={styles.listaContenido}
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={recargar}
              colors={[colors.brandInteractive]}
            />
          }
          ListEmptyComponent={
            <StateView
              estado="empty"
              compacto
              titulo="Sin administradores asignados"
              mensaje="Presiona (+) para aprovisionar el primer administrador de esta academia."
            />
          }
          renderItem={({ item }) => {
            const badge = BADGE_ESTADO_USUARIO[item.estado] || {
              etiqueta: item.estado,
              variante: 'neutro',
            };
            const nombre = [item.nombre, item.apellido].filter(Boolean).join(' ');
            const iniciales = `${(item.nombre || 'A')[0]}${(item.apellido || '')[0] || ''}`.toUpperCase();

            return (
              <DataCard
                iniciales={iniciales}
                titulo={nombre}
                subtitulo={`@${item.nombre_usuario} · ${item.tipo_cedula}-${item.cedula}`}
                badgeEtiqueta={badge.etiqueta}
                badgeVariante={badge.variante}
                onBadgePress={() => setAdminEstadoConfirm(item)}
                datosClave={[
                  {
                    id: 'correo',
                    etiqueta: 'Correo',
                    valor: item.correo || 'No registrado',
                  },
                  {
                    id: 'telefono',
                    etiqueta: 'Teléfono',
                    valor: item.telefono || 'No registrado',
                  },
                ]}
                acciones={[
                  {
                    id: 'clave',
                    etiqueta: 'Restablecer clave',
                    variante: 'primario',
                    icono: (
                      <KeyRound
                        size={16}
                        strokeWidth={1.75}
                        color={colors.brandInteractive}
                      />
                    ),
                    onPress: () => setAdminClave(item),
                  },
                  {
                    id: 'editar',
                    etiqueta: 'Editar',
                    variante: 'secundario',
                    icono: (
                      <Edit3 size={16} strokeWidth={1.75} color={colors.textPrimary} />
                    ),
                    onPress: () => {
                      setAdminEditando(item);
                      setModalAdminVisible(true);
                    },
                  },
                ]}
              />
            );
          }}
        />
      )}

      {academia ? (
        <FloatingActionButton
          onPress={() => {
            setAdminEditando(null);
            setModalAdminVisible(true);
          }}
          accessibilityLabel="Aprovisionar administrador"
        />
      ) : null}

      <AcademiaFormModal
        visible={modalEditarAcademia}
        academia={academia}
        guardando={actualizandoAcademia}
        onGuardar={manejarGuardarAcademia}
        onCerrar={() => setModalEditarAcademia(false)}
      />

      <CambiarEstadoAcademiaModal
        visible={modalEstadoAcademia}
        academia={academia}
        guardando={cambiandoEstadoAcademia}
        onConfirmar={manejarEstadoAcademia}
        onCerrar={() => setModalEstadoAcademia(false)}
      />

      <AdminAcademiaFormModal
        visible={modalAdminVisible}
        idAcademia={idAcademia}
        nombreAcademia={academia?.nombre}
        admin={adminEditando}
        guardando={creandoAdmin || actualizandoAdmin}
        onGuardar={manejarGuardarAdmin}
        onCerrar={() => setModalAdminVisible(false)}
      />

      <RestablecerClaveModal
        visible={Boolean(adminClave)}
        admin={adminClave}
        guardando={restableciendoClave}
        onConfirmar={manejarRestablecerClave}
        onCerrar={() => setAdminClave(null)}
      />

      <ConfirmBottomSheet
        visible={Boolean(adminEstadoConfirm)}
        titulo={
          adminEstadoConfirm?.estado === 'activo'
            ? 'Desactivar administrador'
            : 'Reactivar administrador'
        }
        mensaje={
          adminEstadoConfirm?.estado === 'activo'
            ? `Se bloqueará el acceso de @${adminEstadoConfirm?.nombre_usuario} y se cerrarán sus sesiones activas.`
            : `Se restablecerá el acceso de @${adminEstadoConfirm?.nombre_usuario} a ${academia?.nombre}.`
        }
        textoConfirmar={
          adminEstadoConfirm?.estado === 'activo' ? 'Desactivar' : 'Reactivar'
        }
        textoCancelar="Cancelar"
        varianteConfirmar={
          adminEstadoConfirm?.estado === 'activo' ? 'peligro' : 'primario'
        }
        cargando={cambiandoEstadoAdmin}
        onConfirmar={manejarConfirmarEstadoAdmin}
        onCerrar={() => setAdminEstadoConfirm(null)}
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
  listaContenido: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.base,
    paddingBottom: 170,
    gap: SPACING.md,
  },
  bloquesSuperiores: {
    gap: SPACING.lg,
    marginBottom: SPACING.xs,
  },
  tarjetaResumen: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.base,
    gap: SPACING.md,
  },
  filaTituloResumen: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  listaInfo: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  filaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  iconoInfo: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textosInfo: {
    flex: 1,
    gap: 2,
  },
  divisor: {
    height: 1,
    marginLeft: 58,
  },
  filaBotonesFicha: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  botonMitad: {
    flex: 1,
  },
  cabeceraAdmins: {
    gap: 2,
  },
});

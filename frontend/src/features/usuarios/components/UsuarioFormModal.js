import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyRound, Lock, Mail, Phone, User } from 'lucide-react-native';
import { Button } from '../../../shared/components/Button';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { SPACING } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { usuarioService } from '../services/usuarioService';
import {
  componerTelefonoVe,
  descomponerTelefonoVe,
  DIGITOS_ABONADO_VE,
  MAX_CEDULA,
  MAX_CLAVE,
  MAX_CORREO,
  MAX_NOMBRE,
  MAX_USUARIO,
  obtenerMaxCedula,
  obtenerReglaCedula,
  OPCIONES_PREFIJO_VE,
  OPCIONES_ROL,
  OPCIONES_TIPO_CEDULA,
  sanitizarAbonadoVe,
  sanitizarCedula,
  sanitizarNombreUsuario,
  sanitizarSoloTexto,
  validarFormularioUsuario,
} from '../validators/usuarioValidator';

const ESTADO_INICIAL = {
  nombre: '',
  apellido: '',
  tipoCedula: 'V',
  cedula: '',
  nombreUsuario: '',
  clave: '',
  rol: 'entrenador',
  correo: '',
  telefonoPrefijo: '0412',
  telefonoAbonado: '',
};

const DISPONIBILIDAD_INICIAL = {
  verificando: false,
  cedula: '',
  nombreUsuario: '',
  correo: '',
  telefono: '',
};

export function UsuarioFormModal({
  visible,
  usuarioEditar = null,
  esPropio = false,
  guardando = false,
  onGuardar,
  onSolicitarRestablecerClave,
  onCerrar,
}) {
  const { colors } = useTheme();
  const modoEdicion = Boolean(usuarioEditar);

  const [valores, setValores] = useState(ESTADO_INICIAL);
  const [tocado, setTocado] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [disponibilidad, setDisponibilidad] = useState(DISPONIBILIDAD_INICIAL);

  useEffect(() => {
    if (!visible) {
      return;
    }

    setErrorGeneral('');
    setTocado({});
    setDisponibilidad(DISPONIBILIDAD_INICIAL);

    if (usuarioEditar) {
      const { prefijo, abonado } = descomponerTelefonoVe(usuarioEditar.telefono);
      setValores({
        nombre: usuarioEditar.nombre || '',
        apellido: usuarioEditar.apellido || '',
        tipoCedula: usuarioEditar.tipo_cedula || 'V',
        cedula: usuarioEditar.cedula || '',
        nombreUsuario: usuarioEditar.nombre_usuario || '',
        clave: '',
        rol: usuarioEditar.rol_codigo || usuarioEditar.rol || 'entrenador',
        correo: usuarioEditar.correo || '',
        telefonoPrefijo: prefijo,
        telefonoAbonado: abonado,
      });
    } else {
      setValores(ESTADO_INICIAL);
    }
  }, [visible, usuarioEditar]);

  const validacion = useMemo(
    () => validarFormularioUsuario(valores, { modoEdicion }),
    [valores, modoEdicion]
  );

  // Verificación asíncrona de unicidad con debounce de 400ms (Memory.md)
  useEffect(() => {
    if (!visible) {
      return undefined;
    }

    const params = {};
    if (!validacion.errores.cedula && valores.cedula) {
      params.tipoCedula = valores.tipoCedula;
      params.cedula = valores.cedula;
    }
    if (!validacion.errores.nombreUsuario && valores.nombreUsuario) {
      params.nombreUsuario = valores.nombreUsuario;
    }
    if (!validacion.errores.correo && valores.correo.trim()) {
      params.correo = valores.correo.trim().toLowerCase();
    }
    const telefonoCompuesto = componerTelefonoVe(
      valores.telefonoPrefijo,
      valores.telefonoAbonado
    );
    if (!validacion.errores.telefonoAbonado && telefonoCompuesto) {
      params.telefono = telefonoCompuesto;
    }
    if (modoEdicion && usuarioEditar?.id) {
      params.excluirId = usuarioEditar.id;
    }

    const hayCamposParaVerificar = Boolean(
      params.cedula || params.nombreUsuario || params.correo || params.telefono
    );

    if (!hayCamposParaVerificar) {
      setDisponibilidad(DISPONIBILIDAD_INICIAL);
      return undefined;
    }

    let cancelado = false;
    setDisponibilidad((prev) => ({ ...prev, verificando: true }));

    const timer = setTimeout(async () => {
      try {
        const res = await usuarioService.verificarDisponibilidad(params);
        if (cancelado) {
          return;
        }
        setDisponibilidad({
          verificando: false,
          cedula:
            res?.cedula_disponible === false
              ? 'Esta cédula ya está registrada en la academia.'
              : '',
          nombreUsuario:
            res?.nombre_usuario_disponible === false
              ? 'Este nombre de usuario ya está en uso.'
              : '',
          correo:
            res?.correo_disponible === false ? 'Este correo ya pertenece a otro usuario.' : '',
          telefono:
            res?.telefono_disponible === false
              ? 'Este teléfono ya pertenece a otro usuario.'
              : '',
        });
      } catch {
        if (!cancelado) {
          setDisponibilidad((prev) => ({ ...prev, verificando: false }));
        }
      }
    }, 400);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [
    visible,
    modoEdicion,
    usuarioEditar?.id,
    valores.tipoCedula,
    valores.cedula,
    valores.nombreUsuario,
    valores.correo,
    valores.telefonoPrefijo,
    valores.telefonoAbonado,
    validacion.errores.cedula,
    validacion.errores.nombreUsuario,
    validacion.errores.correo,
    validacion.errores.telefonoAbonado,
  ]);

  const actualizarCampo = (campo, valor) => {
    setValores((prev) => ({ ...prev, [campo]: valor }));
    setTocado((prev) => ({ ...prev, [campo]: true }));
    if (errorGeneral) {
      setErrorGeneral('');
    }
  };

  const hayConflictoUnicidad = Boolean(
    disponibilidad.cedula ||
      disponibilidad.nombreUsuario ||
      disponibilidad.correo ||
      disponibilidad.telefono
  );

  const puedeGuardar =
    validacion.esValido && !disponibilidad.verificando && !hayConflictoUnicidad && !guardando;

  const manejarGuardar = async () => {
    setTocado({
      nombre: true,
      apellido: true,
      cedula: true,
      nombreUsuario: true,
      clave: true,
      rol: true,
      correo: true,
      telefonoAbonado: true,
    });

    if (!puedeGuardar) {
      return;
    }

    const telefonoFinal = componerTelefonoVe(valores.telefonoPrefijo, valores.telefonoAbonado);
    const correoFinal = valores.correo.trim() ? valores.correo.trim().toLowerCase() : null;

    const payload = modoEdicion
      ? {
          nombre: valores.nombre.trim(),
          apellido: valores.apellido.trim(),
          tipo_cedula: valores.tipoCedula,
          cedula: valores.cedula.trim(),
          nombre_usuario: valores.nombreUsuario.trim().toLowerCase(),
          rol: valores.rol,
          correo: correoFinal,
          telefono: telefonoFinal,
        }
      : {
          nombre: valores.nombre.trim(),
          apellido: valores.apellido.trim(),
          tipo_cedula: valores.tipoCedula,
          cedula: valores.cedula.trim(),
          nombre_usuario: valores.nombreUsuario.trim().toLowerCase(),
          clave: valores.clave,
          rol: valores.rol,
          correo: correoFinal,
          telefono: telefonoFinal,
        };

    try {
      setErrorGeneral('');
      await onGuardar(payload);
    } catch (error) {
      setErrorGeneral(
        error?.mensaje || error?.message || 'No se pudo guardar el usuario. Intenta de nuevo.'
      );
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo={modoEdicion ? 'Editar usuario' : 'Nuevo usuario'}
      subtitulo={
        modoEdicion
          ? 'Actualiza datos de contacto o rol del miembro del equipo.'
          : 'Crea un acceso de administrador o entrenador para tu academia.'
      }
      errorGeneral={errorGeneral}
      textoGuardar={modoEdicion ? 'Guardar cambios' : 'Crear usuario'}
      guardando={guardando}
      puedeGuardar={puedeGuardar}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Input
        etiqueta="Nombre"
        valor={valores.nombre}
        onChangeText={(texto) => actualizarCampo('nombre', sanitizarSoloTexto(texto))}
        placeholder="Ej. Carlos"
        regla="Solo letras. Máximo 50 caracteres."
        error={tocado.nombre ? validacion.errores.nombre : ''}
        maxLength={MAX_NOMBRE}
        mostrarContador
        autoCapitalize="words"
        deshabilitado={guardando}
      />

      <Input
        etiqueta="Apellido"
        valor={valores.apellido}
        onChangeText={(texto) => actualizarCampo('apellido', sanitizarSoloTexto(texto))}
        placeholder="Ej. Mendoza"
        regla="Solo letras. Máximo 50 caracteres."
        error={tocado.apellido ? validacion.errores.apellido : ''}
        maxLength={MAX_NOMBRE}
        mostrarContador
        autoCapitalize="words"
        deshabilitado={guardando}
      />

      <Select
        etiqueta="Rol en la academia"
        valor={valores.rol}
        opciones={OPCIONES_ROL}
        onSeleccionar={(rol) => actualizarCampo('rol', rol)}
        error={tocado.rol ? validacion.errores.rol : ''}
        deshabilitado={guardando}
      />

      <View style={styles.filaDoble}>
        <View style={styles.columnaPrefijoDoc}>
          <Select
            etiqueta="Tipo"
            valor={valores.tipoCedula}
            opciones={OPCIONES_TIPO_CEDULA}
            onSeleccionar={(tipo) => {
              setValores((prev) => ({
                ...prev,
                tipoCedula: tipo,
                cedula: sanitizarCedula(prev.cedula, tipo),
              }));
              setTocado((prev) => ({ ...prev, cedula: true }));
            }}
            tituloModal="Tipo de documento"
            deshabilitado={guardando}
          />
        </View>
        <View style={styles.columnaFlexible}>
          <Input
            etiqueta="Cédula o documento"
            valor={valores.cedula}
            onChangeText={(texto) =>
              actualizarCampo('cedula', sanitizarCedula(texto, valores.tipoCedula))
            }
            placeholder="Ej. 24567890"
            regla={
              disponibilidad.verificando && valores.cedula
                ? 'Verificando disponibilidad...'
                : obtenerReglaCedula(valores.tipoCedula)
            }
            error={
              (tocado.cedula ? validacion.errores.cedula : '') || disponibilidad.cedula
            }
            maxLength={obtenerMaxCedula(valores.tipoCedula)}
            mostrarContador
            keyboardType={valores.tipoCedula === 'P' ? 'default' : 'numeric'}
            autoCapitalize="characters"
            deshabilitado={guardando}
          />
        </View>
      </View>

      <Input
        etiqueta="Nombre de usuario"
        valor={valores.nombreUsuario}
        onChangeText={(texto) => actualizarCampo('nombreUsuario', sanitizarNombreUsuario(texto))}
        placeholder="Ej. cmendoza"
        regla={
          disponibilidad.verificando && valores.nombreUsuario
            ? 'Verificando disponibilidad...'
            : 'Entre 3 y 20 caracteres, sin espacios.'
        }
        error={
          (tocado.nombreUsuario ? validacion.errores.nombreUsuario : '') ||
          disponibilidad.nombreUsuario
        }
        maxLength={MAX_USUARIO}
        mostrarContador
        autoCapitalize="none"
        autoCorrect={false}
        deshabilitado={guardando}
        iconoIzquierdo={<User size={18} strokeWidth={1.75} color={colors.textMuted} />}
      />

      {!modoEdicion ? (
        <Input
          etiqueta="Contraseña inicial"
          valor={valores.clave}
          onChangeText={(texto) => actualizarCampo('clave', texto)}
          placeholder="Ej. Entrenador2026*"
          regla="8 a 32 caracteres: mayúscula, minúscula, número y símbolo."
          error={tocado.clave ? validacion.errores.clave : ''}
          maxLength={MAX_CLAVE}
          mostrarContador
          seguro
          autoCapitalize="none"
          autoCorrect={false}
          deshabilitado={guardando}
          iconoIzquierdo={<Lock size={18} strokeWidth={1.75} color={colors.textMuted} />}
        />
      ) : null}

      <Input
        etiqueta="Correo electrónico (opcional)"
        valor={valores.correo}
        onChangeText={(texto) => actualizarCampo('correo', texto.replace(/\s+/g, ''))}
        placeholder="Ej. carlos@obeliscofc.com"
        regla={
          disponibilidad.verificando && valores.correo
            ? 'Verificando disponibilidad...'
            : 'Opcional. Debe ser único dentro de la academia.'
        }
        error={(tocado.correo ? validacion.errores.correo : '') || disponibilidad.correo}
        maxLength={MAX_CORREO}
        mostrarContador
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        deshabilitado={guardando}
        iconoIzquierdo={<Mail size={18} strokeWidth={1.75} color={colors.textMuted} />}
      />

      <View style={styles.filaDoble}>
        <View style={styles.columnaPrefijoTel}>
          <Select
            etiqueta="Prefijo"
            valor={valores.telefonoPrefijo}
            opciones={OPCIONES_PREFIJO_VE}
            onSeleccionar={(prefijo) => actualizarCampo('telefonoPrefijo', prefijo)}
            tituloModal="Operadora móvil (VE)"
            deshabilitado={guardando}
          />
        </View>
        <View style={styles.columnaFlexible}>
          <Input
            etiqueta="Teléfono móvil (opcional)"
            valor={valores.telefonoAbonado}
            onChangeText={(texto) =>
              actualizarCampo('telefonoAbonado', sanitizarAbonadoVe(texto))
            }
            placeholder="1234567"
            regla={
              disponibilidad.verificando && valores.telefonoAbonado
                ? 'Verificando disponibilidad...'
                : '7 dígitos de abonado (11 en total).'
            }
            error={
              (tocado.telefonoAbonado ? validacion.errores.telefonoAbonado : '') ||
              disponibilidad.telefono
            }
            maxLength={DIGITOS_ABONADO_VE}
            mostrarContador
            keyboardType="numeric"
            deshabilitado={guardando}
            iconoIzquierdo={<Phone size={18} strokeWidth={1.75} color={colors.textMuted} />}
          />
        </View>
      </View>

      {modoEdicion && !esPropio && typeof onSolicitarRestablecerClave === 'function' ? (
        <View
          style={[
            styles.bloqueSeguridad,
            { borderTopColor: colors.borderSubtle },
          ]}
        >
          <Button
            titulo="Restablecer contraseña"
            variante="secundario"
            onPress={() => onSolicitarRestablecerClave(usuarioEditar)}
            deshabilitado={guardando}
            iconoIzquierdo={
              <KeyRound size={16} strokeWidth={1.75} color={colors.brandInteractive} />
            }
          />
        </View>
      ) : null}
    </FormModal>
  );
}

const styles = StyleSheet.create({
  filaDoble: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  columnaPrefijoDoc: {
    width: 86,
  },
  columnaPrefijoTel: {
    width: 108,
  },
  columnaFlexible: {
    flex: 1,
  },
  bloqueSeguridad: {
    paddingTop: SPACING.md,
    borderTopWidth: 1,
  },
});

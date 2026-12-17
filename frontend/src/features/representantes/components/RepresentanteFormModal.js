import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Mail, MapPin, Phone } from 'lucide-react-native';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { SPACING } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { representanteService } from '../services/representanteService';
import {
  componerTelefonoVe,
  descomponerTelefonoVe,
  DIGITOS_ABONADO_VE,
  MAX_CEDULA,
  MAX_CORREO,
  MAX_DIRECCION,
  MAX_NOMBRE,
  obtenerMaxCedula,
  obtenerReglaCedula,
  OPCIONES_PREFIJO_VE,
  OPCIONES_TIPO_CEDULA,
  sanitizarAbonadoVe,
  sanitizarCedula,
  sanitizarDireccion,
  sanitizarSoloTexto,
  validarFormularioRepresentante,
} from '../validators/representanteValidator';

const ESTADO_INICIAL = {
  nombre: '',
  apellido: '',
  tipoCedula: 'V',
  cedula: '',
  telefonoPrefijo: '0412',
  telefonoAbonado: '',
  correo: '',
  direccion: '',
};

const DISPONIBILIDAD_INICIAL = {
  verificando: false,
  cedula: '',
  telefono: '',
  correo: '',
};

export function RepresentanteFormModal({
  visible,
  representanteEditar = null,
  guardando = false,
  onGuardar,
  onCerrar,
}) {
  const { colors } = useTheme();
  const modoEdicion = Boolean(representanteEditar);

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

    if (representanteEditar) {
      const { prefijo, abonado } = descomponerTelefonoVe(representanteEditar.telefono);
      setValores({
        nombre: representanteEditar.nombre || '',
        apellido: representanteEditar.apellido || '',
        tipoCedula: representanteEditar.tipo_cedula || 'V',
        cedula: representanteEditar.cedula || '',
        telefonoPrefijo: prefijo,
        telefonoAbonado: abonado,
        correo: representanteEditar.correo || '',
        direccion: representanteEditar.direccion || '',
      });
    } else {
      setValores(ESTADO_INICIAL);
    }
  }, [visible, representanteEditar]);

  const validacion = useMemo(() => validarFormularioRepresentante(valores), [valores]);

  // Verificación asíncrona con debounce de 400ms contra /api/v1/representantes/disponibilidad
  useEffect(() => {
    if (!visible) {
      return undefined;
    }

    const params = {};
    if (!validacion.errores.cedula && valores.cedula) {
      params.tipoCedula = valores.tipoCedula;
      params.cedula = valores.cedula;
    }
    const telefonoCompuesto = componerTelefonoVe(
      valores.telefonoPrefijo,
      valores.telefonoAbonado
    );
    if (!validacion.errores.telefonoAbonado && telefonoCompuesto) {
      params.telefono = telefonoCompuesto;
    }
    if (!validacion.errores.correo && valores.correo.trim()) {
      params.correo = valores.correo.trim().toLowerCase();
    }
    if (modoEdicion && representanteEditar?.id) {
      params.excluirId = representanteEditar.id;
    }

    const hayCampos = Boolean(params.cedula || params.telefono || params.correo);
    if (!hayCampos) {
      setDisponibilidad(DISPONIBILIDAD_INICIAL);
      return undefined;
    }

    let cancelado = false;
    setDisponibilidad((prev) => ({ ...prev, verificando: true }));

    const timer = setTimeout(async () => {
      try {
        const res = await representanteService.verificarDisponibilidad(params);
        if (cancelado) {
          return;
        }

        let errorCedula = '';
        if (res?.cedula_disponible === false) {
          if (res?.origen_conflicto === 'representante' && res?.representante) {
            errorCedula = `Ya registrado: ${res.representante.nombre} ${res.representante.apellido}. Puedes reutilizarlo en Familiares.`;
          } else if (res?.origen_conflicto === 'personal') {
            errorCedula = 'Esta cédula pertenece a un miembro del personal de la academia.';
          } else if (res?.origen_conflicto === 'jugador') {
            errorCedula = 'Esta cédula pertenece a un atleta registrado en la academia.';
          } else {
            errorCedula = 'Esta cédula ya está registrada en la academia.';
          }
        }

        setDisponibilidad({
          verificando: false,
          cedula: errorCedula,
          telefono:
            res?.telefono_disponible === false
              ? 'Este teléfono ya está registrado en la academia.'
              : '',
          correo:
            res?.correo_disponible === false
              ? 'Este correo ya está registrado en la academia.'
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
    representanteEditar?.id,
    valores.tipoCedula,
    valores.cedula,
    valores.telefonoPrefijo,
    valores.telefonoAbonado,
    valores.correo,
    validacion.errores.cedula,
    validacion.errores.telefonoAbonado,
    validacion.errores.correo,
  ]);

  const actualizarCampo = (campo, valor) => {
    setValores((prev) => ({ ...prev, [campo]: valor }));
    setTocado((prev) => ({ ...prev, [campo]: true }));
    if (errorGeneral) {
      setErrorGeneral('');
    }
  };

  const hayConflictoUnicidad = Boolean(
    disponibilidad.cedula || disponibilidad.telefono || disponibilidad.correo
  );

  const puedeGuardar =
    validacion.esValido && !disponibilidad.verificando && !hayConflictoUnicidad && !guardando;

  const manejarGuardar = async () => {
    setTocado({
      nombre: true,
      apellido: true,
      cedula: true,
      telefonoAbonado: true,
      correo: true,
      direccion: true,
    });

    if (!puedeGuardar) {
      return;
    }

    const basePayload = {
      nombre: valores.nombre.trim(),
      apellido: valores.apellido.trim(),
      tipo_cedula: valores.tipoCedula,
      cedula: valores.cedula.trim(),
      telefono: componerTelefonoVe(valores.telefonoPrefijo, valores.telefonoAbonado),
      correo: valores.correo.trim() ? valores.correo.trim().toLowerCase() : null,
      direccion: valores.direccion.trim() ? valores.direccion.trim() : null,
    };

    const payload = modoEdicion ? basePayload : { ...basePayload, estado: 'activo' };

    try {
      setErrorGeneral('');
      await onGuardar(payload);
    } catch (error) {
      setErrorGeneral(
        error?.mensaje || error?.message || 'No se pudo guardar el representante. Intenta de nuevo.'
      );
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo={modoEdicion ? 'Editar representante' : 'Nuevo representante'}
      subtitulo={
        modoEdicion
          ? 'Actualiza los datos de contacto o identificación del familiar.'
          : 'Registra al responsable familiar para vincularlo a uno o varios atletas.'
      }
      errorGeneral={errorGeneral}
      textoGuardar={modoEdicion ? 'Guardar cambios' : 'Guardar representante'}
      guardando={guardando}
      puedeGuardar={puedeGuardar}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Input
        etiqueta="Nombre"
        valor={valores.nombre}
        onChangeText={(texto) => actualizarCampo('nombre', sanitizarSoloTexto(texto))}
        placeholder="Ej. María"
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
        placeholder="Ej. Morales"
        regla="Solo letras. Máximo 50 caracteres."
        error={tocado.apellido ? validacion.errores.apellido : ''}
        maxLength={MAX_NOMBRE}
        mostrarContador
        autoCapitalize="words"
        deshabilitado={guardando}
      />

      <View style={styles.filaDoble}>
        <View style={styles.columnaTipoDoc}>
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
            placeholder="Ej. 18456789"
            regla={
              disponibilidad.verificando && valores.cedula
                ? 'Verificando disponibilidad...'
                : obtenerReglaCedula(valores.tipoCedula)
            }
            error={(tocado.cedula ? validacion.errores.cedula : '') || disponibilidad.cedula}
            maxLength={obtenerMaxCedula(valores.tipoCedula)}
            mostrarContador
            keyboardType={valores.tipoCedula === 'P' ? 'default' : 'numeric'}
            autoCapitalize="characters"
            deshabilitado={guardando}
          />
        </View>
      </View>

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
            etiqueta="Teléfono móvil"
            valor={valores.telefonoAbonado}
            onChangeText={(texto) =>
              actualizarCampo('telefonoAbonado', sanitizarAbonadoVe(texto))
            }
            placeholder="1234567"
            regla={
              disponibilidad.verificando && valores.telefonoAbonado
                ? 'Verificando disponibilidad...'
                : 'Obligatorio. 7 dígitos de abonado (11 en total).'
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

      <Input
        etiqueta="Correo electrónico (opcional)"
        valor={valores.correo}
        onChangeText={(texto) => actualizarCampo('correo', texto.replace(/\s+/g, ''))}
        placeholder="Ej. maria.morales@correo.com"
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

      <Input
        etiqueta="Dirección (opcional)"
        valor={valores.direccion}
        onChangeText={(texto) => actualizarCampo('direccion', sanitizarDireccion(texto))}
        placeholder="Ej. Urb. El Obelisco, Calle 4, Barquisimeto"
        regla="Opcional. Referencia de domicilio familiar. Máximo 200."
        error={tocado.direccion ? validacion.errores.direccion : ''}
        maxLength={MAX_DIRECCION}
        mostrarContador
        deshabilitado={guardando}
        iconoIzquierdo={<MapPin size={18} strokeWidth={1.75} color={colors.textMuted} />}
      />
    </FormModal>
  );
}

const styles = StyleSheet.create({
  filaDoble: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  columnaTipoDoc: {
    width: 86,
  },
  columnaPrefijoTel: {
    width: 108,
  },
  columnaFlexible: {
    flex: 1,
  },
});

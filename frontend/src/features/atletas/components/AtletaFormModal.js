import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DatePicker } from '../../../shared/components/DatePicker';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { ToggleCheck } from '../../../shared/components/ToggleCheck';
import { SPACING } from '../../../shared/theme/tokens';
import { atletaService } from '../services/atletaService';
import {
  calcularEdadCumplida,
  EDAD_MAXIMA_ATLETA,
  EDAD_MINIMA_ATLETA,
  MAX_CEDULA,
  MAX_NOMBRE,
  obtenerLimitesNacimientoAtleta,
  obtenerMaxCedula,
  obtenerReglaCedula,
  OPCIONES_ESTADO_ATLETA,
  OPCIONES_GENERO_ATLETA,
  OPCIONES_TIPO_CEDULA_ATLETA,
  sanitizarCedula,
  sanitizarSoloTexto,
  validarFormularioAtleta,
} from '../validators/atletaValidator';

const ESTADO_INICIAL = {
  nombre: '',
  apellido: '',
  fechaNacimiento: '',
  genero: 'M',
  poseeCedula: false,
  tipoCedula: 'V',
  cedula: '',
  estado: 'activo',
};

const DISPONIBILIDAD_INICIAL = {
  verificando: false,
  cedula: '',
};

export function AtletaFormModal({
  visible,
  atletaEditar = null,
  guardando = false,
  onGuardar,
  onCerrar,
}) {
  const modoEdicion = Boolean(atletaEditar);
  const limitesNacimiento = useMemo(() => obtenerLimitesNacimientoAtleta(), []);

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

    if (atletaEditar) {
      const tieneDoc = Boolean(atletaEditar.tipo_cedula && atletaEditar.cedula);
      setValores({
        nombre: atletaEditar.nombre || '',
        apellido: atletaEditar.apellido || '',
        fechaNacimiento: atletaEditar.fecha_nacimiento
          ? String(atletaEditar.fecha_nacimiento).slice(0, 10)
          : '',
        genero: atletaEditar.genero === 'F' ? 'F' : 'M',
        poseeCedula: tieneDoc,
        tipoCedula: atletaEditar.tipo_cedula || 'V',
        cedula: atletaEditar.cedula || '',
        estado: atletaEditar.estado || 'activo',
      });
    } else {
      setValores(ESTADO_INICIAL);
    }
  }, [visible, atletaEditar]);

  const validacion = useMemo(() => validarFormularioAtleta(valores), [valores]);
  const edadCalculada = useMemo(
    () => calcularEdadCumplida(valores.fechaNacimiento),
    [valores.fechaNacimiento]
  );

  // Verificación asíncrona con debounce de 400ms contra /api/v1/jugadores/disponibilidad
  useEffect(() => {
    if (!visible) {
      return undefined;
    }

    if (!valores.poseeCedula || validacion.errores.cedula || !valores.cedula) {
      setDisponibilidad(DISPONIBILIDAD_INICIAL);
      return undefined;
    }

    let cancelado = false;
    setDisponibilidad((prev) => ({ ...prev, verificando: true }));

    const timer = setTimeout(async () => {
      try {
        const res = await atletaService.verificarDisponibilidad({
          tipoCedula: valores.tipoCedula,
          cedula: valores.cedula,
          excluirId: modoEdicion ? atletaEditar?.id : undefined,
        });
        if (cancelado) {
          return;
        }
        setDisponibilidad({
          verificando: false,
          cedula:
            res?.cedula_disponible === false
              ? res?.mensaje || 'Esta cédula ya está registrada en la academia.'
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
    atletaEditar?.id,
    valores.poseeCedula,
    valores.tipoCedula,
    valores.cedula,
    validacion.errores.cedula,
  ]);

  const actualizarCampo = (campo, valor) => {
    setValores((prev) => ({ ...prev, [campo]: valor }));
    setTocado((prev) => ({ ...prev, [campo]: true }));
    if (errorGeneral) {
      setErrorGeneral('');
    }
  };

  const hayConflictoCedula = Boolean(valores.poseeCedula && disponibilidad.cedula);
  const puedeGuardar =
    validacion.esValido && !disponibilidad.verificando && !hayConflictoCedula && !guardando;

  const manejarGuardar = async () => {
    setTocado({
      nombre: true,
      apellido: true,
      fechaNacimiento: true,
      genero: true,
      cedula: true,
    });

    if (!puedeGuardar) {
      return;
    }

    const basePayload = {
      nombre: valores.nombre.trim(),
      apellido: valores.apellido.trim(),
      fecha_nacimiento: valores.fechaNacimiento.trim(),
      tipo_cedula: valores.poseeCedula ? valores.tipoCedula : null,
      cedula: valores.poseeCedula ? valores.cedula.trim() : null,
      genero: valores.genero,
    };

    const payload = modoEdicion ? basePayload : { ...basePayload, estado: 'activo' };
    const nuevoEstado =
      modoEdicion && valores.estado !== atletaEditar?.estado ? valores.estado : null;

    try {
      setErrorGeneral('');
      await onGuardar(payload, { nuevoEstado });
    } catch (error) {
      setErrorGeneral(
        error?.mensaje || error?.message || 'No se pudo guardar el atleta. Intenta de nuevo.'
      );
    }
  };

  const reglaNacimiento =
    edadCalculada !== null && !validacion.errores.fechaNacimiento
      ? `Edad cumplida: ${edadCalculada} años.`
      : `Edad permitida: entre ${EDAD_MINIMA_ATLETA} y ${EDAD_MAXIMA_ATLETA} años cumplidos.`;

  return (
    <FormModal
      visible={visible}
      titulo={modoEdicion ? 'Editar atleta' : 'Nuevo atleta'}
      subtitulo={
        modoEdicion
          ? 'Actualiza los datos civiles o el estado deportivo del atleta.'
          : 'Registra al jugador. La cédula es opcional para categorías infantiles.'
      }
      errorGeneral={errorGeneral}
      textoGuardar={modoEdicion ? 'Guardar cambios' : 'Guardar atleta'}
      guardando={guardando}
      puedeGuardar={puedeGuardar}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Input
        etiqueta="Nombre"
        valor={valores.nombre}
        onChangeText={(texto) => actualizarCampo('nombre', sanitizarSoloTexto(texto))}
        placeholder="Ej. Santiago"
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

      <DatePicker
        etiqueta="Fecha de nacimiento"
        valor={valores.fechaNacimiento}
        onSeleccionar={(fecha) => actualizarCampo('fechaNacimiento', fecha)}
        placeholder="Seleccionar fecha de nacimiento"
        fechaMinima={limitesNacimiento.fechaMinima}
        fechaMaxima={limitesNacimiento.fechaMaxima}
        fechaSugerida={limitesNacimiento.fechaSugerida}
        regla={reglaNacimiento}
        error={tocado.fechaNacimiento ? validacion.errores.fechaNacimiento : ''}
        tituloModal="Fecha de nacimiento"
        deshabilitado={guardando}
      />

      <Select
        etiqueta="Género"
        valor={valores.genero}
        opciones={OPCIONES_GENERO_ATLETA}
        onSeleccionar={(genero) => actualizarCampo('genero', genero)}
        error={tocado.genero ? validacion.errores.genero : ''}
        tituloModal="Seleccionar género"
        deshabilitado={guardando}
      />

      <ToggleCheck
        etiqueta="Posee cédula de identidad"
        descripcion="Desactiva esta opción para niños que aún no tienen documento propio."
        valor={valores.poseeCedula}
        onCambiar={(activo) => {
          setValores((prev) => ({
            ...prev,
            poseeCedula: activo,
            cedula: activo ? prev.cedula : '',
          }));
          if (!activo) {
            setDisponibilidad(DISPONIBILIDAD_INICIAL);
          }
        }}
        deshabilitado={guardando}
      />

      {valores.poseeCedula ? (
        <View style={styles.filaDoble}>
          <View style={styles.columnaTipo}>
            <Select
              etiqueta="Tipo"
              valor={valores.tipoCedula}
              opciones={OPCIONES_TIPO_CEDULA_ATLETA}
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
              placeholder="Ej. 32456789"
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
      ) : null}

      {modoEdicion ? (
        <Select
          etiqueta="Estado deportivo"
          valor={valores.estado}
          opciones={OPCIONES_ESTADO_ATLETA}
          onSeleccionar={(estado) => actualizarCampo('estado', estado)}
          tituloModal="Estado del atleta"
          deshabilitado={guardando}
        />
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
  columnaTipo: {
    width: 86,
  },
  columnaFlexible: {
    flex: 1,
  },
});

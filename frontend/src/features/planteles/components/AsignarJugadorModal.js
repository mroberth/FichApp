import React, { useEffect, useMemo, useState } from 'react';
import { Hash } from 'lucide-react-native';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { useTheme } from '../../../shared/theme/ThemeContext';
import { calcularEdadCumplida } from '../../atletas/validators/atletaValidator';
import {
  MAX_DORSAL,
  OPCIONES_POSICION,
  OPCIONES_TIPO_ASIGNACION,
  sanitizarDorsal,
  validarFormularioAsignarJugador,
} from '../validators/plantelValidator';

const ESTADO_INICIAL = {
  idJugador: '',
  tipoAsignacion: 'base',
  dorsal: '',
  posicion: '',
};

const FILTROS_SELECTOR_ATLETA = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'M', etiqueta: 'Masculino' },
  { valor: 'F', etiqueta: 'Femenino' },
  { valor: 'sin_cedula', etiqueta: 'Sin cédula' },
];

export function AsignarJugadorModal({
  visible,
  asignacionEditar = null,
  equipo = null,
  temporada = null,
  atletasCatalogo = [],
  jugadoresEnPlantel = [],
  guardando = false,
  onGuardar,
  onCerrar,
}) {
  const { colors } = useTheme();
  const modoEdicion = Boolean(asignacionEditar);

  const [valores, setValores] = useState(ESTADO_INICIAL);
  const [tocado, setTocado] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (!visible) {
      return;
    }

    setErrorGeneral('');
    setTocado({});

    if (asignacionEditar) {
      setValores({
        idJugador: asignacionEditar.id_jugador || '',
        tipoAsignacion: asignacionEditar.tipo_asignacion || 'base',
        dorsal: asignacionEditar.dorsal || '',
        posicion: asignacionEditar.posicion || '',
      });
    } else {
      setValores(ESTADO_INICIAL);
    }
  }, [visible, asignacionEditar]);

  const idsYaEnPlantel = useMemo(
    () => new Set(jugadoresEnPlantel.map((j) => j.id_jugador)),
    [jugadoresEnPlantel]
  );

  const opcionesAtletas = useMemo(() => {
    return atletasCatalogo
      .filter((atleta) => !idsYaEnPlantel.has(atleta.id))
      .map((atleta) => {
        const edad = calcularEdadCumplida(atleta.fecha_nacimiento);
        const anioNac = String(atleta.fecha_nacimiento || '').slice(0, 4);
        const tieneCedula = Boolean(atleta.tipo_cedula && atleta.cedula);
        const doc = tieneCedula ? `${atleta.tipo_cedula}-${atleta.cedula}` : 'Sin cédula';
        const generoTxt = atleta.genero === 'F' ? 'Femenino' : 'Masculino';

        return {
          valor: atleta.id,
          etiqueta: `${atleta.nombre} ${atleta.apellido}`,
          descripcion: [edad !== null ? `${edad} años (${anioNac})` : '', doc, generoTxt]
            .filter(Boolean)
            .join(', '),
          textoBusqueda: [
            atleta.nombre,
            atleta.apellido,
            atleta.cedula || '',
            doc,
            anioNac,
            generoTxt,
          ].join(' '),
          meta: {
            genero: atleta.genero,
            tieneCedula,
          },
        };
      });
  }, [atletasCatalogo, idsYaEnPlantel]);

  const dorsalDuplicado = useMemo(() => {
    const dorsalNorm = valores.dorsal.trim().toUpperCase();
    if (!dorsalNorm) {
      return '';
    }
    const otro = jugadoresEnPlantel.find(
      (j) =>
        j.id !== asignacionEditar?.id &&
        String(j.dorsal || '').trim().toUpperCase() === dorsalNorm
    );
    if (!otro) {
      return '';
    }
    return `El dorsal #${dorsalNorm} ya pertenece a ${otro.nombre} ${otro.apellido} en este plantel.`;
  }, [valores.dorsal, jugadoresEnPlantel, asignacionEditar?.id]);

  const validacion = useMemo(
    () => validarFormularioAsignarJugador(valores, { modoEdicion }),
    [valores, modoEdicion]
  );

  const sinAtletasDisponibles = !modoEdicion && opcionesAtletas.length === 0;
  const puedeGuardar =
    validacion.esValido && !dorsalDuplicado && !sinAtletasDisponibles && !guardando;

  const actualizarCampo = (campo, valor) => {
    setValores((prev) => ({ ...prev, [campo]: valor }));
    setTocado((prev) => ({ ...prev, [campo]: true }));
    if (errorGeneral) {
      setErrorGeneral('');
    }
  };

  const manejarGuardar = async () => {
    setTocado({
      idJugador: true,
      tipoAsignacion: true,
      dorsal: true,
      posicion: true,
    });

    if (!puedeGuardar) {
      return;
    }

    const payload = modoEdicion
      ? {
          tipo_asignacion: valores.tipoAsignacion,
          dorsal: valores.dorsal.trim() || null,
          posicion: valores.posicion.trim() || null,
        }
      : {
          id_jugador: valores.idJugador,
          id_temporada: temporada?.id || null,
          tipo_asignacion: valores.tipoAsignacion,
          dorsal: valores.dorsal.trim() || null,
          posicion: valores.posicion.trim() || null,
        };

    try {
      setErrorGeneral('');
      await onGuardar(payload);
    } catch (error) {
      setErrorGeneral(
        error?.mensaje || error?.message || 'No se pudo guardar la asignación del atleta.'
      );
    }
  };

  const anioBase = equipo?.categoria_anio_base ? Number(equipo.categoria_anio_base) : null;
  const reglaAtleta = anioBase
    ? `Categoría ${equipo?.categoria_nombre || ''} (año base ${anioBase}): elegible para nacidos entre ${anioBase} y ${anioBase + 2}.`
    : 'Busca por nombre, apellido, cédula o año de nacimiento.';
  const detalleCategoria = equipo?.categoria_nombre
    ? `${equipo.categoria_nombre}${anioBase ? ` (${anioBase})` : ''}`
    : '';

  return (
    <FormModal
      visible={visible}
      titulo={modoEdicion ? 'Editar asignación' : 'Asignar atleta al plantel'}
      subtitulo={
        modoEdicion
          ? `${asignacionEditar.nombre} ${asignacionEditar.apellido} (${equipo?.nombre || 'Equipo'})`
          : [equipo?.nombre || 'Equipo', detalleCategoria, temporada?.nombre || '']
              .filter(Boolean)
              .join(', ')
      }
      errorGeneral={errorGeneral}
      textoGuardar={modoEdicion ? 'Guardar cambios' : 'Asignar atleta'}
      guardando={guardando}
      puedeGuardar={puedeGuardar}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      {!modoEdicion ? (
        <Select
          etiqueta="Atleta activo"
          valor={valores.idJugador}
          opciones={opcionesAtletas}
          buscable
          placeholderBusqueda="Buscar por nombre, cédula o año (ej. 2015)"
          filtrosModal={FILTROS_SELECTOR_ATLETA}
          filtrarPorChip={(opcion, chip) => {
            if (chip === 'todos') {
              return true;
            }
            if (chip === 'sin_cedula') {
              return !opcion?.meta?.tieneCedula;
            }
            return opcion?.meta?.genero === chip;
          }}
          textoSinResultados="No hay atletas activos que coincidan con la búsqueda."
          placeholder={
            atletasCatalogo.length === 0
              ? 'No hay atletas activos inscritos'
              : opcionesAtletas.length === 0
                ? 'Todos los atletas activos ya están en este plantel'
                : 'Seleccionar atleta'
          }
          onSeleccionar={(idJugador) => actualizarCampo('idJugador', idJugador)}
          error={tocado.idJugador ? validacion.errores.idJugador : ''}
          regla={reglaAtleta}
          tituloModal="Seleccionar atleta"
          deshabilitado={guardando || sinAtletasDisponibles}
        />
      ) : null}

      <Select
        etiqueta="Tipo de asignación"
        valor={valores.tipoAsignacion}
        opciones={OPCIONES_TIPO_ASIGNACION}
        onSeleccionar={(tipo) => actualizarCampo('tipoAsignacion', tipo)}
        error={tocado.tipoAsignacion ? validacion.errores.tipoAsignacion : ''}
        regla="Cada atleta tiene un único equipo base por temporada y puede reforzar categorías superiores."
        tituloModal="Tipo de asignación"
        deshabilitado={guardando}
      />

      <Input
        etiqueta="Dorsal (opcional)"
        valor={valores.dorsal}
        onChangeText={(texto) => actualizarCampo('dorsal', sanitizarDorsal(texto))}
        placeholder="Ej. 10 o 10B"
        regla="Alfanumérico en mayúsculas, máximo 5 caracteres. Único en el equipo."
        error={dorsalDuplicado || (tocado.dorsal ? validacion.errores.dorsal : '')}
        maxLength={MAX_DORSAL}
        mostrarContador
        autoCapitalize="characters"
        deshabilitado={guardando}
        iconoIzquierdo={<Hash size={18} strokeWidth={1.75} color={colors.textMuted} />}
      />

      <Select
        etiqueta="Posición en cancha (opcional)"
        valor={valores.posicion}
        opciones={OPCIONES_POSICION}
        onSeleccionar={(posicion) => actualizarCampo('posicion', posicion)}
        error={tocado.posicion ? validacion.errores.posicion : ''}
        regla="Posición táctica principal del atleta en este plantel."
        tituloModal="Posición en cancha"
        deshabilitado={guardando}
      />
    </FormModal>
  );
}

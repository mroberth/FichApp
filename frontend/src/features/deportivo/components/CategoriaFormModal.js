import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Info, Layers } from 'lucide-react-native';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import {
  calcularEdadEnAnioActual,
  calcularSubPorAnioBase,
  construirNombreSub,
  construirOpcionesAnioBase,
  esNombreSubPuro,
  MAX_NOMBRE_ESTRUCTURA,
  obtenerAnioActual,
  OPCIONES_MODALIDAD,
  sanitizarNombreEntidad,
  validarFormularioCategoria,
} from '../validators/estructuraValidator';

const ESTADO_INICIAL = {
  nombre: '',
  modalidad: 'futbol_campo',
  anioBase: '',
};

export function CategoriaFormModal({
  visible,
  categoriaEditar = null,
  guardando = false,
  onGuardar,
  onCerrar,
}) {
  const { colors } = useTheme();
  const modoEdicion = Boolean(categoriaEditar);

  const [valores, setValores] = useState(ESTADO_INICIAL);
  const [tocado, setTocado] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (!visible) {
      return;
    }

    setErrorGeneral('');
    setTocado({});

    if (categoriaEditar) {
      setValores({
        nombre: categoriaEditar.nombre || '',
        modalidad: categoriaEditar.modalidad || 'futbol_campo',
        anioBase:
          categoriaEditar.anio_base !== null && categoriaEditar.anio_base !== undefined
            ? String(categoriaEditar.anio_base)
            : '',
      });
    } else {
      setValores(ESTADO_INICIAL);
    }
  }, [visible, categoriaEditar]);

  const cambioNombreOAnio = useMemo(() => {
    if (!categoriaEditar) {
      return true;
    }
    const anioOriginal =
      categoriaEditar.anio_base !== null && categoriaEditar.anio_base !== undefined
        ? String(categoriaEditar.anio_base)
        : '';
    return (
      valores.nombre.trim().toLowerCase() !== String(categoriaEditar.nombre || '').trim().toLowerCase() ||
      valores.anioBase.trim() !== anioOriginal
    );
  }, [categoriaEditar, valores.nombre, valores.anioBase]);

  const validacion = useMemo(
    () => validarFormularioCategoria(valores, { validarCoherencia: cambioNombreOAnio }),
    [valores, cambioNombreOAnio]
  );
  const anioActual = useMemo(() => obtenerAnioActual(), []);
  const opcionesAnioBase = useMemo(
    () => construirOpcionesAnioBase(categoriaEditar?.anio_base),
    [categoriaEditar?.anio_base]
  );

  const resumenAnioBase = useMemo(() => {
    const anioNum = Number(valores.anioBase);
    if (!valores.anioBase || !Number.isFinite(anioNum)) {
      return null;
    }
    const edad = calcularEdadEnAnioActual(anioNum, anioActual);
    const sub = calcularSubPorAnioBase(anioNum, anioActual);
    return { anio: anioNum, edad, sub };
  }, [valores.anioBase, anioActual]);

  const actualizarCampo = (campo, valor) => {
    setValores((prev) => ({ ...prev, [campo]: valor }));
    setTocado((prev) => ({ ...prev, [campo]: true }));
    if (errorGeneral) {
      setErrorGeneral('');
    }
  };

  const seleccionarAnioBase = (nuevoAnio) => {
    setValores((prev) => {
      const siguiente = { ...prev, anioBase: nuevoAnio };
      if (!modoEdicion && nuevoAnio) {
        const nombreActual = prev.nombre.trim();
        if (!nombreActual || esNombreSubPuro(nombreActual)) {
          siguiente.nombre = construirNombreSub(nuevoAnio, anioActual);
        }
      }
      return siguiente;
    });
    setTocado((prev) => ({ ...prev, anioBase: true }));
    if (errorGeneral) {
      setErrorGeneral('');
    }
  };

  const puedeGuardar = validacion.esValido && !guardando;

  const manejarGuardar = async () => {
    setTocado({
      nombre: true,
      modalidad: true,
      anioBase: true,
    });

    if (!puedeGuardar) {
      return;
    }

    const anioBaseFinal = valores.anioBase.trim() ? Number(valores.anioBase.trim()) : null;

    const basePayload = {
      nombre: valores.nombre.trim(),
      modalidad: valores.modalidad,
      anio_base: anioBaseFinal,
    };

    const payload = modoEdicion ? basePayload : { ...basePayload, estado: 'activo' };

    try {
      setErrorGeneral('');
      await onGuardar(payload);
    } catch (error) {
      setErrorGeneral(
        error?.mensaje || error?.message || 'No se pudo guardar la categoría. Intenta de nuevo.'
      );
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo={modoEdicion ? 'Editar categoría' : 'Nueva categoría'}
      subtitulo={
        modoEdicion
          ? 'Modifica el nombre, modalidad o año base de esta división formativa.'
          : 'Crea una división de fútbol campo o fútbol sala para agrupar equipos.'
      }
      errorGeneral={errorGeneral}
      textoGuardar={modoEdicion ? 'Guardar cambios' : 'Crear categoría'}
      guardando={guardando}
      puedeGuardar={puedeGuardar}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Select
        etiqueta="Año base de nacimiento (opcional)"
        valor={valores.anioBase}
        opciones={opcionesAnioBase}
        onSeleccionar={seleccionarAnioBase}
        placeholder="Selecciona año base (ej. 2015 · Sub-12)"
        regla={`Referencia ${anioActual}: el año base define automáticamente la categoría Sub.`}
        error={tocado.anioBase ? validacion.errores.anioBase : ''}
        tituloModal="Seleccionar año base"
        buscable
        placeholderBusqueda="Buscar año o categoría (ej. 2015, Sub-12)..."
        deshabilitado={guardando}
      />

      {resumenAnioBase && resumenAnioBase.sub > 0 ? (
        <View
          style={[
            styles.cajaEquivalencia,
            {
              backgroundColor: colors.brandPrimarySoft,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          <Info size={16} strokeWidth={1.75} color={colors.brandInteractive} />
          <Text
            style={[
              TYPOGRAPHY.caption,
              TABULAR_NUMS,
              styles.textoEquivalencia,
              { color: colors.textPrimary },
            ]}
          >
            Año base {resumenAnioBase.anio}: atletas que cumplen {resumenAnioBase.edad} años en{' '}
            {anioActual} → categoría base Sub-{resumenAnioBase.sub}.
          </Text>
        </View>
      ) : null}

      <Input
        etiqueta="Nombre de la categoría"
        valor={valores.nombre}
        onChangeText={(texto) => actualizarCampo('nombre', sanitizarNombreEntidad(texto))}
        placeholder={
          resumenAnioBase && resumenAnioBase.sub > 0
            ? `Ej. Sub-${resumenAnioBase.sub}`
            : 'Ej. Sub-12 o Libre'
        }
        regla="Se autocompleta al elegir el año base. Puedes añadir sufijo (ej. Sub-12 A)."
        error={
          tocado.nombre || validacion.errores.nombre.startsWith('Incoherencia:')
            ? validacion.errores.nombre
            : ''
        }
        maxLength={MAX_NOMBRE_ESTRUCTURA}
        mostrarContador
        autoCapitalize="words"
        deshabilitado={guardando}
        iconoIzquierdo={<Layers size={18} strokeWidth={1.75} color={colors.textMuted} />}
      />

      <Select
        etiqueta="Modalidad deportiva"
        valor={valores.modalidad}
        opciones={OPCIONES_MODALIDAD}
        onSeleccionar={(modalidad) => actualizarCampo('modalidad', modalidad)}
        error={tocado.modalidad ? validacion.errores.modalidad : ''}
        tituloModal="Seleccionar modalidad"
        deshabilitado={guardando}
      />
    </FormModal>
  );
}

const styles = StyleSheet.create({
  cajaEquivalencia: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  textoEquivalencia: {
    flex: 1,
  },
});

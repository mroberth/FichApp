import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Layers } from 'lucide-react-native';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { useTheme } from '../../../shared/theme/ThemeContext';
import {
  MAX_ANIO,
  MAX_NOMBRE_ESTRUCTURA,
  OPCIONES_MODALIDAD,
  sanitizarAnio,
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

  const validacion = useMemo(() => validarFormularioCategoria(valores), [valores]);

  const actualizarCampo = (campo, valor) => {
    setValores((prev) => ({ ...prev, [campo]: valor }));
    setTocado((prev) => ({ ...prev, [campo]: true }));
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
      <Input
        etiqueta="Nombre de la categoría"
        valor={valores.nombre}
        onChangeText={(texto) => actualizarCampo('nombre', sanitizarNombreEntidad(texto))}
        placeholder="Ej. Sub-11"
        regla="Letras, números, espacios o guiones (al menos una letra). Máximo 50."
        error={tocado.nombre ? validacion.errores.nombre : ''}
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

      <Input
        etiqueta="Año base de nacimiento (opcional)"
        valor={valores.anioBase}
        onChangeText={(texto) => actualizarCampo('anioBase', sanitizarAnio(texto))}
        placeholder="Ej. 2015"
        regla="Opcional. Año de referencia entre 1990 y 2050 para elegibilidad."
        error={tocado.anioBase ? validacion.errores.anioBase : ''}
        maxLength={MAX_ANIO}
        mostrarContador
        keyboardType="numeric"
        deshabilitado={guardando}
        iconoIzquierdo={<Calendar size={18} strokeWidth={1.75} color={colors.textMuted} />}
      />
    </FormModal>
  );
}

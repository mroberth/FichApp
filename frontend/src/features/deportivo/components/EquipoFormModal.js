import React, { useEffect, useMemo, useState } from 'react';
import { Shield } from 'lucide-react-native';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { useTheme } from '../../../shared/theme/ThemeContext';
import {
  ETIQUETA_MODALIDAD,
  MAX_NOMBRE_ESTRUCTURA,
  OPCIONES_GENERO_EQUIPO,
  sanitizarNombreEntidad,
  validarFormularioEquipo,
} from '../validators/estructuraValidator';

const ESTADO_INICIAL = {
  idCategoria: '',
  nombre: '',
  genero: 'masculino',
};

export function EquipoFormModal({
  visible,
  equipoEditar = null,
  categorias = [],
  guardando = false,
  onGuardar,
  onCerrar,
}) {
  const { colors } = useTheme();
  const modoEdicion = Boolean(equipoEditar);

  const [valores, setValores] = useState(ESTADO_INICIAL);
  const [tocado, setTocado] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');

  const opcionesCategoria = useMemo(() => {
    return categorias
      .filter((cat) => {
        if (cat.estado === 'activo') {
          return true;
        }
        return modoEdicion && equipoEditar?.id_categoria === cat.id;
      })
      .map((cat) => {
        const detalles = [
          ETIQUETA_MODALIDAD[cat.modalidad] || cat.modalidad,
          cat.anio_base ? `Año base ${cat.anio_base}` : 'Año base libre',
          cat.estado !== 'activo' ? 'Inactiva' : '',
        ].filter(Boolean);

        return {
          valor: cat.id,
          etiqueta: cat.nombre,
          descripcion: detalles.join(', '),
        };
      });
  }, [categorias, modoEdicion, equipoEditar?.id_categoria]);

  useEffect(() => {
    if (!visible) {
      return;
    }

    setErrorGeneral('');
    setTocado({});

    if (equipoEditar) {
      setValores({
        idCategoria: equipoEditar.id_categoria || '',
        nombre: equipoEditar.nombre || '',
        genero: equipoEditar.genero || 'masculino',
      });
    } else {
      const primeraActiva = categorias.find((c) => c.estado === 'activo');
      setValores({
        idCategoria: primeraActiva ? primeraActiva.id : '',
        nombre: '',
        genero: 'masculino',
      });
    }
  }, [visible, equipoEditar, categorias]);

  const validacion = useMemo(() => validarFormularioEquipo(valores), [valores]);

  const actualizarCampo = (campo, valor) => {
    setValores((prev) => ({ ...prev, [campo]: valor }));
    setTocado((prev) => ({ ...prev, [campo]: true }));
    if (errorGeneral) {
      setErrorGeneral('');
    }
  };

  const sinCategoriasDisponibles = opcionesCategoria.length === 0;
  const puedeGuardar = validacion.esValido && !sinCategoriasDisponibles && !guardando;

  const manejarGuardar = async () => {
    setTocado({
      idCategoria: true,
      nombre: true,
      genero: true,
    });

    if (!puedeGuardar) {
      return;
    }

    const basePayload = {
      id_categoria: valores.idCategoria,
      nombre: valores.nombre.trim(),
      genero: valores.genero,
    };

    const payload = modoEdicion ? basePayload : { ...basePayload, estado: 'activo' };

    try {
      setErrorGeneral('');
      await onGuardar(payload);
    } catch (error) {
      setErrorGeneral(
        error?.mensaje || error?.message || 'No se pudo guardar el equipo. Intenta de nuevo.'
      );
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo={modoEdicion ? 'Editar equipo' : 'Nuevo equipo'}
      subtitulo={
        modoEdicion
          ? 'Actualiza el nombre, categoría o género del plantel.'
          : 'Crea un plantel dentro de una categoría activa de la academia.'
      }
      errorGeneral={
        errorGeneral ||
        (sinCategoriasDisponibles
          ? 'Debes tener al menos una categoría activa antes de crear un equipo.'
          : '')
      }
      textoGuardar={modoEdicion ? 'Guardar cambios' : 'Crear equipo'}
      guardando={guardando}
      puedeGuardar={puedeGuardar}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Select
        etiqueta="Categoría"
        valor={valores.idCategoria}
        opciones={opcionesCategoria}
        placeholder="Seleccionar categoría"
        onSeleccionar={(idCat) => actualizarCampo('idCategoria', idCat)}
        error={tocado.idCategoria ? validacion.errores.idCategoria : ''}
        regla="Define la división y modalidad del plantel."
        tituloModal="Seleccionar categoría"
        deshabilitado={guardando || sinCategoriasDisponibles}
      />

      <Input
        etiqueta="Nombre del equipo"
        valor={valores.nombre}
        onChangeText={(texto) => actualizarCampo('nombre', sanitizarNombreEntidad(texto))}
        placeholder="Ej. Obelisco Sub-11 A"
        regla="Letras, números, espacios o guiones (al menos una letra). Máximo 50."
        error={tocado.nombre ? validacion.errores.nombre : ''}
        maxLength={MAX_NOMBRE_ESTRUCTURA}
        mostrarContador
        autoCapitalize="words"
        deshabilitado={guardando}
        iconoIzquierdo={<Shield size={18} strokeWidth={1.75} color={colors.textMuted} />}
      />

      <Select
        etiqueta="Género del plantel"
        valor={valores.genero}
        opciones={OPCIONES_GENERO_EQUIPO}
        onSeleccionar={(genero) => actualizarCampo('genero', genero)}
        error={tocado.genero ? validacion.errores.genero : ''}
        tituloModal="Género del equipo"
        deshabilitado={guardando}
      />
    </FormModal>
  );
}

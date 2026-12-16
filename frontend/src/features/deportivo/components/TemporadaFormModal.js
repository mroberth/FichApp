import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CalendarCheck, Hash, Tag } from 'lucide-react-native';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { ToggleCheck } from '../../../shared/components/ToggleCheck';
import { useTheme } from '../../../shared/theme/ThemeContext';
import {
  MAX_ANIO,
  MAX_FECHA_ISO,
  MAX_NOMBRE_ESTRUCTURA,
  OPCIONES_PERIODO,
  sanitizarAnio,
  sanitizarFechaIso,
  sanitizarNombreTemporada,
  validarFormularioTemporada,
} from '../validators/estructuraValidator';

function crearEstadoInicial() {
  return {
    nombre: '',
    anio: String(new Date().getFullYear()),
    periodo: 'apertura',
    fechaInicio: '',
    fechaFin: '',
    esActiva: false,
  };
}

export function TemporadaFormModal({
  visible,
  temporadaEditar = null,
  guardando = false,
  onGuardar,
  onCerrar,
}) {
  const { colors } = useTheme();
  const modoEdicion = Boolean(temporadaEditar);

  const [valores, setValores] = useState(crearEstadoInicial);
  const [tocado, setTocado] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');

  useEffect(() => {
    if (!visible) {
      return;
    }

    setErrorGeneral('');
    setTocado({});

    if (temporadaEditar) {
      setValores({
        nombre: temporadaEditar.nombre || '',
        anio: temporadaEditar.anio ? String(temporadaEditar.anio) : '',
        periodo: temporadaEditar.periodo || 'apertura',
        fechaInicio: temporadaEditar.fecha_inicio
          ? String(temporadaEditar.fecha_inicio).slice(0, 10)
          : '',
        fechaFin: temporadaEditar.fecha_fin
          ? String(temporadaEditar.fecha_fin).slice(0, 10)
          : '',
        esActiva: Boolean(temporadaEditar.es_activa),
      });
    } else {
      setValores(crearEstadoInicial());
    }
  }, [visible, temporadaEditar]);

  const validacion = useMemo(() => validarFormularioTemporada(valores), [valores]);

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
      anio: true,
      periodo: true,
      fechaInicio: true,
      fechaFin: true,
    });

    if (!puedeGuardar) {
      return;
    }

    const basePayload = {
      nombre: valores.nombre.trim(),
      anio: Number(valores.anio),
      periodo: valores.periodo,
      fecha_inicio: valores.fechaInicio.trim(),
      fecha_fin: valores.fechaFin.trim() ? valores.fechaFin.trim() : null,
    };

    const payload = modoEdicion
      ? basePayload
      : { ...basePayload, es_activa: Boolean(valores.esActiva) };

    try {
      setErrorGeneral('');
      await onGuardar(payload);
    } catch (error) {
      setErrorGeneral(
        error?.mensaje || error?.message || 'No se pudo guardar la temporada. Intenta de nuevo.'
      );
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo={modoEdicion ? 'Editar temporada' : 'Nueva temporada'}
      subtitulo={
        modoEdicion
          ? 'Actualiza el nombre, período o vigencia del ciclo deportivo.'
          : 'Define un ciclo deportivo para organizar planteles y asistencia.'
      }
      errorGeneral={errorGeneral}
      textoGuardar={modoEdicion ? 'Guardar cambios' : 'Crear temporada'}
      guardando={guardando}
      puedeGuardar={puedeGuardar}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Input
        etiqueta="Nombre de la temporada"
        valor={valores.nombre}
        onChangeText={(texto) => actualizarCampo('nombre', sanitizarNombreTemporada(texto))}
        placeholder="Ej. Torneo Apertura 2026"
        regla="Nombre identificador único en la academia. Máximo 50 caracteres."
        error={tocado.nombre ? validacion.errores.nombre : ''}
        maxLength={MAX_NOMBRE_ESTRUCTURA}
        mostrarContador
        autoCapitalize="words"
        deshabilitado={guardando}
        iconoIzquierdo={<Tag size={18} strokeWidth={1.75} color={colors.textMuted} />}
      />

      <Input
        etiqueta="Año"
        valor={valores.anio}
        onChangeText={(texto) => actualizarCampo('anio', sanitizarAnio(texto))}
        placeholder="Ej. 2026"
        regla="Año calendario de 4 dígitos desde 2020 en adelante."
        error={tocado.anio ? validacion.errores.anio : ''}
        maxLength={MAX_ANIO}
        mostrarContador
        keyboardType="numeric"
        deshabilitado={guardando}
        iconoIzquierdo={<Hash size={18} strokeWidth={1.75} color={colors.textMuted} />}
      />

      <Select
        etiqueta="Período"
        valor={valores.periodo}
        opciones={OPCIONES_PERIODO}
        onSeleccionar={(periodo) => actualizarCampo('periodo', periodo)}
        error={tocado.periodo ? validacion.errores.periodo : ''}
        tituloModal="Período de la temporada"
        deshabilitado={guardando}
      />

      <Input
        etiqueta="Fecha de inicio"
        valor={valores.fechaInicio}
        onChangeText={(texto) => actualizarCampo('fechaInicio', sanitizarFechaIso(texto))}
        placeholder="2026-01-15"
        regla="Formato AAAA-MM-DD. Los guiones se completan al escribir."
        error={tocado.fechaInicio ? validacion.errores.fechaInicio : ''}
        maxLength={MAX_FECHA_ISO}
        mostrarContador
        keyboardType="numeric"
        deshabilitado={guardando}
        iconoIzquierdo={<Calendar size={18} strokeWidth={1.75} color={colors.textMuted} />}
      />

      <Input
        etiqueta="Fecha de cierre (opcional)"
        valor={valores.fechaFin}
        onChangeText={(texto) => actualizarCampo('fechaFin', sanitizarFechaIso(texto))}
        placeholder="2026-06-30"
        regla="Opcional. Formato AAAA-MM-DD, igual o posterior al inicio."
        error={tocado.fechaFin ? validacion.errores.fechaFin : ''}
        maxLength={MAX_FECHA_ISO}
        mostrarContador
        keyboardType="numeric"
        deshabilitado={guardando}
        iconoIzquierdo={<CalendarCheck size={18} strokeWidth={1.75} color={colors.textMuted} />}
      />

      {!modoEdicion ? (
        <ToggleCheck
          etiqueta="Establecer como temporada activa"
          descripcion="Si la activas ahora, cualquier otra temporada vigente pasará a inactiva."
          valor={valores.esActiva}
          onCambiar={(activo) => actualizarCampo('esActiva', activo)}
          deshabilitado={guardando}
        />
      ) : null}
    </FormModal>
  );
}

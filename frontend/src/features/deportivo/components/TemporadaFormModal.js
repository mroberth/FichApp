import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Trophy } from 'lucide-react-native';
import { DatePicker } from '../../../shared/components/DatePicker';
import { FormModal } from '../../../shared/components/FormModal';
import { Select } from '../../../shared/components/Select';
import { ToggleCheck } from '../../../shared/components/ToggleCheck';
import { RADIUS, SPACING, TABULAR_NUMS, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import {
  construirNombreTemporada,
  construirOpcionesAnioTemporada,
  obtenerAnioActual,
  obtenerFechaMinimaTemporada,
  OPCIONES_PERIODO,
  validarFormularioTemporada,
} from '../validators/estructuraValidator';

function crearEstadoInicial() {
  const mesActual = new Date().getMonth();
  return {
    anio: String(obtenerAnioActual()),
    periodo: mesActual >= 6 ? 'clausura' : 'apertura',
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
  const anioActual = obtenerAnioActual();
  const fechaMinimaTemporada = obtenerFechaMinimaTemporada();

  const [valores, setValores] = useState(crearEstadoInicial);
  const [tocado, setTocado] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');

  const opcionesAnio = useMemo(() => construirOpcionesAnioTemporada(6), []);

  useEffect(() => {
    if (!visible) {
      return;
    }

    setErrorGeneral('');
    setTocado({});

    if (temporadaEditar) {
      const periodoNormalizado =
        temporadaEditar.periodo === 'clausura' ? 'clausura' : 'apertura';
      const anioEditado = Number(temporadaEditar.anio || anioActual);
      const anioSeguro = anioEditado >= anioActual ? String(anioEditado) : String(anioActual);

      setValores({
        anio: anioSeguro,
        periodo: periodoNormalizado,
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
  }, [visible, temporadaEditar, anioActual]);

  const nombreGenerado = useMemo(
    () => construirNombreTemporada(valores.periodo, valores.anio),
    [valores.periodo, valores.anio]
  );

  const validacion = useMemo(() => validarFormularioTemporada(valores), [valores]);

  const fechaSugeridaInicio = useMemo(() => {
    const mes = valores.periodo === 'clausura' ? '07' : '01';
    return `${valores.anio || anioActual}-${mes}-01`;
  }, [valores.anio, valores.periodo, anioActual]);

  const fechaSugeridaFin = useMemo(() => {
    if (valores.fechaInicio) {
      return valores.fechaInicio;
    }
    const mes = valores.periodo === 'clausura' ? '12' : '06';
    return `${valores.anio || anioActual}-${mes}-01`;
  }, [valores.fechaInicio, valores.anio, valores.periodo, anioActual]);

  const actualizarCampo = (campo, valor) => {
    setValores((prev) => ({ ...prev, [campo]: valor }));
    setTocado((prev) => ({
      ...prev,
      [campo]: true,
      ...(campo === 'fechaInicio' && prev.fechaFin ? { fechaFin: true } : {}),
    }));
    if (errorGeneral) {
      setErrorGeneral('');
    }
  };

  const puedeGuardar = validacion.esValido && !guardando;

  const manejarGuardar = async () => {
    setTocado({
      anio: true,
      periodo: true,
      fechaInicio: true,
      fechaFin: true,
    });

    if (!puedeGuardar) {
      return;
    }

    const basePayload = {
      nombre: nombreGenerado,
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
          ? 'Actualiza el torneo, año o fechas de este ciclo deportivo.'
          : 'El nombre se genera automáticamente según el torneo y el año.'
      }
      errorGeneral={errorGeneral}
      textoGuardar={modoEdicion ? 'Guardar cambios' : 'Crear temporada'}
      guardando={guardando}
      puedeGuardar={puedeGuardar}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <View
        style={[
          styles.vistaPrevia,
          {
            backgroundColor: colors.bgSubtle,
            borderColor: colors.borderSubtle,
          },
        ]}
      >
        <View style={[styles.iconoPrevia, { backgroundColor: colors.brandPrimarySoft }]}>
          <Trophy size={18} strokeWidth={1.75} color={colors.brandInteractive} />
        </View>
        <View style={styles.textosPrevia}>
          <Text style={[TYPOGRAPHY.caption, { color: colors.textSecondary }]}>
            Temporada a registrar
          </Text>
          <Text style={[TYPOGRAPHY.cardTitle, TABULAR_NUMS, { color: colors.textPrimary }]}>
            {nombreGenerado}
          </Text>
        </View>
      </View>

      <Select
        etiqueta="Torneo"
        valor={valores.periodo}
        opciones={OPCIONES_PERIODO}
        onSeleccionar={(periodo) => actualizarCampo('periodo', periodo)}
        error={tocado.periodo ? validacion.errores.periodo : ''}
        regla="Apertura (ene a jun) o Clausura (jul a dic), estándar FVF."
        tituloModal="Seleccionar torneo"
        deshabilitado={guardando}
      />

      <Select
        etiqueta="Año del torneo"
        valor={valores.anio}
        opciones={opcionesAnio}
        onSeleccionar={(anio) => actualizarCampo('anio', anio)}
        error={tocado.anio ? validacion.errores.anio : ''}
        regla={`Disponible desde ${anioActual} en adelante.`}
        tituloModal="Año de la temporada"
        deshabilitado={guardando}
      />

      <DatePicker
        etiqueta="Fecha de inicio"
        valor={valores.fechaInicio}
        onSeleccionar={(fecha) => actualizarCampo('fechaInicio', fecha)}
        placeholder="Seleccionar fecha de inicio"
        fechaMinima={fechaMinimaTemporada}
        fechaSugerida={fechaSugeridaInicio}
        regla={`Desde el 1 de enero de ${anioActual} en adelante.`}
        error={tocado.fechaInicio ? validacion.errores.fechaInicio : ''}
        tituloModal="Fecha de inicio"
        deshabilitado={guardando}
      />

      <DatePicker
        etiqueta="Fecha de cierre (opcional)"
        valor={valores.fechaFin}
        onSeleccionar={(fecha) => actualizarCampo('fechaFin', fecha)}
        placeholder="Sin fecha de cierre definida"
        opcional
        fechaMinima={valores.fechaInicio || fechaMinimaTemporada}
        fechaSugerida={fechaSugeridaFin}
        regla="Opcional. Déjala vacía si la liga aún no confirma el cierre."
        error={tocado.fechaFin ? validacion.errores.fechaFin : ''}
        tituloModal="Fecha de cierre"
        deshabilitado={guardando}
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

const styles = StyleSheet.create({
  vistaPrevia: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  iconoPrevia: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textosPrevia: {
    flex: 1,
    gap: 2,
  },
});

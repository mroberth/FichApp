import React, { useEffect, useMemo, useState } from 'react';
import { FormModal } from '../../../shared/components/FormModal';
import { Select } from '../../../shared/components/Select';
import {
  OPCIONES_ROL_CUERPO_TECNICO,
  validarFormularioAsignarEntrenador,
} from '../validators/plantelValidator';

const ESTADO_INICIAL = {
  idUsuario: '',
  rolCuerpoTecnico: 'principal',
};

export function AsignarEntrenadorModal({
  visible,
  asignacionEditar = null,
  equipo = null,
  temporada = null,
  entrenadoresCatalogo = [],
  cuerpoTecnicoActual = [],
  guardando = false,
  onGuardar,
  onCerrar,
}) {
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
        idUsuario: asignacionEditar.id_usuario || '',
        rolCuerpoTecnico: asignacionEditar.rol_cuerpo_tecnico || 'principal',
      });
    } else {
      setValores(ESTADO_INICIAL);
    }
  }, [visible, asignacionEditar]);

  const idsYaAsignados = useMemo(
    () => new Set(cuerpoTecnicoActual.map((item) => item.id_usuario)),
    [cuerpoTecnicoActual]
  );

  const opcionesEntrenadores = useMemo(() => {
    return entrenadoresCatalogo
      .filter((ent) => !idsYaAsignados.has(ent.id))
      .map((ent) => ({
        valor: ent.id,
        etiqueta: `${ent.nombre} ${ent.apellido}`,
        descripcion: `@${ent.nombre_usuario}, ${ent.tipo_cedula}-${ent.cedula}`,
        textoBusqueda: [ent.nombre, ent.apellido, ent.nombre_usuario, ent.cedula || ''].join(' '),
      }));
  }, [entrenadoresCatalogo, idsYaAsignados]);

  const validacion = useMemo(
    () => validarFormularioAsignarEntrenador(valores, { modoEdicion }),
    [valores, modoEdicion]
  );

  const sinEntrenadoresDisponibles = !modoEdicion && opcionesEntrenadores.length === 0;
  const puedeGuardar = validacion.esValido && !sinEntrenadoresDisponibles && !guardando;

  const actualizarCampo = (campo, valor) => {
    setValores((prev) => ({ ...prev, [campo]: valor }));
    setTocado((prev) => ({ ...prev, [campo]: true }));
    if (errorGeneral) {
      setErrorGeneral('');
    }
  };

  const manejarGuardar = async () => {
    setTocado({ idUsuario: true, rolCuerpoTecnico: true });
    if (!puedeGuardar) {
      return;
    }

    const payload = modoEdicion
      ? {
          rol_cuerpo_tecnico: valores.rolCuerpoTecnico,
        }
      : {
          id_usuario: valores.idUsuario,
          id_temporada: temporada?.id || null,
          rol_cuerpo_tecnico: valores.rolCuerpoTecnico,
        };

    try {
      setErrorGeneral('');
      await onGuardar(payload);
    } catch (error) {
      setErrorGeneral(
        error?.mensaje || error?.message || 'No se pudo guardar la asignación del cuerpo técnico.'
      );
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo={modoEdicion ? 'Cambiar rol técnico' : 'Asignar entrenador'}
      subtitulo={
        modoEdicion
          ? `${asignacionEditar.nombre} ${asignacionEditar.apellido} (${equipo?.nombre || 'Equipo'})`
          : `${equipo?.nombre || 'Equipo'}${temporada?.nombre ? ` (${temporada.nombre})` : ''}`
      }
      errorGeneral={errorGeneral}
      textoGuardar={modoEdicion ? 'Actualizar rol' : 'Asignar entrenador'}
      guardando={guardando}
      puedeGuardar={puedeGuardar}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      {!modoEdicion ? (
        <Select
          etiqueta="Entrenador activo"
          valor={valores.idUsuario}
          opciones={opcionesEntrenadores}
          buscable
          placeholderBusqueda="Buscar por nombre, usuario o cédula"
          textoSinResultados="No se encontraron entrenadores activos disponibles."
          placeholder={
            entrenadoresCatalogo.length === 0
              ? 'No hay entrenadores activos en Personal'
              : opcionesEntrenadores.length === 0
                ? 'Todos los entrenadores ya están asignados'
                : 'Seleccionar entrenador'
          }
          onSeleccionar={(idUsuario) => actualizarCampo('idUsuario', idUsuario)}
          error={tocado.idUsuario ? validacion.errores.idUsuario : ''}
          regla="Solo usuarios con rol Entrenador y estado activo."
          tituloModal="Seleccionar entrenador"
          deshabilitado={guardando || sinEntrenadoresDisponibles}
        />
      ) : null}

      <Select
        etiqueta="Rol en el cuerpo técnico"
        valor={valores.rolCuerpoTecnico}
        opciones={OPCIONES_ROL_CUERPO_TECNICO}
        onSeleccionar={(rol) => actualizarCampo('rolCuerpoTecnico', rol)}
        error={tocado.rolCuerpoTecnico ? validacion.errores.rolCuerpoTecnico : ''}
        tituloModal="Rol del cuerpo técnico"
        deshabilitado={guardando}
      />
    </FormModal>
  );
}

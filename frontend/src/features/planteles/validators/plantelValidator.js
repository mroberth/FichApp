export const MAX_DORSAL = 5;

export const OPCIONES_POSICION = [
  { valor: '', etiqueta: 'Sin definir', descripcion: 'Se puede asignar después' },
  { valor: 'Portero', etiqueta: 'Portero', descripcion: 'Arquero / guardameta' },
  { valor: 'Defensa', etiqueta: 'Defensa', descripcion: 'Línea defensiva' },
  { valor: 'Mediocampista', etiqueta: 'Mediocampista', descripcion: 'Zona de mediocampo' },
  { valor: 'Delantero', etiqueta: 'Delantero', descripcion: 'Frente de ataque' },
];

export const OPCIONES_TIPO_ASIGNACION = [
  {
    valor: 'base',
    etiqueta: 'Equipo base',
    descripcion: 'Equipo titular principal del atleta en esta temporada (único)',
  },
  {
    valor: 'refuerzo',
    etiqueta: 'Refuerzo',
    descripcion: 'Participación adicional en una categoría superior o equivalente',
  },
];

export const OPCIONES_ROL_CUERPO_TECNICO = [
  {
    valor: 'principal',
    etiqueta: 'Director técnico principal',
    descripcion: 'Responsable principal del equipo y convocatorias',
  },
  {
    valor: 'asistente',
    etiqueta: 'Asistente técnico',
    descripcion: 'Apoyo táctico y operativo en cancha',
  },
  {
    valor: 'preparador_fisico',
    etiqueta: 'Preparador físico',
    descripcion: 'Acondicionamiento y carga física del plantel',
  },
  {
    valor: 'entrenador_porteros',
    etiqueta: 'Entrenador de porteros',
    descripcion: 'Trabajo técnico específico de arqueros',
  },
];

export const ETIQUETA_TIPO_ASIGNACION = {
  base: 'Base',
  refuerzo: 'Refuerzo',
};

export const ETIQUETA_ROL_TECNICO_CORTA = {
  principal: 'Principal',
  asistente: 'Asistente',
  preparador_fisico: 'Prep. físico',
  entrenador_porteros: 'Porteros',
};

const PATRON_DORSAL = /^[A-Z0-9]{1,5}$/;
const POSICIONES_VALIDAS = ['Portero', 'Defensa', 'Mediocampista', 'Delantero'];

export function sanitizarDorsal(valor) {
  return String(valor || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, MAX_DORSAL);
}

export function validarDorsalOpcional(valor) {
  const limpio = String(valor || '').trim().toUpperCase();
  if (!limpio) {
    return '';
  }
  if (!PATRON_DORSAL.test(limpio)) {
    return 'Solo letras mayúsculas y números, máximo 5 caracteres (ej. 10 o 10B).';
  }
  return '';
}

export function validarPosicionOpcional(valor) {
  const limpio = String(valor || '').trim();
  if (!limpio) {
    return '';
  }
  if (!POSICIONES_VALIDAS.includes(limpio)) {
    return 'Selecciona Portero, Defensa, Mediocampista o Delantero.';
  }
  return '';
}

export function validarFormularioAsignarJugador(valores, { modoEdicion = false } = {}) {
  const errores = {
    idJugador: modoEdicion || valores.idJugador ? '' : 'Selecciona el atleta a asignar.',
    tipoAsignacion:
      valores.tipoAsignacion === 'base' || valores.tipoAsignacion === 'refuerzo'
        ? ''
        : 'Selecciona Base o Refuerzo.',
    dorsal: validarDorsalOpcional(valores.dorsal),
    posicion: validarPosicionOpcional(valores.posicion),
  };

  const esValido = Object.values(errores).every((msg) => !msg);
  return { esValido, errores };
}

export function validarFormularioAsignarEntrenador(valores, { modoEdicion = false } = {}) {
  const rolesValidos = OPCIONES_ROL_CUERPO_TECNICO.map((r) => r.valor);
  const errores = {
    idUsuario: modoEdicion || valores.idUsuario ? '' : 'Selecciona el entrenador a asignar.',
    rolCuerpoTecnico: rolesValidos.includes(valores.rolCuerpoTecnico)
      ? ''
      : 'Selecciona un rol técnico válido.',
  };

  const esValido = Object.values(errores).every((msg) => !msg);
  return { esValido, errores };
}

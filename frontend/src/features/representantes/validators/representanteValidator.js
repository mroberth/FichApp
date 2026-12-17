import {
  componerTelefonoVe,
  descomponerTelefonoVe,
  DIGITOS_ABONADO_VE,
  MAX_CEDULA,
  MAX_CORREO,
  MAX_NOMBRE,
  obtenerMaxCedula,
  obtenerReglaCedula,
  OPCIONES_PREFIJO_VE,
  OPCIONES_TIPO_CEDULA,
  sanitizarAbonadoVe,
  sanitizarCedula,
  sanitizarSoloTexto,
  validarCedula,
  validarCorreoOpcional,
  validarNombrePersona,
} from '../../usuarios/validators/usuarioValidator';

export {
  componerTelefonoVe,
  descomponerTelefonoVe,
  DIGITOS_ABONADO_VE,
  MAX_CEDULA,
  MAX_CORREO,
  MAX_NOMBRE,
  obtenerMaxCedula,
  obtenerReglaCedula,
  OPCIONES_PREFIJO_VE,
  OPCIONES_TIPO_CEDULA,
  sanitizarAbonadoVe,
  sanitizarCedula,
  sanitizarSoloTexto,
};

export const MAX_DIRECCION = 200;

export const OPCIONES_PARENTESCO = [
  { valor: 'madre', etiqueta: 'Madre', descripcion: 'Mamá del atleta' },
  { valor: 'padre', etiqueta: 'Padre', descripcion: 'Papá del atleta' },
  { valor: 'tutor_legal', etiqueta: 'Tutor legal', descripcion: 'Responsable legal autorizado' },
  { valor: 'abuela', etiqueta: 'Abuela', descripcion: 'Familiar directo' },
  { valor: 'abuelo', etiqueta: 'Abuelo', descripcion: 'Familiar directo' },
  { valor: 'tia', etiqueta: 'Tía', descripcion: 'Familiar autorizado' },
  { valor: 'tio', etiqueta: 'Tío', descripcion: 'Familiar autorizado' },
  { valor: 'otro', etiqueta: 'Otro', descripcion: 'Otro vínculo autorizado' },
];

export const ETIQUETA_PARENTESCO = {
  padre: 'Padre',
  madre: 'Madre',
  tutor_legal: 'Tutor legal',
  abuelo: 'Abuelo',
  abuela: 'Abuela',
  tio: 'Tío',
  tia: 'Tía',
  otro: 'Otro',
};

export const BADGE_ESTADO_REPRESENTANTE = {
  activo: { etiqueta: 'Activo', variante: 'exito' },
  inactivo: { etiqueta: 'Inactivo', variante: 'neutro' },
};

export function sanitizarDireccion(valor) {
  return String(valor || '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^\s+/, '')
    .slice(0, MAX_DIRECCION);
}

export function validarAbonadoVeObligatorio(abonado) {
  const limpio = String(abonado || '').trim();
  if (!limpio) {
    return 'Ingresa los 7 dígitos del teléfono móvil.';
  }
  if (!/^[0-9]{7}$/.test(limpio)) {
    return 'Completa los 7 dígitos del número móvil.';
  }
  return '';
}

export function validarFormularioRepresentante(valores) {
  const direccionLimpia = String(valores.direccion || '').trim();

  const errores = {
    nombre: validarNombrePersona(valores.nombre, 'El nombre'),
    apellido: validarNombrePersona(valores.apellido, 'El apellido'),
    cedula: validarCedula(valores.cedula, valores.tipoCedula),
    telefonoAbonado: validarAbonadoVeObligatorio(valores.telefonoAbonado),
    correo: validarCorreoOpcional(valores.correo),
    direccion:
      direccionLimpia.length > MAX_DIRECCION
        ? `No puede superar los ${MAX_DIRECCION} caracteres.`
        : '',
  };

  const esValido = Object.values(errores).every((msg) => !msg);
  return { esValido, errores };
}

export function validarFormularioVinculo(valores, { modoEdicion = false } = {}) {
  const parentescosValidos = Object.keys(ETIQUETA_PARENTESCO);
  const errores = {
    idJugador: modoEdicion || valores.idJugador ? '' : 'Selecciona el atleta a vincular.',
    parentesco: parentescosValidos.includes(valores.parentesco)
      ? ''
      : 'Selecciona un parentesco válido.',
  };

  const esValido = Object.values(errores).every((msg) => !msg);
  return { esValido, errores };
}

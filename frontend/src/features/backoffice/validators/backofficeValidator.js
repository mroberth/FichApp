import {
  validarAbonadoVeOpcional,
  validarCedula,
  validarClave,
  validarCorreoOpcional,
  validarNombrePersona,
  validarNombreUsuario,
} from '../../usuarios/validators/usuarioValidator';

export const MAX_NOMBRE_ACADEMIA = 150;
export const MAX_DOC_FISCAL = 30;
export const MAX_MOTIVO = 250;

export const OPCIONES_ZONA_HORARIA = [
  { valor: 'America/Caracas', etiqueta: 'America/Caracas (VET)', descripcion: 'Venezuela (UTC-4)' },
  { valor: 'America/Bogota', etiqueta: 'America/Bogota (COT)', descripcion: 'Colombia (UTC-5)' },
  { valor: 'America/Lima', etiqueta: 'America/Lima (PET)', descripcion: 'Perú (UTC-5)' },
  { valor: 'America/Panama', etiqueta: 'America/Panama (EST)', descripcion: 'Panamá (UTC-5)' },
  { valor: 'America/Santiago', etiqueta: 'America/Santiago (CLT)', descripcion: 'Chile' },
  { valor: 'America/Argentina/Buenos_Aires', etiqueta: 'America/Buenos_Aires (ART)', descripcion: 'Argentina (UTC-3)' },
  { valor: 'America/Mexico_City', etiqueta: 'America/Mexico_City (CST)', descripcion: 'México' },
  { valor: 'America/Santo_Domingo', etiqueta: 'America/Santo_Domingo (AST)', descripcion: 'Rep. Dominicana (UTC-4)' },
];

export const OPCIONES_ESTADO_ACADEMIA = [
  {
    valor: 'activo',
    etiqueta: 'Activa',
    descripcion: 'Operación normal para todos los usuarios de la academia',
  },
  {
    valor: 'suspendido',
    etiqueta: 'Suspendida',
    descripcion: 'Bloquea el acceso de inmediato y revoca sesiones activas',
  },
  {
    valor: 'inactivo',
    etiqueta: 'Inactiva',
    descripcion: 'Academia dada de baja; revoca sesiones y deshabilita ingreso',
  },
];

export const BADGE_ESTADO_ACADEMIA = {
  activo: { etiqueta: 'Activa', variante: 'exito' },
  suspendido: { etiqueta: 'Suspendida', variante: 'advertencia' },
  inactivo: { etiqueta: 'Inactiva', variante: 'peligro' },
};

export const BADGE_ESTADO_USUARIO = {
  activo: { etiqueta: 'Activo', variante: 'exito' },
  inactivo: { etiqueta: 'Inactivo', variante: 'neutro' },
  bloqueado: { etiqueta: 'Bloqueado', variante: 'peligro' },
};

export function obtenerInicialesAcademia(nombre) {
  const palabras = String(nombre || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (palabras.length >= 2) {
    return `${palabras[0][0]}${palabras[1][0]}`.toUpperCase();
  }
  return (palabras[0] || 'AC').slice(0, 2).toUpperCase();
}

export function sanitizarNombreAcademia(valor) {
  return String(valor || '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^\s+/, '')
    .slice(0, MAX_NOMBRE_ACADEMIA);
}

export function sanitizarDocumentoFiscal(valor) {
  return String(valor || '')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, MAX_DOC_FISCAL);
}

export function validarNombreAcademia(valor) {
  const limpio = String(valor || '').trim();
  if (!limpio) {
    return 'Ingresa el nombre de la academia.';
  }
  if (limpio.length < 2) {
    return 'Debe tener al menos 2 caracteres.';
  }
  if (limpio.length > MAX_NOMBRE_ACADEMIA) {
    return `No puede superar los ${MAX_NOMBRE_ACADEMIA} caracteres.`;
  }
  return '';
}

export function validarDocumentoFiscalOpcional(valor) {
  const limpio = String(valor || '').trim().toUpperCase();
  if (!limpio) {
    return '';
  }
  if (!/^[A-Z0-9-]{4,30}$/.test(limpio)) {
    return 'Usa entre 4 y 30 caracteres (letras, números o guiones, ej. J-12345678-9).';
  }
  return '';
}

export function validarLogoUrlOpcional(valor) {
  const limpio = String(valor || '').trim();
  if (!limpio) {
    return '';
  }
  if (!/^https?:\/\/[^\s]+$/i.test(limpio)) {
    return 'Ingresa una URL válida que inicie con https:// o http://.';
  }
  return '';
}

export function validarFormularioAcademia(valores, { modoEdicion = false } = {}) {
  const errores = {
    nombre: validarNombreAcademia(valores.nombre),
    documentoFiscal: validarDocumentoFiscalOpcional(valores.documentoFiscal),
    correo: validarCorreoOpcional(valores.correo),
    telefonoAbonado: validarAbonadoVeOpcional(valores.telefonoAbonado),
    logoUrl: validarLogoUrlOpcional(valores.logoUrl),
    zonaHoraria: valores.zonaHoraria ? '' : 'Selecciona una zona horaria.',
  };

  if (!modoEdicion && valores.incluirAdminInicial) {
    errores.adminNombre = validarNombrePersona(valores.adminNombre, 'El nombre');
    errores.adminApellido = validarNombrePersona(valores.adminApellido, 'El apellido');
    errores.adminCedula = validarCedula(valores.adminCedula, valores.adminTipoCedula);
    errores.adminNombreUsuario = validarNombreUsuario(valores.adminNombreUsuario);
    errores.adminClave = validarClave(valores.adminClave);
    errores.adminCorreo = validarCorreoOpcional(valores.adminCorreo);
    errores.adminTelefonoAbonado = validarAbonadoVeOpcional(valores.adminTelefonoAbonado);
  }

  const esValido = Object.values(errores).every((msg) => !msg);
  return { esValido, errores };
}

export function validarFormularioAdminAcademia(valores, { modoEdicion = false } = {}) {
  const errores = {
    nombre: validarNombrePersona(valores.nombre, 'El nombre'),
    apellido: validarNombrePersona(valores.apellido, 'El apellido'),
    cedula: validarCedula(valores.cedula, valores.tipoCedula),
    nombreUsuario: validarNombreUsuario(valores.nombreUsuario),
    clave: modoEdicion ? '' : validarClave(valores.clave),
    correo: validarCorreoOpcional(valores.correo),
    telefonoAbonado: validarAbonadoVeOpcional(valores.telefonoAbonado),
  };

  const esValido = Object.values(errores).every((msg) => !msg);
  return { esValido, errores };
}

export function validarFormularioRestablecerClave(valores) {
  const errorNueva = validarClave(valores.claveNueva);
  let errorConfirmar = '';
  if (!String(valores.confirmarClave || '')) {
    errorConfirmar = 'Confirma la nueva contraseña.';
  } else if (valores.confirmarClave !== valores.claveNueva) {
    errorConfirmar = 'Las contraseñas no coinciden.';
  }

  const errorMotivo =
    String(valores.motivo || '').trim().length > MAX_MOTIVO
      ? `No puede superar los ${MAX_MOTIVO} caracteres.`
      : '';

  const errores = {
    claveNueva: errorNueva,
    confirmarClave: errorConfirmar,
    motivo: errorMotivo,
  };

  return {
    esValido: Object.values(errores).every((msg) => !msg),
    errores,
  };
}

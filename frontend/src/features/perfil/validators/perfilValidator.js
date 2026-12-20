export const PREFIJOS_TELEFONO_VE = [
  { valor: '0412', etiqueta: '0412', descripcion: 'Digitel' },
  { valor: '0422', etiqueta: '0422', descripcion: 'Digitel' },
  { valor: '0414', etiqueta: '0414', descripcion: 'Movistar' },
  { valor: '0424', etiqueta: '0424', descripcion: 'Movistar' },
  { valor: '0416', etiqueta: '0416', descripcion: 'Movilnet' },
  { valor: '0426', etiqueta: '0426', descripcion: 'Movilnet' },
];

const PATRON_NOMBRE = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s'-]+$/;
const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sanitizarSoloLetras(valor) {
  return String(valor || '')
    .replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñÜü\s'-]/g, '')
    .replace(/\s{2,}/g, ' ')
    .slice(0, 50);
}

export function sanitizarAbonadoTelefono(valor) {
  return String(valor || '')
    .replace(/\D/g, '')
    .slice(0, 7);
}

export function separarTelefonoVE(telefonoCompleto) {
  const digitos = String(telefonoCompleto || '').replace(/\D/g, '');
  if (digitos.length === 11) {
    const prefijo = digitos.slice(0, 4);
    const valido = PREFIJOS_TELEFONO_VE.some((p) => p.valor === prefijo);
    if (valido) {
      return { prefijo, abonado: digitos.slice(4) };
    }
  }
  return { prefijo: '0414', abonado: '' };
}

export function validarPerfil({ nombre, apellido, correo, abonado }) {
  const errores = {};
  const nombreLimpio = String(nombre || '').trim();
  const apellidoLimpio = String(apellido || '').trim();
  const correoLimpio = String(correo || '').trim();
  const abonadoLimpio = String(abonado || '').replace(/\D/g, '');

  if (!nombreLimpio) {
    errores.nombre = 'El nombre es obligatorio.';
  } else if (nombreLimpio.length > 50 || !PATRON_NOMBRE.test(nombreLimpio)) {
    errores.nombre = 'Solo letras y espacios (máx. 50 caracteres).';
  }

  if (!apellidoLimpio) {
    errores.apellido = 'El apellido es obligatorio.';
  } else if (apellidoLimpio.length > 50 || !PATRON_NOMBRE.test(apellidoLimpio)) {
    errores.apellido = 'Solo letras y espacios (máx. 50 caracteres).';
  }

  if (correoLimpio && (correoLimpio.length > 150 || !PATRON_CORREO.test(correoLimpio))) {
    errores.correo = 'Ingresa un correo electrónico válido.';
  }

  if (abonadoLimpio && abonadoLimpio.length !== 7) {
    errores.abonado = 'Debe contener exactamente 7 dígitos.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

export function validarCambioClave({ claveActual, claveNueva, confirmarClave }) {
  const errores = {};
  const actual = String(claveActual || '');
  const nueva = String(claveNueva || '');
  const confirmar = String(confirmarClave || '');

  if (!actual) {
    errores.claveActual = 'Ingresa tu contraseña actual.';
  }

  if (!nueva) {
    errores.claveNueva = 'Ingresa tu nueva contraseña.';
  } else if (
    nueva.length < 8 ||
    nueva.length > 32 ||
    /\s/.test(nueva) ||
    !/[A-Z]/.test(nueva) ||
    !/[a-z]/.test(nueva) ||
    !/\d/.test(nueva) ||
    !/[^A-Za-z0-9]/.test(nueva)
  ) {
    errores.claveNueva = '8–32 caracteres sin espacios, con mayúscula, minúscula, número y símbolo.';
  } else if (actual && nueva === actual) {
    errores.claveNueva = 'Debe ser distinta a la contraseña actual.';
  }

  if (!confirmar) {
    errores.confirmarClave = 'Confirma tu nueva contraseña.';
  } else if (confirmar !== nueva) {
    errores.confirmarClave = 'Las contraseñas no coinciden.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

// src/utils/validators.js
// Validaciones y sanitización en tiempo real para FichApp

/**
 * Sanitiza campos de texto puro (nombre, apellido): solo letras y espacios.
 */
export const sanitizarSoloTexto = (valor) => {
  if (typeof valor !== 'string') return '';
  return valor.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '');
};

/**
 * Sanitiza campos numéricos puros (cédula): solo dígitos 0-9.
 */
export const sanitizarSoloNumeros = (valor) => {
  if (typeof valor !== 'string') return '';
  return valor.replace(/[^0-9]/g, '');
};

/**
 * Sanitiza teléfonos: solo números y el símbolo '+' al inicio.
 */
export const sanitizarTelefono = (valor) => {
  if (typeof valor !== 'string') return '';
  const limpio = valor.replace(/[^0-9+]/g, '');
  // Permitir '+' solo en la primera posición
  if (limpio.startsWith('+')) {
    return '+' + limpio.slice(1).replace(/\+/g, '');
  }
  return limpio.replace(/\+/g, '');
};

/**
 * Sanitiza el nombre de usuario eliminando caracteres especiales no permitidos.
 * Solo permite letras (a-z), números (0-9), puntos (.), guiones bajos (_) y medios (-).
 */
export const sanitizarNombreUsuario = (valor) => {
  if (typeof valor !== 'string') return '';
  return valor.replace(/[^a-zA-Z0-9._-]/g, '').toLowerCase();
};

/**
 * Valida el nombre de usuario en tiempo real según el esquema de base de datos (VARCHAR(50)).
 */
export const validarNombreUsuario = (valor) => {
  if (!valor || valor.trim() === '') {
    return { valido: false, mensaje: 'El nombre de usuario es requerido.' };
  }

  const texto = valor.trim();

  if (texto.length < 3) {
    return {
      valido: false,
      mensaje: `Mínimo 3 caracteres (actual: ${texto.length}).`,
    };
  }

  if (texto.length > 50) {
    return {
      valido: false,
      mensaje: 'El nombre de usuario no puede exceder 50 caracteres.',
    };
  }

  if (!/^[a-zA-Z0-9._-]+$/.test(texto)) {
    return {
      valido: false,
      mensaje: 'Solo se permiten letras, números, puntos (.), guiones (-) y guión bajo (_).',
    };
  }

  return { valido: true, mensaje: null };
};

/**
 * Valida la contraseña en tiempo real evaluando longitud y robustez.
 */
export const validarClave = (valor) => {
  if (!valor || valor === '') {
    return { valido: false, mensaje: 'La contraseña es requerida.' };
  }

  if (valor.length < 6) {
    return {
      valido: false,
      mensaje: `La contraseña debe tener mínimo 6 caracteres (actual: ${valor.length}).`,
    };
  }

  if (valor.length > 50) {
    return {
      valido: false,
      mensaje: 'La contraseña no puede exceder 50 caracteres.',
    };
  }

  // Recomendación de robustez sin bloquear formato si es válido
  const tieneMayuscula = /[A-Z]/.test(valor);
  const tieneNumero = /[0-9]/.test(valor);

  if (!tieneMayuscula || !tieneNumero) {
    return {
      valido: true,
      mensaje: null,
      aviso: 'Sugerencia: Incluye al menos una mayúscula y un número para mayor seguridad.',
    };
  }

  return { valido: true, mensaje: null, aviso: null };
};

/**
 * Valida formato de cédula venezolana/extranjera (4 a 20 caracteres alfanuméricos).
 */
export const validarCedula = (cedula) => {
  if (!cedula || cedula.trim() === '') {
    return { valido: false, mensaje: 'La cédula es requerida.' };
  }
  const limpia = cedula.trim();
  if (!/^[0-9A-Za-z]{4,20}$/.test(limpia)) {
    return { valido: false, mensaje: 'Cédula inválida (4 a 20 caracteres).' };
  }
  return { valido: true, mensaje: null };
};

/**
 * Valida correo electrónico opcional o formato válido.
 */
export const validarCorreo = (correo) => {
  if (!correo || correo.trim() === '') {
    return { valido: true, mensaje: null };
  }
  const limpia = correo.trim().toLowerCase();
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!regex.test(limpia) || limpia.length > 150) {
    return { valido: false, mensaje: 'Formato de correo electrónico inválido.' };
  }
  return { valido: true, mensaje: null };
};

/**
 * Prefijos móviles de operadoras en Venezuela (Digitel, Movistar, Movilnet).
 */
export const PREFIJOS_TELEFONO_VE = ['0412', '0422', '0414', '0424', '0416', '0426'];

/**
 * Separa un teléfono existente en prefijo venezolano y número de 7 dígitos.
 */
export const separarTelefonoVE = (telefono) => {
  if (!telefono || typeof telefono !== 'string') {
    return { prefijo: '0412', numero: '' };
  }
  const limpio = telefono.replace(/[^0-9]/g, '');
  for (const pref of PREFIJOS_TELEFONO_VE) {
    if (limpio.startsWith(pref)) {
      return { prefijo: pref, numero: limpio.slice(pref.length, pref.length + 7) };
    }
  }
  if (limpio.length >= 4) {
    return { prefijo: limpio.slice(0, 4), numero: limpio.slice(4, 11) };
  }
  return { prefijo: '0412', numero: limpio };
};

/**
 * Valida el cuerpo numérico del teléfono venezolano (debe contener 7 dígitos si se ingresa).
 */
export const validarNumeroTelefonoVE = (numero) => {
  if (!numero || numero.trim() === '') {
    return { valido: true, mensaje: null }; // Opcional
  }
  const limpio = numero.trim();
  if (!/^[0-9]{7}$/.test(limpio)) {
    return { valido: false, mensaje: 'El número debe contener exactamente 7 dígitos.' };
  }
  return { valido: true, mensaje: null };
};

/**
 * Calcula la categoría Sub sugerida a partir del año de nacimiento y el año de referencia.
 * Regla de fútbol menor: Edad cumplida en el año = anioReferencia - anioBase.
 * Categoría Sub = Edad cumplida + 1.
 * Ejemplo (2026): Nacido en 2016 cumple 10 años -> Compite en Sub-11.
 * Ejemplo (2026): Nacido en 2015 cumple 11 años -> Compite en Sub-12.
 */
export const calcularSubDesdeAnioBase = (anioBase, anioReferencia = new Date().getFullYear()) => {
  const anio = parseInt(anioBase, 10);
  const ref = parseInt(anioReferencia, 10) || new Date().getFullYear();
  if (isNaN(anio) || anio < 1990 || anio > ref + 1) {
    return null;
  }
  const edadCumplida = ref - anio;
  if (edadCumplida < 0) return null;
  return edadCumplida + 1; // Sub-(edad + 1)
};

/**
 * Calcula el año de nacimiento base sugerido a partir del número de categoría Sub.
 * Ejemplo (2026): Sub-11 -> 2026 - 11 + 1 = 2016.
 */
export const calcularAnioBaseDesdeSub = (subNumero, anioReferencia = new Date().getFullYear()) => {
  const sub = parseInt(subNumero, 10);
  const ref = parseInt(anioReferencia, 10) || new Date().getFullYear();
  if (isNaN(sub) || sub < 4 || sub > 35) {
    return null;
  }
  return ref - sub + 1;
};

/**
 * Extrae el número de Sub de un nombre de categoría si aplica (ej. "Sub-11", "Sub 10", "Sub12 A").
 */
export const extraerNumeroSub = (nombre) => {
  if (typeof nombre !== 'string') return null;
  const match = nombre.trim().match(/^sub[\s-]?(\d+)/i);
  return match ? parseInt(match[1], 10) : null;
};

/**
 * Valida la coherencia deportiva entre el nombre de categoría y el año base para una temporada.
 */
export const validarCoherenciaCategoria = (nombre, anioBase, anioReferencia = new Date().getFullYear()) => {
  if (!nombre || !anioBase) return { valida: true, advertencia: null };

  const subNum = extraerNumeroSub(nombre);
  const anio = parseInt(anioBase, 10);
  const ref = parseInt(anioReferencia, 10) || new Date().getFullYear();

  if (!subNum || isNaN(anio) || anio < 1990 || anio > ref + 1) {
    return { valida: true, advertencia: null };
  }

  const edadCumplida = ref - anio;
  const subCalculada = edadCumplida + 1;

  if (subNum !== subCalculada) {
    return {
      valida: false,
      advertencia: `En la temporada ${ref}, los nacidos en ${anio} cumplen ${edadCumplida} años y corresponden a Sub-${subCalculada}, no a Sub-${subNum}.`,
      subSugerida: subCalculada,
      anioSugerido: ref - subNum + 1,
    };
  }

  return {
    valida: true,
    advertencia: null,
    info: `Nacidos en ${anio} cumplen ${edadCumplida} años en ${ref} (Categoría Sub-${subCalculada}).`,
  };
};

/**
 * Valida nombre de categoría formativa (debe tener letras, sin números puros ni caracteres extraños).
 */
export const validarNombreCategoria = (nombre) => {
  if (!nombre || nombre.trim() === '') {
    return { valido: false, mensaje: 'El nombre de la categoría es obligatorio.' };
  }
  const limpio = nombre.trim();
  if (limpio.length < 2) {
    return { valido: false, mensaje: 'Mínimo 2 caracteres.' };
  }
  if (limpio.length > 50) {
    return { valido: false, mensaje: 'No puede exceder 50 caracteres.' };
  }
  if (!/^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s-]+$/.test(limpio)) {
    return { valido: false, mensaje: 'Solo se permiten letras, números, espacios y guiones (-).' };
  }
  if (!/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/.test(limpio)) {
    return { valido: false, mensaje: 'El nombre debe contener al menos una letra (no puede ser solo números).' };
  }
  return { valido: true, mensaje: null };
};

/**
 * Valida nombre de equipo o plantel (debe tener letras, sin números puros ni caracteres extraños).
 */
export const validarNombreEquipo = (nombre) => {
  if (!nombre || nombre.trim() === '') {
    return { valido: false, mensaje: 'El nombre del equipo es obligatorio.' };
  }
  const limpio = nombre.trim();
  if (limpio.length > 50) {
    return { valido: false, mensaje: 'No puede exceder 50 caracteres.' };
  }
  if (!/^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s-]+$/.test(limpio)) {
    return { valido: false, mensaje: 'Solo se permiten letras, números, espacios y guiones (-).' };
  }
  if (!/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/.test(limpio)) {
    return { valido: false, mensaje: 'El nombre debe contener al menos una letra (no puede ser solo números).' };
  }
  return { valido: true, mensaje: null };
};

/**
 * Valida nombres y apellidos de personas en tiempo real.
 */
export const validarNombrePersona = (valor, etiqueta = 'El nombre', obligatorio = true) => {
  const limpio = typeof valor === 'string' ? valor.trim() : '';
  if (!limpio) {
    return obligatorio
      ? { valido: false, mensaje: `${etiqueta} es obligatorio.` }
      : { valido: true, mensaje: null };
  }
  if (limpio.length < 2) {
    return { valido: false, mensaje: `${etiqueta} debe tener al menos 2 caracteres.` };
  }
  if (limpio.length > 50) {
    return { valido: false, mensaje: `${etiqueta} no puede exceder 50 caracteres.` };
  }
  return { valido: true, mensaje: null };
};

/**
 * Valida la fecha de nacimiento de un atleta (mínimo 3 años, máximo 80 años).
 */
export const validarFechaNacimientoAtleta = (fechaStr, edadMinima = 3, edadMaxima = 80) => {
  if (!fechaStr || typeof fechaStr !== 'string' || fechaStr.trim() === '') {
    return { valido: false, mensaje: 'La fecha de nacimiento es obligatoria.' };
  }
  const fecha = new Date(fechaStr + 'T00:00:00');
  if (isNaN(fecha.getTime())) {
    return { valido: false, mensaje: 'Formato de fecha inválido (YYYY-MM-DD).' };
  }
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  if (fecha > hoy) {
    return { valido: false, mensaje: 'La fecha de nacimiento no puede ser futura.' };
  }
  let edad = hoy.getFullYear() - fecha.getFullYear();
  const m = hoy.getMonth() - fecha.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < fecha.getDate())) {
    edad--;
  }
  if (edad < edadMinima) {
    return {
      valido: false,
      mensaje: `El atleta debe tener al menos ${edadMinima} años cumplidos (actual: ${edad} años).`,
    };
  }
  if (edad > edadMaxima) {
    return {
      valido: false,
      mensaje: `La edad del atleta no puede superar los ${edadMaxima} años.`,
    };
  }
  return { valido: true, mensaje: null, edad };
};

/**
 * Valida nombre de temporada deportiva en tiempo real.
 */
export const validarNombreTemporada = (nombre) => {
  const limpio = typeof nombre === 'string' ? nombre.trim() : '';
  if (!limpio) {
    return { valido: false, mensaje: 'El nombre de la temporada es obligatorio.' };
  }
  if (limpio.length < 3) {
    return { valido: false, mensaje: 'Mínimo 3 caracteres.' };
  }
  if (limpio.length > 50) {
    return { valido: false, mensaje: 'Máximo 50 caracteres.' };
  }
  return { valido: true, mensaje: null };
};

/**
 * Valida año deportivo de temporada (2020 - 2100).
 */
export const validarAnioDeportivo = (anioTexto) => {
  const limpio = typeof anioTexto === 'string' ? anioTexto.trim() : String(anioTexto || '').trim();
  if (!limpio) {
    return { valido: false, mensaje: 'El año deportivo es obligatorio.' };
  }
  if (!/^[0-9]{4}$/.test(limpio)) {
    return { valido: false, mensaje: 'Debe contener 4 dígitos (ej. 2026).' };
  }
  const num = parseInt(limpio, 10);
  if (num < 2020 || num > 2100) {
    return { valido: false, mensaje: 'El año debe estar entre 2020 y 2100.' };
  }
  return { valido: true, mensaje: null };
};

/**
 * Valida año base opcional de categoría formativa (4 dígitos válidos).
 */
export const validarAnioBaseCategoria = (anioTexto, anioReferencia = new Date().getFullYear()) => {
  const limpio = typeof anioTexto === 'string' ? anioTexto.trim() : '';
  if (!limpio) {
    return { valido: true, mensaje: null };
  }
  if (!/^[0-9]{4}$/.test(limpio)) {
    return { valido: false, mensaje: 'Ingresa un año válido de 4 dígitos (ej. 2016).' };
  }
  const num = parseInt(limpio, 10);
  const max = (parseInt(anioReferencia, 10) || new Date().getFullYear()) + 1;
  if (num < 1990 || num > max) {
    return { valido: false, mensaje: `El año base debe estar entre 1990 y ${max}.` };
  }
  return { valido: true, mensaje: null };
};

/**
 * Sanitiza dorsal en mayúsculas (alfanumérico hasta 5 caracteres).
 */
export const sanitizarDorsal = (valor) => {
  if (typeof valor !== 'string') return '';
  return valor.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
};

/**
 * Valida dorsal opcional (VARCHAR(5) alfanumérico, ej. 10 o 10B).
 */
export const validarDorsal = (valor) => {
  const limpio = typeof valor === 'string' ? valor.trim().toUpperCase() : '';
  if (!limpio) {
    return { valido: true, mensaje: null };
  }
  if (limpio.length > 5) {
    return { valido: false, mensaje: 'El dorsal no puede exceder 5 caracteres.' };
  }
  if (!/^[A-Z0-9]{1,5}$/.test(limpio)) {
    return {
      valido: false,
      mensaje: 'Solo letras y números sin espacios ni símbolos (ej. 10 o 10B).',
    };
  }
  return { valido: true, mensaje: null };
};

/**
 * Valida posición táctica opcional (máx. 30 caracteres alfabéticos, espacios o guiones).
 */
export const validarPosicion = (valor) => {
  const limpio = typeof valor === 'string' ? valor.trim() : '';
  if (!limpio) {
    return { valido: true, mensaje: null };
  }
  if (limpio.length > 30) {
    return { valido: false, mensaje: 'La posición no puede exceder 30 caracteres.' };
  }
  if (
    !/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s\-]+$/.test(limpio) ||
    !/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/.test(limpio)
  ) {
    return {
      valido: false,
      mensaje: 'Solo se permiten letras, espacios y guiones.',
    };
  }
  return { valido: true, mensaje: null };
};

export const MAX_NOMBRE_ESTRUCTURA = 50;
export const MAX_ANIO = 4;
export const MAX_FECHA_ISO = 10;

export const OPCIONES_PERIODO = [
  {
    valor: 'apertura',
    etiqueta: 'Apertura',
    descripcion: 'Primer semestre o torneo inicial del ciclo',
  },
  {
    valor: 'clausura',
    etiqueta: 'Clausura',
    descripcion: 'Segundo semestre o torneo de cierre del ciclo',
  },
  {
    valor: 'anual',
    etiqueta: 'Anual',
    descripcion: 'Temporada completa durante todo el año',
  },
];

export const OPCIONES_MODALIDAD = [
  {
    valor: 'futbol_campo',
    etiqueta: 'Fútbol campo',
    descripcion: 'Divisiones en cancha abierta (Fútbol 7, 9 u 11)',
  },
  {
    valor: 'futbol_sala',
    etiqueta: 'Fútbol sala',
    descripcion: 'Divisiones en cancha techada o tabloncillo (Futsal)',
  },
];

export const OPCIONES_GENERO_EQUIPO = [
  { valor: 'masculino', etiqueta: 'Masculino', descripcion: 'Plantel de rama masculina' },
  { valor: 'femenino', etiqueta: 'Femenino', descripcion: 'Plantel de rama femenina' },
  { valor: 'mixto', etiqueta: 'Mixto', descripcion: 'Plantel mixto formativo' },
];

export const ETIQUETA_PERIODO = {
  apertura: 'Apertura',
  clausura: 'Clausura',
  anual: 'Anual',
};

export const ETIQUETA_MODALIDAD = {
  futbol_campo: 'Fútbol campo',
  futbol_sala: 'Fútbol sala',
};

export const ETIQUETA_MODALIDAD_CORTA = {
  futbol_campo: 'Campo',
  futbol_sala: 'Sala',
};

export const ETIQUETA_GENERO = {
  masculino: 'Masculino',
  femenino: 'Femenino',
  mixto: 'Mixto',
};

export const ETIQUETA_ROL_TECNICO = {
  principal: 'Principal',
  asistente: 'Asistente',
  preparador_fisico: 'Prep. físico',
  entrenador_porteros: 'Porteros',
};

const PATRON_NOMBRE_ENTIDAD = /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s-]+$/;
const PATRON_CONTIENE_LETRA = /[a-zA-ZáéíóúÁÉÍÓÚñÑ]/;

export function sanitizarNombreTemporada(valor) {
  return String(valor || '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^\s+/, '')
    .slice(0, MAX_NOMBRE_ESTRUCTURA);
}

export function sanitizarNombreEntidad(valor) {
  return String(valor || '')
    .replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s-]/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^\s+/, '')
    .slice(0, MAX_NOMBRE_ESTRUCTURA);
}

export function sanitizarAnio(valor) {
  return String(valor || '')
    .replace(/[^0-9]/g, '')
    .slice(0, MAX_ANIO);
}

export function sanitizarFechaIso(valor) {
  const digitos = String(valor || '')
    .replace(/[^0-9]/g, '')
    .slice(0, 8);

  if (digitos.length <= 4) {
    return digitos;
  }
  if (digitos.length <= 6) {
    return `${digitos.slice(0, 4)}-${digitos.slice(4)}`;
  }
  return `${digitos.slice(0, 4)}-${digitos.slice(4, 6)}-${digitos.slice(6, 8)}`;
}

export function esFechaIsoValida(fecha) {
  const texto = String(fecha || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return false;
  }

  const [anioStr, mesStr, diaStr] = texto.split('-');
  const anio = Number(anioStr);
  const mes = Number(mesStr);
  const dia = Number(diaStr);

  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) {
    return false;
  }

  const fechaObj = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fechaObj.getUTCFullYear() === anio &&
    fechaObj.getUTCMonth() === mes - 1 &&
    fechaObj.getUTCDate() === dia
  );
}

export function formatearFechaCorta(fechaIso) {
  if (!fechaIso || typeof fechaIso !== 'string') {
    return '';
  }
  const parteFecha = fechaIso.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(parteFecha)) {
    return fechaIso;
  }
  const [anio, mes, dia] = parteFecha.split('-');
  return `${dia}/${mes}/${anio}`;
}

export function validarFormularioTemporada(valores) {
  const nombre = String(valores.nombre || '').trim();
  const anioStr = String(valores.anio || '').trim();
  const anioNum = Number(anioStr);
  const periodo = String(valores.periodo || '').trim();
  const fechaInicio = String(valores.fechaInicio || '').trim();
  const fechaFin = String(valores.fechaFin || '').trim();

  const errores = {
    nombre: '',
    anio: '',
    periodo: '',
    fechaInicio: '',
    fechaFin: '',
  };

  if (!nombre) {
    errores.nombre = 'El nombre de la temporada es obligatorio.';
  } else if (nombre.length > MAX_NOMBRE_ESTRUCTURA) {
    errores.nombre = `No puede exceder ${MAX_NOMBRE_ESTRUCTURA} caracteres.`;
  }

  if (!anioStr) {
    errores.anio = 'El año es obligatorio.';
  } else if (!/^\d{4}$/.test(anioStr) || anioNum < 2020) {
    errores.anio = 'Ingresa un año válido desde 2020 en adelante.';
  }

  if (!['apertura', 'clausura', 'anual'].includes(periodo)) {
    errores.periodo = 'Selecciona un período válido.';
  }

  if (!fechaInicio) {
    errores.fechaInicio = 'La fecha de inicio es obligatoria.';
  } else if (!esFechaIsoValida(fechaInicio)) {
    errores.fechaInicio = 'Usa una fecha real en formato AAAA-MM-DD.';
  }

  if (fechaFin) {
    if (!esFechaIsoValida(fechaFin)) {
      errores.fechaFin = 'Usa una fecha real en formato AAAA-MM-DD.';
    } else if (!errores.fechaInicio && fechaFin < fechaInicio) {
      errores.fechaFin = 'La fecha de cierre no puede ser anterior al inicio.';
    }
  }

  const esValido = Object.values(errores).every((msg) => !msg);
  return { esValido, errores };
}

export function validarFormularioCategoria(valores) {
  const nombre = String(valores.nombre || '').trim();
  const modalidad = String(valores.modalidad || '').trim();
  const anioBaseStr = String(valores.anioBase || '').trim();

  const errores = {
    nombre: '',
    modalidad: '',
    anioBase: '',
  };

  if (!nombre) {
    errores.nombre = 'El nombre de la categoría es obligatorio.';
  } else if (nombre.length > MAX_NOMBRE_ESTRUCTURA) {
    errores.nombre = `No puede exceder ${MAX_NOMBRE_ESTRUCTURA} caracteres.`;
  } else if (!PATRON_NOMBRE_ENTIDAD.test(nombre) || !PATRON_CONTIENE_LETRA.test(nombre)) {
    errores.nombre = 'Incluye al menos una letra y usa solo letras, números, espacios o guiones.';
  }

  if (!['futbol_campo', 'futbol_sala'].includes(modalidad)) {
    errores.modalidad = 'Selecciona una modalidad válida.';
  }

  if (anioBaseStr) {
    const anioNum = Number(anioBaseStr);
    if (!/^\d{4}$/.test(anioBaseStr) || anioNum < 1990 || anioNum > 2050) {
      errores.anioBase = 'Debe ser un año de 4 dígitos entre 1990 y 2050.';
    }
  }

  const esValido = Object.values(errores).every((msg) => !msg);
  return { esValido, errores };
}

export function validarFormularioEquipo(valores) {
  const idCategoria = String(valores.idCategoria || '').trim();
  const nombre = String(valores.nombre || '').trim();
  const genero = String(valores.genero || '').trim();

  const errores = {
    idCategoria: '',
    nombre: '',
    genero: '',
  };

  if (!idCategoria) {
    errores.idCategoria = 'Selecciona la categoría a la que pertenece el equipo.';
  }

  if (!nombre) {
    errores.nombre = 'El nombre del equipo es obligatorio.';
  } else if (nombre.length > MAX_NOMBRE_ESTRUCTURA) {
    errores.nombre = `No puede exceder ${MAX_NOMBRE_ESTRUCTURA} caracteres.`;
  } else if (!PATRON_NOMBRE_ENTIDAD.test(nombre) || !PATRON_CONTIENE_LETRA.test(nombre)) {
    errores.nombre = 'Incluye al menos una letra y usa solo letras, números, espacios o guiones.';
  }

  if (!['masculino', 'femenino', 'mixto'].includes(genero)) {
    errores.genero = 'Selecciona un género válido.';
  }

  const esValido = Object.values(errores).every((msg) => !msg);
  return { esValido, errores };
}

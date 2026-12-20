import { formatearFechaVE } from '../../../shared/utils/dateFormatter';

export const MAX_NOMBRE_ESTRUCTURA = 50;
export const MAX_ANIO = 4;
export const MAX_FECHA_ISO = 10;

export const OPCIONES_PERIODO = [
  {
    valor: 'apertura',
    etiqueta: 'Torneo Apertura',
    descripcion: 'Primer semestre del año (enero a junio)',
  },
  {
    valor: 'clausura',
    etiqueta: 'Torneo Clausura',
    descripcion: 'Segundo semestre del año (julio a diciembre)',
  },
];

export const ETIQUETA_PERIODO_SEMESTRE = {
  apertura: 'Primer semestre (Ene a Jun)',
  clausura: 'Segundo semestre (Jul a Dic)',
  anual: 'Ciclo anual',
};

export function obtenerAnioActual() {
  return new Date().getFullYear();
}

export function calcularEdadEnAnioActual(anioBase, anioReferencia = obtenerAnioActual()) {
  return anioReferencia - Number(anioBase);
}

export function calcularSubPorAnioBase(anioBase, anioReferencia = obtenerAnioActual()) {
  return anioReferencia - Number(anioBase) + 1;
}

export function calcularAnioBasePorSub(numeroSub, anioReferencia = obtenerAnioActual()) {
  return anioReferencia - Number(numeroSub) + 1;
}

export function construirNombreSub(anioBase, anioReferencia = obtenerAnioActual()) {
  return `Sub-${calcularSubPorAnioBase(anioBase, anioReferencia)}`;
}

export function extraerNumeroSub(nombre) {
  const coincidencia = String(nombre || '').trim().match(/^sub[\s-]*(\d{1,2})(?:\b|$)/i);
  return coincidencia ? Number(coincidencia[1]) : null;
}

export function esNombreSubPuro(nombre) {
  return /^sub[\s-]*\d{1,2}$/i.test(String(nombre || '').trim());
}

export function reemplazarPrefijoSub(nombre, nuevaSub) {
  const limpio = String(nombre || '').trim();
  return limpio.replace(/^sub[\s-]*\d{1,2}/i, `Sub-${nuevaSub}`);
}

export function detectarDesfaseCategoria(categoria, anioReferencia = obtenerAnioActual()) {
  if (!categoria || categoria.estado !== 'activo') {
    return null;
  }

  const anioBase =
    categoria.anio_base !== null && categoria.anio_base !== undefined && categoria.anio_base !== ''
      ? Number(categoria.anio_base)
      : null;

  if (!anioBase || !Number.isFinite(anioBase) || anioBase < 1990 || anioBase > 2050) {
    return null;
  }

  const numeroSub = extraerNumeroSub(categoria.nombre);
  if (numeroSub === null) {
    return null;
  }

  const subEsperada = calcularSubPorAnioBase(anioBase, anioReferencia);
  if (numeroSub === subEsperada) {
    return null;
  }

  const anioBaseNuevo = calcularAnioBasePorSub(numeroSub, anioReferencia);
  const anioOrigen = anioReferencia - (subEsperada - numeroSub);

  return {
    id: categoria.id,
    categoria,
    anioBase,
    numeroSub,
    subEsperada,
    anioBaseNuevo,
    nombrePromovido: reemplazarPrefijoSub(categoria.nombre, subEsperada),
    edadActual: calcularEdadEnAnioActual(anioBase, anioReferencia),
    anioActual: anioReferencia,
    anioOrigen,
  };
}

export function obtenerCategoriasDesfasadas(categorias = [], anioReferencia = obtenerAnioActual()) {
  if (!Array.isArray(categorias)) {
    return [];
  }

  return categorias
    .map((cat) => detectarDesfaseCategoria(cat, anioReferencia))
    .filter(Boolean);
}

export function construirOpcionesAnioBase(anioIncluido = null) {
  const anioActual = obtenerAnioActual();
  const opciones = [
    {
      valor: '',
      etiqueta: 'Sin año base (Libre / Abierta)',
      descripcion: 'Para categorías sin límite de nacimiento (ej. Libre, Primera, Master)',
      textoBusqueda: 'libre abierta sin anio base primera master',
    },
  ];

  // Sub-5 hasta Sub-23
  for (let sub = 5; sub <= 23; sub += 1) {
    const anio = calcularAnioBasePorSub(sub, anioActual);
    const edad = calcularEdadEnAnioActual(anio, anioActual);
    opciones.push({
      valor: String(anio),
      etiqueta: `${anio} · Sub-${sub}`,
      descripcion: `Cumplen ${edad} años en ${anioActual}`,
      textoBusqueda: `${anio} sub-${sub} sub ${sub} sub${sub} ${edad} años`,
    });
  }

  const incluidoStr =
    anioIncluido !== null && anioIncluido !== undefined && String(anioIncluido).trim() !== ''
      ? String(anioIncluido).trim()
      : '';
  if (incluidoStr && !opciones.some((op) => op.valor === incluidoStr)) {
    const anioNum = Number(incluidoStr);
    const edad = calcularEdadEnAnioActual(anioNum, anioActual);
    const sub = calcularSubPorAnioBase(anioNum, anioActual);
    opciones.push({
      valor: incluidoStr,
      etiqueta: sub > 0 ? `${incluidoStr} · Sub-${sub}` : incluidoStr,
      descripcion: edad >= 0 ? `Cumplen ${edad} años en ${anioActual}` : `Año ${incluidoStr}`,
      textoBusqueda: incluidoStr,
    });
  }

  return opciones;
}

export function obtenerFechaMinimaTemporada() {
  return `${obtenerAnioActual()}-01-01`;
}

export function construirNombreTemporada(periodo, anio) {
  const etiqueta = periodo === 'clausura' ? 'Clausura' : 'Apertura';
  const anioTexto = String(anio || '').trim();
  return anioTexto ? `Torneo ${etiqueta} ${anioTexto}` : `Torneo ${etiqueta}`;
}

export function construirOpcionesAnioTemporada(cantidadAnios = 6) {
  const anioActual = obtenerAnioActual();
  const opciones = [];
  for (let i = 0; i < cantidadAnios; i += 1) {
    const anio = anioActual + i;
    opciones.push({
      valor: String(anio),
      etiqueta: String(anio),
      descripcion: i === 0 ? 'Año en curso' : `Ciclo ${anio}`,
    });
  }
  return opciones;
}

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
  return formatearFechaVE(fechaIso);
}

export function validarFormularioTemporada(valores) {
  const anioActual = obtenerAnioActual();
  const fechaMinima = obtenerFechaMinimaTemporada();
  const anioStr = String(valores.anio || '').trim();
  const anioNum = Number(anioStr);
  const periodo = String(valores.periodo || '').trim();
  const fechaInicio = String(valores.fechaInicio || '').trim();
  const fechaFin = String(valores.fechaFin || '').trim();

  const errores = {
    anio: '',
    periodo: '',
    fechaInicio: '',
    fechaFin: '',
  };

  if (!anioStr) {
    errores.anio = 'Selecciona el año del torneo.';
  } else if (!/^\d{4}$/.test(anioStr) || anioNum < anioActual) {
    errores.anio = `El año no puede ser anterior a ${anioActual}.`;
  }

  if (!['apertura', 'clausura'].includes(periodo)) {
    errores.periodo = 'Selecciona Torneo Apertura o Torneo Clausura.';
  }

  if (!fechaInicio) {
    errores.fechaInicio = 'Selecciona la fecha de inicio.';
  } else if (!esFechaIsoValida(fechaInicio)) {
    errores.fechaInicio = 'Selecciona una fecha de inicio válida.';
  } else if (fechaInicio < fechaMinima) {
    errores.fechaInicio = `Debe ser a partir del 1 de enero de ${anioActual}.`;
  }

  if (fechaFin) {
    if (!esFechaIsoValida(fechaFin)) {
      errores.fechaFin = 'Selecciona una fecha de cierre válida.';
    } else if (!errores.fechaInicio && fechaFin < fechaInicio) {
      errores.fechaFin = 'La fecha de cierre no puede ser anterior al inicio.';
    }
  }

  const esValido = Object.values(errores).every((msg) => !msg);
  return { esValido, errores };
}

export function validarFormularioCategoria(
  valores,
  { validarCoherencia = true } = {}
) {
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
    } else if (validarCoherencia && !errores.nombre) {
      const numeroSub = extraerNumeroSub(nombre);
      if (numeroSub !== null) {
        const anioActual = obtenerAnioActual();
        const subEsperada = calcularSubPorAnioBase(anioNum, anioActual);
        if (numeroSub !== subEsperada) {
          const anioEsperado = calcularAnioBasePorSub(numeroSub, anioActual);
          const edad = calcularEdadEnAnioActual(anioNum, anioActual);
          errores.nombre = `Incoherencia: el año base ${anioNum} corresponde a Sub-${subEsperada} (${edad} años en ${anioActual}). Para Sub-${numeroSub} el año base es ${anioEsperado}.`;
        }
      }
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

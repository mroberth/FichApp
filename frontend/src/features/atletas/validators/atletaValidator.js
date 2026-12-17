import {
  componerTelefonoVe,
  descomponerTelefonoVe,
  DIGITOS_ABONADO_VE,
  MAX_CEDULA,
  MAX_NOMBRE,
  MIN_CEDULA,
  obtenerMaxCedula,
  obtenerReglaCedula,
  OPCIONES_PREFIJO_VE,
  sanitizarAbonadoVe,
  sanitizarCedula,
  sanitizarSoloTexto,
  validarAbonadoVeOpcional,
  validarCedula,
  validarNombrePersona,
} from "../../usuarios/validators/usuarioValidator";

export {
  componerTelefonoVe,
  descomponerTelefonoVe,
  DIGITOS_ABONADO_VE,
  MAX_CEDULA,
  MAX_NOMBRE,
  MIN_CEDULA,
  obtenerMaxCedula,
  obtenerReglaCedula,
  OPCIONES_PREFIJO_VE,
  sanitizarAbonadoVe,
  sanitizarCedula,
  sanitizarSoloTexto,
};

export const EDAD_MINIMA_ATLETA = 3;
export const EDAD_MAXIMA_ATLETA = 50;
export const MAX_TEXTO_MEDICO = 250;
export const MAX_CONTACTO_EMERGENCIA = 30;

export const OPCIONES_TIPO_CEDULA_ATLETA = [
  { valor: "V", etiqueta: "V", descripcion: "Venezolano" },
  { valor: "E", etiqueta: "E", descripcion: "Extranjero" },
  { valor: "P", etiqueta: "P", descripcion: "Pasaporte" },
];

export const OPCIONES_GENERO_ATLETA = [
  { valor: "M", etiqueta: "Masculino", descripcion: "Rama masculina" },
  { valor: "F", etiqueta: "Femenino", descripcion: "Rama femenina" },
];

export const OPCIONES_ESTADO_ATLETA = [
  {
    valor: "activo",
    etiqueta: "Activo",
    descripcion: "Habilitado para planteles y asistencia",
  },
  {
    valor: "inactivo",
    etiqueta: "Inactivo",
    descripcion: "Pausa temporal sin retiro definitivo",
  },
  {
    valor: "retirado",
    etiqueta: "Retirado",
    descripcion: "Baja deportiva de la academia",
  },
];

export const OPCIONES_GRUPO_SANGUINEO = [
  {
    valor: "",
    etiqueta: "Sin especificar",
    descripcion: "Se puede completar luego",
  },
  { valor: "O+", etiqueta: "O+", descripcion: "Grupo O Rh positivo" },
  { valor: "O-", etiqueta: "O-", descripcion: "Grupo O Rh negativo" },
  { valor: "A+", etiqueta: "A+", descripcion: "Grupo A Rh positivo" },
  { valor: "A-", etiqueta: "A-", descripcion: "Grupo A Rh negativo" },
  { valor: "B+", etiqueta: "B+", descripcion: "Grupo B Rh positivo" },
  { valor: "B-", etiqueta: "B-", descripcion: "Grupo B Rh negativo" },
  { valor: "AB+", etiqueta: "AB+", descripcion: "Grupo AB Rh positivo" },
  { valor: "AB-", etiqueta: "AB-", descripcion: "Grupo AB Rh negativo" },
];

export const ETIQUETA_GENERO_ATLETA = {
  M: "Masculino",
  F: "Femenino",
};

export const BADGE_ESTADO_ATLETA = {
  activo: { etiqueta: "Activo", variante: "exito" },
  inactivo: { etiqueta: "Inactivo", variante: "neutro" },
  retirado: { etiqueta: "Retirado", variante: "peligro" },
};

function pad2(n) {
  return String(n).padStart(2, "0");
}

export function obtenerHoyIsoLocal() {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${pad2(hoy.getMonth() + 1)}-${pad2(hoy.getDate())}`;
}

export function obtenerLimitesNacimientoAtleta() {
  const hoy = new Date();
  const anioMax = hoy.getFullYear() - EDAD_MINIMA_ATLETA;
  const anioMin = hoy.getFullYear() - EDAD_MAXIMA_ATLETA;
  const anioSugerido = hoy.getFullYear() - 10;
  const mes = pad2(hoy.getMonth() + 1);
  const dia = pad2(hoy.getDate());

  const construirAjustado = (anio) => {
    const ultimoDiaMes = new Date(anio, hoy.getMonth() + 1, 0).getDate();
    const diaSeguro = Math.min(hoy.getDate(), ultimoDiaMes);
    return `${anio}-${mes}-${pad2(diaSeguro)}`;
  };

  return {
    fechaMinima: construirAjustado(anioMin),
    fechaMaxima: construirAjustado(anioMax),
    fechaSugerida: `${anioSugerido}-01-01`,
  };
}

export function calcularEdadCumplida(fechaNacimientoIso) {
  const texto = String(fechaNacimientoIso || "")
    .trim()
    .slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return null;
  }

  const [anioStr, mesStr, diaStr] = texto.split("-");
  const anio = Number(anioStr);
  const mes = Number(mesStr) - 1;
  const dia = Number(diaStr);

  const fechaNac = new Date(Date.UTC(anio, mes, dia));
  if (
    fechaNac.getUTCFullYear() !== anio ||
    fechaNac.getUTCMonth() !== mes ||
    fechaNac.getUTCDate() !== dia
  ) {
    return null;
  }

  const hoy = new Date();
  let edad = hoy.getFullYear() - anio;
  const diferenciaMes = hoy.getMonth() - mes;
  if (diferenciaMes < 0 || (diferenciaMes === 0 && hoy.getDate() < dia)) {
    edad -= 1;
  }
  return edad;
}

export function sanitizarContactoEmergencia(valor) {
  return String(valor || "")
    .replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s()\-.,]/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^\s+/, "")
    .slice(0, MAX_CONTACTO_EMERGENCIA);
}

export function sanitizarTextoMedico(valor) {
  return String(valor || "")
    .replace(/\s{2,}/g, " ")
    .replace(/^\s+/, "")
    .slice(0, MAX_TEXTO_MEDICO);
}

export function validarFechaNacimientoAtleta(fechaIso) {
  const limpio = String(fechaIso || "").trim();
  if (!limpio) {
    return "Selecciona la fecha de nacimiento.";
  }

  const edad = calcularEdadCumplida(limpio);
  if (edad === null) {
    return "Selecciona una fecha de nacimiento válida.";
  }

  if (edad < 0) {
    return "La fecha de nacimiento no puede ser futura.";
  }

  if (edad < EDAD_MINIMA_ATLETA) {
    return `El atleta debe tener al menos ${EDAD_MINIMA_ATLETA} años cumplidos.`;
  }

  if (edad > EDAD_MAXIMA_ATLETA) {
    return `La edad del atleta no puede superar los ${EDAD_MAXIMA_ATLETA} años.`;
  }

  return "";
}

export function validarFormularioAtleta(valores) {
  const errores = {
    nombre: validarNombrePersona(valores.nombre, "El nombre"),
    apellido: validarNombrePersona(valores.apellido, "El apellido"),
    fechaNacimiento: validarFechaNacimientoAtleta(valores.fechaNacimiento),
    genero:
      valores.genero === "M" || valores.genero === "F"
        ? ""
        : "Selecciona el género.",
    cedula: valores.poseeCedula
      ? validarCedula(valores.cedula, valores.tipoCedula)
      : "",
  };

  const esValido = Object.values(errores).every((msg) => !msg);
  return { esValido, errores };
}

export function validarFormularioFichaMedica(valores) {
  const hoyIso = obtenerHoyIsoLocal();
  const grupoValido = OPCIONES_GRUPO_SANGUINEO.some(
    (op) => op.valor === (valores.grupoSanguineo || ""),
  );
  const contactoLimpio = String(valores.contactoEmergencia || "").trim();
  const alergiasLimpio = String(valores.alergias || "").trim();
  const condicionLimpio = String(valores.condicionMedica || "").trim();
  const fechaCert = String(valores.fechaCertificadoMedico || "").trim();

  const errores = {
    grupoSanguineo: grupoValido ? "" : "Selecciona un grupo sanguíneo válido.",
    alergias:
      alergiasLimpio.length > MAX_TEXTO_MEDICO
        ? `No puede superar los ${MAX_TEXTO_MEDICO} caracteres.`
        : "",
    condicionMedica:
      condicionLimpio.length > MAX_TEXTO_MEDICO
        ? `No puede superar los ${MAX_TEXTO_MEDICO} caracteres.`
        : "",
    contactoEmergencia:
      contactoLimpio.length > MAX_CONTACTO_EMERGENCIA
        ? `No puede superar los ${MAX_CONTACTO_EMERGENCIA} caracteres.`
        : "",
    telefonoAbonado: validarAbonadoVeOpcional(valores.telefonoAbonado),
    fechaCertificadoMedico: "",
  };

  if (fechaCert) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaCert)) {
      errores.fechaCertificadoMedico =
        "Selecciona una fecha de certificado válida.";
    } else if (fechaCert > hoyIso) {
      errores.fechaCertificadoMedico =
        "La fecha del certificado no puede ser futura.";
    }
  }

  const esValido = Object.values(errores).every((msg) => !msg);
  return { esValido, errores };
}

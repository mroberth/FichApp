export const MAX_NOMBRE = 50;
export const MAX_CEDULA_PERSONA = 8;
export const MAX_CEDULA = 9;
export const MIN_CEDULA = 5;
export const MIN_USUARIO = 3;
export const MAX_USUARIO = 20;
export const MIN_CLAVE = 8;
export const MAX_CLAVE = 32;
export const MAX_MOTIVO_RESET = 250;
export const MAX_CORREO = 150;
export const DIGITOS_ABONADO_VE = 7;

export const OPCIONES_TIPO_CEDULA = [
  { valor: "V", etiqueta: "V", descripcion: "Venezolano" },
  { valor: "E", etiqueta: "E", descripcion: "Extranjero" },
  { valor: "P", etiqueta: "P", descripcion: "Pasaporte" },
  { valor: "J", etiqueta: "J", descripcion: "Jurídico" },
];

export const OPCIONES_PREFIJO_VE = [
  { valor: "0412", etiqueta: "0412", descripcion: "Digitel" },
  { valor: "0422", etiqueta: "0422", descripcion: "Digitel" },
  { valor: "0414", etiqueta: "0414", descripcion: "Movistar" },
  { valor: "0424", etiqueta: "0424", descripcion: "Movistar" },
  { valor: "0416", etiqueta: "0416", descripcion: "Movilnet" },
  { valor: "0426", etiqueta: "0426", descripcion: "Movilnet" },
];

export const OPCIONES_ROL = [
  {
    valor: "entrenador",
    etiqueta: "Entrenador",
    descripcion:
      "Consulta sus planteles asignados y registra asistencia en cancha",
  },
  {
    valor: "administrador",
    etiqueta: "Administrador",
    descripcion: "Gestión completa de estructura, atletas, personal y finanzas",
  },
];

export function sanitizarSoloTexto(valor) {
  return String(valor || "")
    .replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^\s+/, "")
    .slice(0, MAX_NOMBRE);
}

export function obtenerMaxCedula(tipoCedula = "V") {
  return tipoCedula === "J" || tipoCedula === "P"
    ? MAX_CEDULA
    : MAX_CEDULA_PERSONA;
}

export function obtenerReglaCedula(tipoCedula = "V") {
  const max = obtenerMaxCedula(tipoCedula);
  if (tipoCedula === "P") {
    return `Entre ${MIN_CEDULA} y ${max} caracteres alfanuméricos.`;
  }
  return `Entre ${MIN_CEDULA} y ${max} dígitos numéricos.`;
}

export function sanitizarCedula(valor, tipoCedula = "V") {
  const patron = tipoCedula === "P" ? /[^0-9A-Za-z]/g : /[^0-9]/g;
  return String(valor || "")
    .replace(patron, "")
    .toUpperCase()
    .slice(0, obtenerMaxCedula(tipoCedula));
}

export function sanitizarNombreUsuario(valor) {
  return String(valor || "")
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, "")
    .slice(0, MAX_USUARIO);
}

export function sanitizarAbonadoVe(valor) {
  return String(valor || "")
    .replace(/[^0-9]/g, "")
    .slice(0, DIGITOS_ABONADO_VE);
}

export function descomponerTelefonoVe(telefonoRaw) {
  const digitos = String(telefonoRaw || "").replace(/[^0-9]/g, "");
  if (!digitos) {
    return { prefijo: "0412", abonado: "" };
  }

  let normalizado = digitos;
  if (normalizado.startsWith("58") && normalizado.length === 12) {
    normalizado = `0${normalizado.slice(2)}`;
  }

  const prefijoEncontrado = OPCIONES_PREFIJO_VE.find((p) =>
    normalizado.startsWith(p.valor),
  );
  if (prefijoEncontrado) {
    return {
      prefijo: prefijoEncontrado.valor,
      abonado: normalizado.slice(4, 11),
    };
  }

  return { prefijo: "0412", abonado: normalizado.slice(-7) };
}

export function componerTelefonoVe(prefijo, abonado) {
  const limpio = sanitizarAbonadoVe(abonado);
  if (!limpio) {
    return null;
  }
  return `${prefijo}${limpio}`;
}

export function validarNombrePersona(valor, etiqueta = "El nombre") {
  const limpio = String(valor || "").trim();
  if (!limpio) {
    return `${etiqueta} es obligatorio.`;
  }
  if (limpio.length < 2) {
    return `${etiqueta} debe tener al menos 2 caracteres.`;
  }
  if (limpio.length > MAX_NOMBRE) {
    return `${etiqueta} no puede superar los ${MAX_NOMBRE} caracteres.`;
  }
  return "";
}

export function validarCedula(valor, tipoCedula = "V") {
  const limpio = String(valor || "").trim();
  const max = obtenerMaxCedula(tipoCedula);
  if (!limpio) {
    return "Ingresa el número de documento.";
  }
  const patron = tipoCedula === "P" ? /^[0-9A-Za-z]+$/ : /^[0-9]+$/;
  if (!patron.test(limpio)) {
    return tipoCedula === "P"
      ? "El pasaporte solo admite letras y números."
      : "El documento solo admite dígitos numéricos.";
  }
  if (limpio.length < MIN_CEDULA || limpio.length > max) {
    const unidad = tipoCedula === "P" ? "caracteres" : "dígitos";
    return `Debe tener entre ${MIN_CEDULA} y ${max} ${unidad}.`;
  }
  return "";
}

export function validarNombreUsuario(valor) {
  const limpio = String(valor || "").trim();
  if (!limpio) {
    return "Ingresa un nombre de usuario.";
  }
  if (limpio.length < MIN_USUARIO) {
    return `Debe tener al menos ${MIN_USUARIO} caracteres.`;
  }
  if (limpio.length > MAX_USUARIO) {
    return `No puede superar los ${MAX_USUARIO} caracteres.`;
  }
  if (!/^[a-z0-9_.-]+$/.test(limpio)) {
    return "Solo letras minúsculas, números, punto, guion o guion bajo.";
  }
  return "";
}

export function validarClave(valor, mensajeVacio = "Ingresa una contraseña inicial.") {
  const texto = String(valor || "");
  if (!texto) {
    return mensajeVacio;
  }
  if (texto.length < MIN_CLAVE) {
    return `Debe tener al menos ${MIN_CLAVE} caracteres.`;
  }
  if (texto.length > MAX_CLAVE) {
    return `No puede superar los ${MAX_CLAVE} caracteres.`;
  }
  if (/\s/.test(texto)) {
    return "No puede contener espacios.";
  }
  if (!/[A-Z]/.test(texto)) {
    return "Incluye al menos una letra mayúscula.";
  }
  if (!/[a-z]/.test(texto)) {
    return "Incluye al menos una letra minúscula.";
  }
  if (!/[0-9]/.test(texto)) {
    return "Incluye al menos un número.";
  }
  if (!/[!@#$%^&*(),.?":{}|<>_\-+=\\/\[\];'`~]/.test(texto)) {
    return "Incluye al menos un carácter especial.";
  }
  return "";
}

export function validarCorreoOpcional(valor) {
  const limpio = String(valor || "")
    .trim()
    .toLowerCase();
  if (!limpio) {
    return "";
  }
  if (limpio.length > MAX_CORREO) {
    return `No puede superar los ${MAX_CORREO} caracteres.`;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpio)) {
    return "Ingresa un correo electrónico válido.";
  }
  return "";
}

export function validarAbonadoVeOpcional(abonado) {
  const limpio = String(abonado || "").trim();
  if (!limpio) {
    return "";
  }
  if (!/^[0-9]{7}$/.test(limpio)) {
    return "Completa los 7 dígitos del número móvil.";
  }
  return "";
}

export function validarFormularioUsuario(
  valores,
  { modoEdicion = false } = {},
) {
  const errores = {
    nombre: validarNombrePersona(valores.nombre, "El nombre"),
    apellido: validarNombrePersona(valores.apellido, "El apellido"),
    rol:
      valores.rol === "administrador" || valores.rol === "entrenador"
        ? ""
        : "Selecciona un rol válido.",
    cedula: validarCedula(valores.cedula, valores.tipoCedula),
    nombreUsuario: validarNombreUsuario(valores.nombreUsuario),
    clave: modoEdicion ? "" : validarClave(valores.clave),
    correo: validarCorreoOpcional(valores.correo),
    telefonoAbonado: validarAbonadoVeOpcional(valores.telefonoAbonado),
  };

  const esValido = Object.values(errores).every((msg) => !msg);
  return { esValido, errores };
}

export function validarFormularioRestablecerClavePersonal(valores) {
  const errorNueva = validarClave(valores.claveNueva, "Ingresa la nueva contraseña.");
  let errorConfirmar = "";
  if (!String(valores.confirmarClave || "")) {
    errorConfirmar = "Confirma la nueva contraseña.";
  } else if (valores.confirmarClave !== valores.claveNueva) {
    errorConfirmar = "Las contraseñas no coinciden.";
  }

  const errorMotivo =
    String(valores.motivo || "").trim().length > MAX_MOTIVO_RESET
      ? `No puede superar los ${MAX_MOTIVO_RESET} caracteres.`
      : "";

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

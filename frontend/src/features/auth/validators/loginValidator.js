export const MAX_USUARIO = 20;
export const MAX_CLAVE = 32;

export function sanitizarNombreUsuario(valor) {
  return String(valor || "")
    .replace(/\s+/g, "")
    .slice(0, MAX_USUARIO);
}

export function validarNombreUsuario(valor) {
  const limpio = String(valor || "").trim();
  if (!limpio) {
    return "Ingresa tu nombre de usuario.";
  }
  if (limpio.length < 3) {
    return "El nombre de usuario debe tener al menos 3 caracteres.";
  }
  if (/\s/.test(limpio)) {
    return "El nombre de usuario no puede contener espacios.";
  }
  if (limpio.length > MAX_USUARIO) {
    return `No puede superar los ${MAX_USUARIO} caracteres.`;
  }
  return "";
}

export function validarClave(valor) {
  const texto = String(valor || "");
  if (!texto) {
    return "Ingresa tu contraseña.";
  }
  if (texto.length < 8) {
    return "La contraseña debe tener al menos 8 caracteres.";
  }
  if (/\s/.test(texto)) {
    return "La contraseña no puede contener espacios.";
  }
  if (!/[A-Z]/.test(texto)) {
    return "La contraseña debe contener al menos una letra mayúscula.";
  }
  if (!/[a-z]/.test(texto)) {
    return "La contraseña debe contener al menos una letra minúscula.";
  }
  if (!/[0-9]/.test(texto)) {
    return "La contraseña debe contener al menos un número.";
  }
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(texto)) {
    return "La contraseña debe contener al menos un carácter especial.";
  }
  if (texto.length > MAX_CLAVE) {
    return `No puede superar los ${MAX_CLAVE} caracteres.`;
  }
  return "";
}

export function validarFormularioLogin({ nombreUsuario, clave }) {
  const errorUsuario = validarNombreUsuario(nombreUsuario);
  const errorClave = validarClave(clave);

  return {
    esValido: !errorUsuario && !errorClave,
    errores: {
      nombreUsuario: errorUsuario,
      clave: errorClave,
    },
  };
}

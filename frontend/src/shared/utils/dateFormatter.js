function pad2(numero) {
  return String(numero).padStart(2, '0');
}

/**
 * Normaliza cadenas ISO-8601 y timestamptz de PostgreSQL
 * (ej. "2026-12-17 13:26:11.522396-04") para que Hermes (Android/iOS)
 * y navegadores las parseen sin devolver Invalid Date.
 */
export function parsearFechaSeguro(valor) {
  if (!valor) {
    return null;
  }

  if (valor instanceof Date) {
    return Number.isNaN(valor.getTime()) ? null : valor;
  }

  let texto = String(valor).trim();
  if (!texto) {
    return null;
  }

  // Solo fecha YYYY-MM-DD (sin hora): construir en hora local para evitar desfase de día
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    const [anio, mes, dia] = texto.split('-').map(Number);
    const fechaLocal = new Date(anio, mes - 1, dia);
    return Number.isNaN(fechaLocal.getTime()) ? null : fechaLocal;
  }

  // Reemplazar espacio PostgreSQL entre fecha y hora por 'T'
  texto = texto.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})/, '$1T$2');

  // Recortar microsegundos (>3 dígitos) a milisegundos de 3 dígitos
  texto = texto.replace(/\.(\d{3})\d+/, '.$1');

  // Normalizar zona horaria de 2 dígitos (-04 -> -04:00)
  texto = texto.replace(/([+-]\d{2})$/, '$1:00');

  const dt = new Date(texto);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

/**
 * Formato estándar Venezuela: DD-MM-YYYY (ej. 17-12-2026).
 */
export function formatearFechaVE(valor) {
  if (!valor) {
    return '—';
  }

  const texto = String(valor).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    const [anio, mes, dia] = texto.split('-');
    return `${dia}-${mes}-${anio}`;
  }

  const dt = parsearFechaSeguro(valor);
  if (!dt) {
    return texto.slice(0, 10);
  }

  return `${pad2(dt.getDate())}-${pad2(dt.getMonth() + 1)}-${dt.getFullYear()}`;
}

/**
 * Formato fecha y hora Venezuela: DD-MM-YYYY  ·  HH:MM (ej. 17-12-2026  ·  13:26).
 */
export function formatearFechaHoraVE(valor) {
  if (!valor) {
    return '—';
  }

  const texto = String(valor).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return formatearFechaVE(texto);
  }

  const dt = parsearFechaSeguro(valor);
  if (!dt) {
    return formatearFechaVE(valor);
  }

  const fecha = `${pad2(dt.getDate())}-${pad2(dt.getMonth() + 1)}-${dt.getFullYear()}`;
  const hora = `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
  return `${fecha}   ·   ${hora}`;
}

/**
 * Verifica si una fecha/timestamp corresponde al día calendario local actual.
 */
export function esMismoDiaLocal(valor) {
  const dt = parsearFechaSeguro(valor);
  if (!dt) {
    return false;
  }
  const hoy = new Date();
  return (
    dt.getFullYear() === hoy.getFullYear() &&
    dt.getMonth() === hoy.getMonth() &&
    dt.getDate() === hoy.getDate()
  );
}

export const ENTIDADES_FINANCIERAS = [
  'tasa_cambio',
  'politica_cobranza',
  'excepcion_cobro_jugador',
  'obligacion',
  'ajuste_obligacion',
  'pago',
  'movimiento_saldo_favor',
  'gasto',
];

export const ENTIDADES_DEPORTIVAS = [
  'temporada',
  'categoria',
  'equipo',
  'jugador',
  'ficha_medica',
  'representante',
  'jugador_representante',
  'asignacion_jugador_equipo',
  'asignacion_entrenador_equipo',
  'sesion_asistencia',
];

export const ENTIDADES_SEGURIDAD = ['usuario', 'sesion_token', 'academia'];

const ETIQUETAS_ENTIDAD = {
  usuario: 'Personal',
  sesion_token: 'Sesión',
  academia: 'Academia',
  temporada: 'Temporada',
  categoria: 'Categoría',
  equipo: 'Equipo',
  jugador: 'Atleta',
  ficha_medica: 'Ficha médica',
  representante: 'Representante',
  jugador_representante: 'Vínculo familiar',
  asignacion_jugador_equipo: 'Plantel',
  asignacion_entrenador_equipo: 'Cuerpo técnico',
  sesion_asistencia: 'Asistencia',
  tasa_cambio: 'Tasa BCV',
  politica_cobranza: 'Política cobranza',
  excepcion_cobro_jugador: 'Beca / Excepción',
  obligacion: 'Obligación',
  ajuste_obligacion: 'Ajuste',
  pago: 'Pago',
  movimiento_saldo_favor: 'Saldo a favor',
  gasto: 'Egreso',
};

export function formatearAccionLegible(accion) {
  const texto = String(accion || '').trim();
  if (!texto) {
    return 'Operación';
  }
  const palabras = texto.toLowerCase().split('_').filter(Boolean);
  if (palabras.length === 0) {
    return texto;
  }
  const primera = palabras[0].charAt(0).toUpperCase() + palabras[0].slice(1);
  return [primera, ...palabras.slice(1)].join(' ');
}

export function formatearEntidadLegible(tipoEntidad) {
  return ETIQUETAS_ENTIDAD[tipoEntidad] || String(tipoEntidad || 'Entidad').replace(/_/g, ' ');
}

export function obtenerVarianteBadgeAccion(accion) {
  const upper = String(accion || '').toUpperCase();
  if (
    upper.includes('REVERTIR') ||
    upper.includes('ANULAR') ||
    upper.includes('ELIMINAR') ||
    upper.includes('RETIRAR') ||
    upper.includes('DESACTIVAR') ||
    upper.includes('FINALIZAR')
  ) {
    return { variante: 'peligro', etiqueta: 'Crítica' };
  }
  if (
    upper.includes('ACTUALIZAR') ||
    upper.includes('CAMBIAR') ||
    upper.includes('AJUSTE') ||
    upper.includes('APLICAR')
  ) {
    return { variante: 'advertencia', etiqueta: 'Modificación' };
  }
  if (upper.includes('SINCRONIZAR')) {
    return { variante: 'info', etiqueta: 'Sincronización' };
  }
  return { variante: 'exito', etiqueta: 'Registro' };
}

export function obtenerCategoriaEntidad(tipoEntidad) {
  if (ENTIDADES_FINANCIERAS.includes(tipoEntidad)) {
    return 'finanzas';
  }
  if (ENTIDADES_DEPORTIVAS.includes(tipoEntidad)) {
    return 'deportivo';
  }
  if (ENTIDADES_SEGURIDAD.includes(tipoEntidad)) {
    return 'seguridad';
  }
  return 'otros';
}

export function formatearFechaHoraAuditoria(fechaIso) {
  if (!fechaIso) {
    return '—';
  }
  const dt = new Date(fechaIso);
  if (Number.isNaN(dt.getTime())) {
    return String(fechaIso);
  }
  const dia = String(dt.getDate()).padStart(2, '0');
  const mes = String(dt.getMonth() + 1).padStart(2, '0');
  const anio = dt.getFullYear();
  const horas = String(dt.getHours()).padStart(2, '0');
  const mins = String(dt.getMinutes()).padStart(2, '0');
  return `${dia}/${mes}/${anio} ${horas}:${mins}`;
}

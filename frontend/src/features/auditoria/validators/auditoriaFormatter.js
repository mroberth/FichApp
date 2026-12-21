import {
  formatearFechaHoraVE,
  formatearFechaVE,
} from '../../../shared/utils/dateFormatter';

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
  politica_cobranza: 'Política de cobranza',
  excepcion_cobro_jugador: 'Beca / Exoneración',
  obligacion: 'Obligación',
  ajuste_obligacion: 'Ajuste de deuda',
  pago: 'Pago',
  movimiento_saldo_favor: 'Saldo a favor',
  gasto: 'Egreso operativo',
};

const ETIQUETAS_ACCION = {
  CREAR_ACADEMIA: 'Academia registrada',
  ACTUALIZAR_ACADEMIA: 'Academia actualizada',
  CAMBIAR_ESTADO_ACADEMIA: 'Estado de academia cambiado',
  APROVISIONAR_ADMIN_ACADEMIA: 'Administrador aprovisionado',
  ACTUALIZAR_ADMIN_ACADEMIA: 'Administrador actualizado',
  CAMBIAR_ESTADO_ADMIN_ACADEMIA: 'Estado de administrador cambiado',
  RESTABLECER_CLAVE_ADMIN: 'Contraseña de administrador restablecida',
  RESTABLECER_CLAVE_USUARIO: 'Contraseña de personal restablecida',
  CREAR_USUARIO: 'Personal registrado',
  ACTUALIZAR_USUARIO: 'Personal actualizado',
  CAMBIAR_ESTADO_USUARIO: 'Estado de personal cambiado',
  ACTUALIZAR_PERFIL_PROPIO: 'Perfil personal actualizado',
  CAMBIAR_CLAVE_PROPIA: 'Contraseña actualizada',
  REVOCAR_SESION: 'Sesión remota cerrada',
  CREAR_TEMPORADA: 'Temporada creada',
  ACTUALIZAR_TEMPORADA: 'Temporada actualizada',
  ACTIVAR_TEMPORADA: 'Temporada activada',
  CREAR_CATEGORIA: 'Categoría creada',
  ACTUALIZAR_CATEGORIA: 'Categoría actualizada',
  CAMBIAR_ESTADO_CATEGORIA: 'Estado de categoría cambiado',
  CREAR_EQUIPO: 'Equipo creado',
  ACTUALIZAR_EQUIPO: 'Equipo actualizado',
  CAMBIAR_ESTADO_EQUIPO: 'Estado de equipo cambiado',
  CREAR_JUGADOR: 'Atleta inscrito',
  ACTUALIZAR_JUGADOR: 'Datos de atleta actualizados',
  CAMBIAR_ESTADO_JUGADOR: 'Estado de atleta cambiado',
  ELIMINAR_JUGADOR: 'Atleta retirado',
  GUARDAR_FICHA_MEDICA: 'Ficha médica actualizada',
  CREAR_REPRESENTANTE: 'Representante registrado',
  ACTUALIZAR_REPRESENTANTE: 'Representante actualizado',
  CAMBIAR_ESTADO_REPRESENTANTE: 'Estado de representante cambiado',
  VINCULAR_REPRESENTANTE: 'Vínculo familiar creado',
  ACTUALIZAR_VINCULO_FAMILIAR: 'Vínculo familiar actualizado',
  DESVINCULAR_REPRESENTANTE: 'Vínculo familiar retirado',
  ASIGNAR_JUGADOR_EQUIPO: 'Atleta asignado a plantel',
  ACTUALIZAR_ASIGNACION_JUGADOR: 'Asignación de plantel editada',
  RETIRAR_JUGADOR_EQUIPO: 'Atleta retirado del plantel',
  ASIGNAR_ENTRENADOR_EQUIPO: 'Entrenador asignado a equipo',
  ACTUALIZAR_ASIGNACION_ENTRENADOR: 'Rol de entrenador actualizado',
  RETIRAR_ENTRENADOR_EQUIPO: 'Entrenador retirado del equipo',
  CREAR_SESION_ASISTENCIA: 'Sesión de asistencia creada',
  GUARDAR_ASISTENCIA: 'Pase de lista guardado',
  SINCRONIZAR_ASISTENCIA: 'Asistencia sincronizada',
  REGISTRAR_TASA_CAMBIO: 'Tasa BCV registrada manualmente',
  SINCRONIZAR_TASA_BCV: 'Tasa BCV sincronizada',
  CREAR_POLITICA_COBRANZA: 'Política de cobranza creada',
  ACTUALIZAR_POLITICA_COBRANZA: 'Política de cobranza actualizada',
  CREAR_EXCEPCION_COBRO: 'Beca o exoneración asignada',
  FINALIZAR_EXCEPCION_COBRO: 'Vigencia de beca finalizada',
  CREAR_OBLIGACION: 'Obligación emitida',
  GENERAR_MENSUALIDADES_LOTE: 'Mensualidades generadas en lote',
  APLICAR_AJUSTE_OBLIGACION: 'Ajuste aplicado a obligación',
  REGISTRAR_PAGO: 'Pago registrado',
  REVERTIR_PAGO: 'Pago revertido',
  APLICAR_SALDO_FAVOR: 'Saldo a favor aplicado',
  REVERTIR_CONSUMO_SALDO_FAVOR: 'Consumo de saldo a favor revertido',
  REGISTRAR_GASTO: 'Egreso operativo registrado',
  ANULAR_GASTO: 'Egreso operativo anulado',
};

const ETIQUETAS_CAMPO = {
  nombre: 'Nombre',
  concepto: 'Concepto',
  categoria: 'Categoría',
  descripcion: 'Descripción',
  fuente: 'Fuente',
  valor_tasa: 'Tasa registrada',
  valor_tasa_aplicada: 'Tasa BCV aplicada',
  vigente_desde: 'Vigente desde',
  vigente_hasta: 'Vigente hasta',
  periodo_inicio: 'Inicio del periodo',
  periodo_fin: 'Fin del periodo',
  monto_ordinario_usd: 'Monto ordinario',
  monto_pronto_pago_usd: 'Monto pronto-pago',
  monto_mensual_usd: 'Tarifa mensual',
  monto_recibido: 'Monto recibido',
  monto_original: 'Monto pagado',
  monto_usd: 'Monto',
  equivalente_usd: 'Equivalente USD',
  total_imputado_usd: 'Aplicado a deudas',
  excedente_saldo_favor_usd: 'Excedente a saldo a favor',
  nuevo_saldo_disponible_usd: 'Saldo a favor restante',
  reversion_saldo_favor_usd: 'Saldo a favor revertido',
  moneda_recibida: 'Moneda',
  moneda: 'Moneda',
  metodo_pago: 'Método de pago',
  aplica_pronto_pago: 'Aplica pronto-pago',
  tipo_excepcion: 'Tipo de beneficio',
  tipo_ajuste: 'Tipo de ajuste',
  motivo: 'Motivo',
  motivo_reversion: 'Motivo de reversión',
  motivo_anulacion: 'Motivo de anulación',
  estado: 'Estado',
  estado_resultante: 'Estado resultante',
  estado_anterior: 'Estado anterior',
  estado_nuevo: 'Nuevo estado',
  total_activos: 'Atletas activos evaluados',
  total_generadas: 'Mensualidades emitidas',
  total_omitidas_existentes: 'Ya emitidas (omitidas)',
  total_exoneradas: 'Atletas exonerados',
  imputaciones_revertidas: 'Deudas reabiertas',
  dorsal: 'Dorsal',
  posicion: 'Posición',
  tipo_asignacion: 'Tipo de asignación',
  rol_cuerpo_tecnico: 'Rol técnico',
  parentesco: 'Parentesco',
  fecha: 'Fecha',
  total_registros: 'Atletas evaluados',
  documento_fiscal: 'Documento fiscal',
  zona_horaria: 'Zona horaria',
  con_admin_inicial: 'Con administrador inicial',
  sesiones_revocadas: 'Sesiones cerradas',
  ip_origen: 'Dirección IP',
  es_actual: 'Dispositivo actual',
  nombre_usuario: 'Usuario',
  rol: 'Rol',
  academia: 'Academia',
};

const VALORES_LEGIBLES = {
  pago_movil: 'Pago Móvil',
  transferencia_bancaria: 'Transferencia bancaria',
  efectivo_usd: 'Efectivo USD',
  efectivo_ves: 'Efectivo VES',
  zelle: 'Zelle',
  tarifa_reducida: 'Tarifa reducida',
  exoneracion: 'Exoneración total',
  descuento_manual: 'Descuento manual',
  descuento_pronto_pago: 'Descuento pronto-pago',
  ajuste_exoneracion: 'Exoneración',
  correccion: 'Corrección',
  reversion: 'Reversión',
  material_deportivo: 'Material deportivo',
  nomina_entrenadores: 'Nómina entrenadores',
  logistica: 'Logística',
  mantenimiento: 'Mantenimiento',
  otro: 'Otro',
  mensualidad: 'Mensualidad',
  inscripcion: 'Inscripción',
  uniforme: 'Uniforme',
  torneo: 'Torneo',
  BCV_API: 'BCV (automática)',
  BCV: 'BCV (manual)',
};

const CAMPOS_USD = new Set([
  'monto_ordinario_usd',
  'monto_pronto_pago_usd',
  'monto_mensual_usd',
  'monto_usd',
  'equivalente_usd',
  'total_imputado_usd',
  'excedente_saldo_favor_usd',
  'nuevo_saldo_disponible_usd',
  'reversion_saldo_favor_usd',
]);

const CAMPOS_TASA = new Set(['valor_tasa', 'valor_tasa_aplicada']);
const CAMPOS_OCULTOS = new Set(['url_origen', 'clave_idempotencia']);

export function obtenerNombreResponsable(registro) {
  const completo = [registro?.usuario_nombre, registro?.usuario_apellido]
    .filter(Boolean)
    .join(' ')
    .trim();
  return completo || registro?.nombre_usuario || 'Sistema';
}

export function obtenerInicialesResponsable(registro) {
  const nombre = String(registro?.usuario_nombre || '').trim();
  const apellido = String(registro?.usuario_apellido || '').trim();
  if (nombre && apellido) {
    return `${nombre[0]}${apellido[0]}`.toUpperCase();
  }
  const fallback = obtenerNombreResponsable(registro);
  const palabras = fallback.split(/\s+/).filter(Boolean);
  if (palabras.length >= 2) {
    return `${palabras[0][0]}${palabras[1][0]}`.toUpperCase();
  }
  return fallback.slice(0, 2).toUpperCase() || 'SI';
}

export function formatearAccionLegible(accion) {
  const upper = String(accion || '').trim().toUpperCase();
  if (ETIQUETAS_ACCION[upper]) {
    return ETIQUETAS_ACCION[upper];
  }
  const palabras = upper.toLowerCase().split('_').filter(Boolean);
  if (palabras.length === 0) {
    return 'Movimiento registrado';
  }
  const primera = palabras[0].charAt(0).toUpperCase() + palabras[0].slice(1);
  return [primera, ...palabras.slice(1)].join(' ');
}

export function formatearEntidadLegible(tipoEntidad) {
  return ETIQUETAS_ENTIDAD[tipoEntidad] || String(tipoEntidad || 'General').replace(/_/g, ' ');
}

export function obtenerVarianteBadgeAccion(accion) {
  const upper = String(accion || '').toUpperCase();
  if (
    upper.includes('REVERTIR') ||
    upper.includes('ANULAR') ||
    upper.includes('ELIMINAR') ||
    upper.includes('RETIRAR') ||
    upper.includes('DESACTIVAR') ||
    upper.includes('FINALIZAR') ||
    upper.includes('REVOCAR')
  ) {
    return { variante: 'peligro', etiqueta: 'Reversión' };
  }
  if (
    upper.includes('ACTUALIZAR') ||
    upper.includes('CAMBIAR') ||
    upper.includes('RESTABLECER') ||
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
  return formatearFechaHoraVE(fechaIso);
}

function formatearValorCampo(clave, valor, contexto = {}) {
  if (valor === null || valor === undefined || valor === '') {
    return null;
  }

  if (typeof valor === 'boolean') {
    return valor ? 'Sí' : 'No';
  }

  if (CAMPOS_USD.has(clave)) {
    const num = Number(valor);
    return Number.isFinite(num) ? `$${num.toFixed(2)}` : String(valor);
  }

  if (CAMPOS_TASA.has(clave)) {
    const num = Number(valor);
    return Number.isFinite(num) ? `Bs. ${num.toFixed(4)}` : String(valor);
  }

  if (clave === 'monto_recibido' || clave === 'monto_original') {
    const moneda = contexto.moneda_recibida || contexto.moneda || '';
    const num = Number(valor);
    if (Number.isFinite(num)) {
      return moneda === 'VES' ? `Bs. ${num.toFixed(2)}` : `$${num.toFixed(2)}`;
    }
  }

  const texto = String(valor).trim();

  if (/^\d{4}-\d{2}-\d{2}([T\s]|$)/.test(texto)) {
    return formatearFechaVE(texto);
  }

  if (VALORES_LEGIBLES[texto]) {
    return VALORES_LEGIBLES[texto];
  }

  if (clave.includes('estado')) {
    return texto.charAt(0).toUpperCase() + texto.slice(1).replace(/_/g, ' ');
  }

  return texto;
}

export function construirResumenTarjeta(registro) {
  const meta = registro?.metadatos || {};
  const entidad = formatearEntidadLegible(registro?.tipo_entidad);

  if (meta.valor_tasa) {
    const num = Number(meta.valor_tasa);
    const fuente = VALORES_LEGIBLES[meta.fuente] || meta.fuente || 'BCV';
    return Number.isFinite(num) ? `Bs. ${num.toFixed(4)} (${fuente})` : entidad;
  }

  if (meta.equivalente_usd && meta.metodo_pago) {
    const metodo = VALORES_LEGIBLES[meta.metodo_pago] || meta.metodo_pago;
    return `$${Number(meta.equivalente_usd).toFixed(2)} · ${metodo}`;
  }

  if (meta.equivalente_usd && meta.concepto) {
    return `$${Number(meta.equivalente_usd).toFixed(2)} · ${meta.concepto}`;
  }

  if (meta.monto_usd) {
    return `$${Number(meta.monto_usd).toFixed(2)} · ${entidad}`;
  }

  if (meta.total_generadas !== undefined) {
    return `${meta.total_generadas} emitidas de ${meta.total_activos ?? meta.total_generadas} atletas`;
  }

  if (meta.monto_ordinario_usd) {
    return `${meta.nombre || entidad} · $${Number(meta.monto_ordinario_usd).toFixed(2)}`;
  }

  if (meta.monto_mensual_usd !== undefined && meta.tipo_excepcion) {
    const tipo = VALORES_LEGIBLES[meta.tipo_excepcion] || meta.tipo_excepcion;
    return meta.tipo_excepcion === 'exoneracion'
      ? tipo
      : `${tipo} ($${Number(meta.monto_mensual_usd).toFixed(2)})`;
  }

  if (meta.motivo_reversion || meta.motivo_anulacion || meta.motivo) {
    return String(meta.motivo_reversion || meta.motivo_anulacion || meta.motivo);
  }

  if (meta.nombre) {
    return `${entidad} · ${meta.nombre}`;
  }

  return entidad;
}

export function extraerDetallesHumanos(metadatos) {
  if (!metadatos || typeof metadatos !== 'object') {
    return [];
  }

  const filas = [];

  const procesarObjeto = (obj, prefijo = '') => {
    for (const [clave, valor] of Object.entries(obj)) {
      if (clave.startsWith('id_') || CAMPOS_OCULTOS.has(clave)) {
        continue;
      }

      if (valor !== null && typeof valor === 'object' && !Array.isArray(valor)) {
        const subPrefijo =
          clave === 'anterior'
            ? 'Anterior · '
            : clave === 'nuevo'
              ? 'Nuevo · '
              : '';
        procesarObjeto(valor, subPrefijo);
        continue;
      }

      if (Array.isArray(valor)) {
        continue;
      }

      const valorFormateado = formatearValorCampo(clave, valor, obj);
      if (valorFormateado === null) {
        continue;
      }

      const etiquetaBase =
        ETIQUETAS_CAMPO[clave] ||
        clave.charAt(0).toUpperCase() + clave.slice(1).replace(/_/g, ' ');

      filas.push({
        id: `${prefijo}${clave}`,
        etiqueta: `${prefijo}${etiquetaBase}`,
        valor: valorFormateado,
      });
    }
  };

  procesarObjeto(metadatos);
  return filas;
}

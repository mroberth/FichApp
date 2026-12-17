export const OPCIONES_CONCEPTO = [
  { valor: 'mensualidad', etiqueta: 'Mensualidad' },
  { valor: 'inscripcion', etiqueta: 'Inscripción' },
  { valor: 'uniforme', etiqueta: 'Uniforme' },
  { valor: 'torneo', etiqueta: 'Torneo' },
  { valor: 'otro', etiqueta: 'Otro' },
];

export const ETIQUETAS_CONCEPTO = {
  mensualidad: 'Mensualidad',
  inscripcion: 'Inscripción',
  uniforme: 'Uniforme',
  torneo: 'Torneo',
  otro: 'Otro',
};

export const ETIQUETAS_ESTADO_OBLIGACION = {
  pendiente: 'Pendiente',
  parcial: 'Parcial',
  pagada: 'Pagada',
  vencida: 'Vencida',
  exonerada: 'Exonerada',
};

export const VARIANTES_ESTADO_OBLIGACION = {
  pendiente: 'info',
  parcial: 'advertencia',
  pagada: 'exito',
  vencida: 'peligro',
  exonerada: 'marca',
};

export const OPCIONES_METODO_PAGO = [
  { valor: 'pago_movil', etiqueta: 'Pago Móvil', descripcion: 'Bolívares (VES) · Requiere referencia', monedaFija: 'VES' },
  { valor: 'transferencia_bancaria', etiqueta: 'Transferencia bancaria', descripcion: 'USD o VES · Requiere referencia', monedaFija: null },
  { valor: 'efectivo_usd', etiqueta: 'Efectivo USD', descripcion: 'Divisas en caja (USD)', monedaFija: 'USD' },
  { valor: 'efectivo_ves', etiqueta: 'Efectivo VES', descripcion: 'Bolívares en caja (VES)', monedaFija: 'VES' },
  { valor: 'zelle', etiqueta: 'Zelle', descripcion: 'Dólares (USD) · Requiere referencia', monedaFija: 'USD' },
];

export const ETIQUETAS_METODO_PAGO = {
  pago_movil: 'Pago Móvil',
  transferencia_bancaria: 'Transferencia',
  efectivo_usd: 'Efectivo USD',
  efectivo_ves: 'Efectivo VES',
  zelle: 'Zelle',
};

export const OPCIONES_CATEGORIA_GASTO = [
  { valor: 'material_deportivo', etiqueta: 'Material deportivo' },
  { valor: 'nomina_entrenadores', etiqueta: 'Nómina entrenadores' },
  { valor: 'logistica', etiqueta: 'Logística' },
  { valor: 'mantenimiento', etiqueta: 'Mantenimiento' },
  { valor: 'otro', etiqueta: 'Otro egreso' },
];

export const ETIQUETAS_CATEGORIA_GASTO = {
  material_deportivo: 'Material deportivo',
  nomina_entrenadores: 'Nómina entrenadores',
  logistica: 'Logística',
  mantenimiento: 'Mantenimiento',
  otro: 'Otro egreso',
};

export const OPCIONES_TIPO_EXCEPCION = [
  { valor: 'tarifa_reducida', etiqueta: 'Tarifa reducida (Beca parcial)' },
  { valor: 'exoneracion', etiqueta: 'Exoneración total (100%)' },
];

export const OPCIONES_TIPO_AJUSTE = [
  { valor: 'descuento_manual', etiqueta: 'Descuento manual' },
  { valor: 'ajuste_exoneracion', etiqueta: 'Exoneración' },
  { valor: 'correccion', etiqueta: 'Corrección contable' },
];

export const MESES_OPCIONES = [
  { valor: '1', etiqueta: 'Enero' },
  { valor: '2', etiqueta: 'Febrero' },
  { valor: '3', etiqueta: 'Marzo' },
  { valor: '4', etiqueta: 'Abril' },
  { valor: '5', etiqueta: 'Mayo' },
  { valor: '6', etiqueta: 'Junio' },
  { valor: '7', etiqueta: 'Julio' },
  { valor: '8', etiqueta: 'Agosto' },
  { valor: '9', etiqueta: 'Septiembre' },
  { valor: '10', etiqueta: 'Octubre' },
  { valor: '11', etiqueta: 'Noviembre' },
  { valor: '12', etiqueta: 'Diciembre' },
];

export function sanitizarDecimal(valor, maxDecimales = 2) {
  const limpio = String(valor || '')
    .replace(/,/g, '.')
    .replace(/[^0-9.]/g, '');
  const partes = limpio.split('.');
  if (partes.length === 1) {
    return partes[0];
  }
  return `${partes[0]}.${partes.slice(1).join('').slice(0, maxDecimales)}`;
}

export function sanitizarEntero(valor, maxDigitos = 4) {
  return String(valor || '')
    .replace(/[^0-9]/g, '')
    .slice(0, maxDigitos);
}

export function generarClaveIdempotencia(prefijo = 'op') {
  const aleatorio = Math.random().toString(36).slice(2, 10);
  return `${prefijo}-${Date.now()}-${aleatorio}`;
}

export function formatearUsd(valor) {
  const numero = Number(valor ?? 0);
  if (!Number.isFinite(numero)) {
    return '$0.00';
  }
  const signo = numero < 0 ? '-' : '';
  return `${signo}$${Math.abs(numero).toFixed(2)}`;
}

export function formatearVes(valor) {
  const numero = Number(valor ?? 0);
  if (!Number.isFinite(numero)) {
    return 'Bs. 0,00';
  }
  const [entero, dec] = Math.abs(numero).toFixed(2).split('.');
  const enteroConMiles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const signo = numero < 0 ? '-' : '';
  return `${signo}Bs. ${enteroConMiles},${dec}`;
}

export function formatearTasa(valor) {
  const numero = Number(valor ?? 0);
  if (!Number.isFinite(numero) || numero <= 0) {
    return 'Sin tasa';
  }
  return `Bs. ${numero.toFixed(4)}`;
}

export function formatearFechaCorta(fechaIso) {
  if (!fechaIso) {
    return '—';
  }
  const base = String(fechaIso).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(base)) {
    return base;
  }
  const [anio, mes, dia] = base.split('-');
  return `${dia}/${mes}/${anio}`;
}

export function esTasaSincronizadaHoy(tasa) {
  if (!tasa || tasa.fuente !== 'BCV_API') {
    return false;
  }
  const referencia = String(tasa.creado_en || tasa.vigente_desde || '');
  if (!referencia) {
    return false;
  }
  const fechaTasa = new Date(referencia);
  if (Number.isNaN(fechaTasa.getTime())) {
    return false;
  }
  const hoy = new Date();
  return (
    fechaTasa.getFullYear() === hoy.getFullYear() &&
    fechaTasa.getMonth() === hoy.getMonth() &&
    fechaTasa.getDate() === hoy.getDate()
  );
}

export function validarTasaManual(valores) {
  const errores = {};
  const valor = String(valores.valorTasa || '').trim();
  const num = Number(valor);

  if (!valor) {
    errores.valorTasa = 'Ingresa el valor de la tasa USD/VES.';
  } else if (!/^\d+(\.\d{1,8})?$/.test(valor) || !Number.isFinite(num) || num <= 0) {
    errores.valorTasa = 'Debe ser un número mayor a 0 con hasta 8 decimales.';
  }

  const fuente = String(valores.fuente || '').trim();
  if (fuente.length > 50) {
    errores.fuente = 'Máximo 50 caracteres.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

export function validarPolitica(valores) {
  const errores = {};
  const nombre = String(valores.nombre || '').trim();
  const montoOrd = Number(valores.montoOrdinarioUsd);
  const diaVenc = Number(valores.diaVencimientoOrdinario);

  if (!nombre) {
    errores.nombre = 'El nombre de la política es obligatorio.';
  } else if (nombre.length > 100) {
    errores.nombre = 'Máximo 100 caracteres.';
  }

  if (!valores.montoOrdinarioUsd || !Number.isFinite(montoOrd) || montoOrd <= 0) {
    errores.montoOrdinarioUsd = 'Ingresa un monto ordinario mayor a 0.';
  }

  if (!Number.isInteger(diaVenc) || diaVenc < 1 || diaVenc > 31) {
    errores.diaVencimientoOrdinario = 'Día entre 1 y 31.';
  }

  if (valores.aplicaProntoPago) {
    const montoPronto = Number(valores.montoProntoPagoUsd);
    const diaLim = Number(valores.diaLimiteProntoPago);

    if (!valores.montoProntoPagoUsd || !Number.isFinite(montoPronto) || montoPronto <= 0) {
      errores.montoProntoPagoUsd = 'Ingresa el monto con descuento.';
    } else if (Number.isFinite(montoOrd) && montoPronto >= montoOrd) {
      errores.montoProntoPagoUsd = 'Debe ser menor al monto ordinario.';
    }

    if (!Number.isInteger(diaLim) || diaLim < 1 || diaLim > 28) {
      errores.diaLimiteProntoPago = 'Día entre 1 y 28.';
    } else if (Number.isInteger(diaVenc) && diaLim >= diaVenc) {
      errores.diaLimiteProntoPago = 'Debe ser anterior al día de vencimiento.';
    }
  }

  if (!valores.vigenteDesde) {
    errores.vigenteDesde = 'Selecciona la fecha de inicio de vigencia.';
  }

  if (valores.vigenteHasta && valores.vigenteDesde && valores.vigenteHasta < valores.vigenteDesde) {
    errores.vigenteHasta = 'No puede ser anterior al inicio.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

export function validarExcepcion(valores) {
  const errores = {};

  if (!valores.idJugador) {
    errores.idJugador = 'Selecciona un atleta.';
  }

  if (valores.tipoExcepcion === 'tarifa_reducida') {
    const monto = Number(valores.montoMensualUsd);
    if (!valores.montoMensualUsd || !Number.isFinite(monto) || monto <= 0) {
      errores.montoMensualUsd = 'Ingresa la tarifa mensual reducida (> 0).';
    }

    if (valores.permiteProntoPago) {
      const montoPP = Number(valores.montoProntoPagoUsd);
      if (!valores.montoProntoPagoUsd || !Number.isFinite(montoPP) || montoPP <= 0) {
        errores.montoProntoPagoUsd = 'Ingresa el monto pronto-pago.';
      } else if (Number.isFinite(monto) && montoPP >= monto) {
        errores.montoProntoPagoUsd = 'Debe ser menor a la tarifa reducida.';
      }
    }
  }

  if (!valores.vigenteDesde) {
    errores.vigenteDesde = 'Selecciona inicio de vigencia.';
  }

  if (valores.vigenteHasta && valores.vigenteDesde && valores.vigenteHasta < valores.vigenteDesde) {
    errores.vigenteHasta = 'No puede ser anterior al inicio.';
  }

  const motivo = String(valores.motivo || '').trim();
  if (motivo.length < 5) {
    errores.motivo = 'Indica un motivo de al menos 5 caracteres.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

export function validarObligacionIndividual(valores) {
  const errores = {};

  if (!valores.idJugador) {
    errores.idJugador = 'Selecciona un atleta.';
  }

  if (valores.concepto === 'mensualidad') {
    if (!valores.periodoInicio) {
      errores.periodoInicio = 'Selecciona el mes/fecha de inicio.';
    }
  } else {
    const monto = Number(valores.montoOrdinarioUsd);
    if (!valores.montoOrdinarioUsd || !Number.isFinite(monto) || monto <= 0) {
      errores.montoOrdinarioUsd = 'Ingresa el monto en USD (> 0).';
    }
    if (!valores.fechaVencimiento) {
      errores.fechaVencimiento = 'Selecciona la fecha de vencimiento.';
    }
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

export function validarPago(valores, equivalenteUsd, totalImputadoUsd) {
  const errores = {};

  if (!valores.idRepresentante) {
    errores.idRepresentante = 'Selecciona el representante pagador.';
  }

  const monto = Number(valores.montoRecibido);
  if (!valores.montoRecibido || !Number.isFinite(monto) || monto <= 0) {
    errores.montoRecibido = 'Ingresa un monto recibido mayor a 0.';
  }

  const requiereRef = ['pago_movil', 'transferencia_bancaria', 'zelle'].includes(valores.metodoPago);
  if (requiereRef && !String(valores.referencia || '').trim()) {
    errores.referencia = 'La referencia es obligatoria para este método.';
  }

  if (valores.monedaRecibida === 'VES' && (!equivalenteUsd || equivalenteUsd <= 0)) {
    errores.montoRecibido = 'Se requiere una tasa BCV vigente para convertir bolívares.';
  }

  if (Number.isFinite(equivalenteUsd) && totalImputadoUsd > equivalenteUsd + 0.001) {
    errores.imputaciones = `El total imputado (${formatearUsd(totalImputadoUsd)}) supera el pago (${formatearUsd(equivalenteUsd)}).`;
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

export function validarGasto(valores, tieneTasaVigente) {
  const errores = {};

  if (!String(valores.concepto || '').trim()) {
    errores.concepto = 'El concepto del egreso es obligatorio.';
  }

  const monto = Number(valores.montoOriginal);
  if (!valores.montoOriginal || !Number.isFinite(monto) || monto <= 0) {
    errores.montoOriginal = 'Ingresa un monto mayor a 0.';
  }

  if (valores.moneda === 'VES' && !tieneTasaVigente) {
    errores.montoOriginal = 'Registra una tasa BCV antes de asentar egresos en VES.';
  }

  if (!valores.fechaGasto) {
    errores.fechaGasto = 'Selecciona la fecha del gasto.';
  }

  return { valido: Object.keys(errores).length === 0, errores };
}

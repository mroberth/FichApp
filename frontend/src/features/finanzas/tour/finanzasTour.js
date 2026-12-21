import {
  Coins,
  CreditCard,
  FileText,
  Receipt,
  RotateCcw,
  Settings2,
  TrendingUp,
} from 'lucide-react-native';

export const TOUR_FINANZAS_HUB_ID = 'finanzas_hub_v1';

export const GUIA_FINANZAS_HUB = {
  titulo: 'Guía de finanzas',
  subtitulo: 'Cobranzas bimonetarias, tasa BCV y caja real',
  items: [
    {
      id: 'tasa',
      Icono: Coins,
      titulo: 'Tasa oficial BCV',
      descripcion:
        'Sincroniza la tasa oficial una vez al día o cárgala manualmente antes de registrar operaciones en bolívares.',
    },
    {
      id: 'kpis',
      Icono: TrendingUp,
      titulo: 'Resumen del mes',
      descripcion:
        'Revisa recaudado, por cobrar, flujo neto y saldo a favor familiar. Toca cada tarjeta para ver su detalle.',
    },
    {
      id: 'operacion',
      Icono: CreditCard,
      titulo: 'Operación diaria',
      descripcion:
        'Emite mensualidades en lote, registra pagos USD/VES, aplica saldo a favor y asienta egresos operativos.',
    },
    {
      id: 'config',
      Icono: Settings2,
      titulo: 'Configuración arancelaria',
      descripcion:
        'Gestiona el historial de tasas, tarifas con pronto-pago opcional y becas o exoneraciones por atleta.',
    },
  ],
};

export const TOUR_COBROS_ID = 'cobros_v1';

export const GUIA_COBROS = {
  titulo: 'Guía de cobros y recibos',
  subtitulo: 'Pagos familiares USD/VES, comprobantes PDF y saldo a favor',
  items: [
    {
      id: 'registrar',
      Icono: CreditCard,
      titulo: 'Registrar un pago',
      descripcion:
        'Presiona (+) para asentar pagos en USD o VES con tasa BCV congelada, conversor rápido y distribución entre hermanos.',
    },
    {
      id: 'recibo',
      Icono: Receipt,
      titulo: 'Comprobante de pago PDF',
      descripcion:
        'Al confirmar un cobro o tocar "Ver recibo" en cualquier pago, puedes revisar el desglose y compartir el recibo PDF.',
    },
    {
      id: 'estado-cuenta',
      Icono: FileText,
      titulo: 'Estado de cuenta familiar',
      descripcion:
        'Consulta obligaciones pendientes, vencidas y pagadas, historial de abonos y saldo a favor; luego expórtalo a PDF.',
    },
    {
      id: 'reversion',
      Icono: RotateCcw,
      titulo: 'Reversiones auditables',
      descripcion:
        'Si necesitas anular un pago confirmado, entra a "Ver recibo" y usa "Revertir pago". El comprobante queda marcado como revertido.',
    },
  ],
};

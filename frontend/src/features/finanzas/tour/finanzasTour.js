import {
  Coins,
  CreditCard,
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

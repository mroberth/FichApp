import {
  AlertTriangle,
  ClipboardCheck,
  Coins,
  LayoutGrid,
  Trophy,
  Users,
  Zap,
} from 'lucide-react-native';

export const TOUR_DASHBOARD_ADMIN_ID = 'dashboard_admin_v1';
export const TOUR_DASHBOARD_ENTRENADOR_ID = 'dashboard_entrenador_v1';

export const GUIA_DASHBOARD_ADMIN = {
  titulo: 'Cómo usar tu inicio',
  subtitulo: 'Resumen rápido para administrar tu academia',
  items: [
    {
      id: 'kpis',
      Icono: LayoutGrid,
      titulo: 'Pulso del club',
      descripcion:
        'Consulta atletas, equipos, entrenadores y recaudado del mes. Toca cualquier tarjeta para abrir su módulo.',
    },
    {
      id: 'bcv',
      Icono: Coins,
      titulo: 'Tasa oficial BCV',
      descripcion:
        'Base para convertir pagos y egresos en bolívares (VES). Cada operación congela su tasa histórica.',
    },
    {
      id: 'alertas',
      Icono: AlertTriangle,
      titulo: 'Atención requerida',
      descripcion:
        'Avisos prioritarios como temporada faltante o transición anual de categorías. Tócalos para resolverlos.',
    },
    {
      id: 'accesos',
      Icono: Zap,
      titulo: 'Accesos rápidos',
      descripcion:
        'Registra un pago, inscribe un atleta o abre planteles en un solo toque.',
    },
  ],
};

export const GUIA_DASHBOARD_ENTRENADOR = {
  titulo: 'Cómo usar tu inicio',
  subtitulo: 'Accesos rápidos para tu trabajo en cancha',
  items: [
    {
      id: 'kpis',
      Icono: Trophy,
      titulo: 'Resumen técnico',
      descripcion:
        'Muestra la cantidad de equipos y atletas asignados en la temporada activa.',
    },
    {
      id: 'equipos',
      Icono: Users,
      titulo: 'Mis equipos asignados',
      descripcion:
        'Toca un equipo para revisar su nómina, dorsales y fichas médicas de emergencia.',
    },
    {
      id: 'asistencia',
      Icono: ClipboardCheck,
      titulo: 'Pase de asistencia',
      descripcion:
        'Registra la práctica desde la cancha, incluso sin señal de internet.',
    },
  ],
};

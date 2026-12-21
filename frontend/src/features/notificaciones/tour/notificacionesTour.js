import {
  AlertTriangle,
  CheckCheck,
  CloudOff,
  Navigation,
} from 'lucide-react-native';

export const GUIA_NOTIFICACIONES = {
  titulo: 'Centro de notificaciones',
  subtitulo: 'Alertas priorizadas según tu rol',
  items: [
    {
      id: 'severidad',
      Icono: AlertTriangle,
      titulo: 'Prioridad por nivel',
      descripcion:
        'Las alertas se ordenan automáticamente: primero peligro (urgentes), luego advertencia e informativas.',
    },
    {
      id: 'navegacion',
      Icono: Navigation,
      titulo: 'Acceso directo',
      descripcion:
        'Toca cualquier alerta para abrir la pantalla correspondiente y marcarla como leída.',
    },
    {
      id: 'leidas',
      Icono: CheckCheck,
      titulo: 'Estado de lectura local',
      descripcion:
        'El punto indicador de la campana muestra solo alertas sin leer en este dispositivo. Usa "Marcar todas" para despejarlo.',
    },
    {
      id: 'offline',
      Icono: CloudOff,
      titulo: 'Sesiones sin sincronizar',
      descripcion:
        'Para entrenadores, las alertas del servidor se combinan con pases de lista guardados en el dispositivo pendientes por subir.',
    },
  ],
};

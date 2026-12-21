import {
  Calendar,
  CloudOff,
  History,
  Save,
} from 'lucide-react-native';

export const TOUR_ASISTENCIA_ID = 'asistencia_cancha_v1';

export const GUIA_ASISTENCIA = {
  titulo: 'Guía de asistencia',
  subtitulo: 'Pase de lista en línea o sin conexión',
  items: [
    {
      id: 'red',
      Icono: CloudOff,
      titulo: 'Funciona sin internet',
      descripcion:
        'Si pierdes señal en cancha, las marcas se guardan en el dispositivo (SQLite) y se sincronizan al reconectar.',
    },
    {
      id: 'tabs',
      Icono: History,
      titulo: 'Pase de lista e historial',
      descripcion:
        'Alterna entre la práctica de hoy y las sesiones anteriores o pendientes de enviar.',
    },
    {
      id: 'contexto',
      Icono: Calendar,
      titulo: 'Equipo, fecha y atajos',
      descripcion:
        'Elige el equipo y la fecha. Usa "Todos presentes" para marcar rápido y ajustar solo las faltas.',
    },
    {
      id: 'guardar',
      Icono: Save,
      titulo: 'Guardar y sincronizar',
      descripcion:
        'Al marcar al menos un atleta, pulsa el botón inferior para asegurar el registro sin perder datos.',
    },
  ],
};

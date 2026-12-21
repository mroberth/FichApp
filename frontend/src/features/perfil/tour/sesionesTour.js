import { LogOut, MonitorSmartphone, ShieldCheck } from 'lucide-react-native';

export const GUIA_SESIONES_ACTIVAS = {
  titulo: 'Sesiones activas',
  subtitulo: 'Dispositivos con acceso a tu cuenta',
  items: [
    {
      id: 'actual',
      Icono: ShieldCheck,
      titulo: 'Este dispositivo',
      descripcion:
        'La sesión marcada en verde corresponde al teléfono o navegador que estás usando ahora mismo.',
    },
    {
      id: 'datos',
      Icono: MonitorSmartphone,
      titulo: 'Actividad e IP',
      descripcion:
        'Cada registro muestra el tipo de dispositivo, la última actividad y la dirección IP de inicio.',
    },
    {
      id: 'revocar',
      Icono: LogOut,
      titulo: 'Cierre remoto puntual',
      descripcion:
        'Si no reconoces un acceso o extraviaste un equipo, pulsa "Cerrar" para revocar su token al instante.',
    },
  ],
};

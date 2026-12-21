import {
  KeyRound,
  Power,
  ShieldCheck,
  Users,
} from 'lucide-react-native';

export const TOUR_PERSONAL_ID = 'personal_v1';

export const GUIA_PERSONAL = {
  titulo: 'Guía de personal y accesos',
  subtitulo: 'Cuentas, validación en vivo y seguridad operativa',
  items: [
    {
      id: 'gestion',
      Icono: Users,
      titulo: 'Alta y edición de personal',
      descripcion:
        'Presiona (+) para registrar entrenadores o administradores. Puedes editar nombre, documento, usuario, correo, teléfono y rol.',
    },
    {
      id: 'validacion',
      Icono: ShieldCheck,
      titulo: 'Validación en tiempo real',
      descripcion:
        'El formulario verifica automáticamente que la cédula, el nombre de usuario, el correo y el teléfono no estén duplicados en la academia.',
    },
    {
      id: 'reset-clave',
      Icono: KeyRound,
      titulo: 'Restablecer contraseña',
      descripcion:
        'Dentro de "Editar" encontrarás la opción para asignar una clave temporal, cerrar sesiones activas y dejar registro auditado. Tu propia clave se cambia en Mi Perfil.',
    },
    {
      id: 'estado',
      Icono: Power,
      titulo: 'Activar o desactivar acceso',
      descripcion:
        'Toca "Desactivar" o el estado de la tarjeta para suspender a un miembro y revocar sus sesiones de inmediato.',
    },
  ],
};

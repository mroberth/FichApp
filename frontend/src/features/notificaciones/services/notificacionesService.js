import { httpClient } from '../../../shared/api/httpClient';

export const notificacionesService = {
  obtenerNotificaciones(esSuperadmin = false) {
    const ruta = esSuperadmin
      ? '/api/v1/backoffice/notificaciones'
      : '/api/v1/notificaciones';
    return httpClient.get(ruta);
  },
};

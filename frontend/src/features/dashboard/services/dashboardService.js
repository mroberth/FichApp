import { httpClient } from '../../../shared/api/httpClient';

function asegurarArreglo(valor) {
  return Array.isArray(valor) ? valor : [];
}

export const dashboardService = {
  async obtenerResumenAdmin() {
    const [
      temporadaActivaRaw,
      categoriasRaw,
      equiposRaw,
      jugadoresActivosRes,
      jugadoresTotalRes,
      usuariosRaw,
    ] = await Promise.all([
      httpClient.get('/api/v1/temporadas/activa').catch((err) => {
        if (err?.status === 404) {
          return null;
        }
        throw err;
      }),
      httpClient.get('/api/v1/categorias'),
      httpClient.get('/api/v1/equipos'),
      httpClient.get('/api/v1/jugadores?estado=activo&limite=1'),
      httpClient.get('/api/v1/jugadores?limite=1'),
      httpClient.get('/api/v1/usuarios'),
    ]);

    const temporadaActiva =
      temporadaActivaRaw && temporadaActivaRaw.id && temporadaActivaRaw.nombre
        ? temporadaActivaRaw
        : null;

    const categorias = asegurarArreglo(categoriasRaw);
    const equipos = asegurarArreglo(equiposRaw);
    const usuarios = asegurarArreglo(usuariosRaw);

    const categoriasActivas = categorias.filter((c) => c?.estado === 'activo').length;
    const equiposActivos = equipos.filter((e) => e?.estado === 'activo').length;
    const personalActivo = usuarios.filter((u) => u?.estado === 'activo').length;
    const entrenadoresActivos = usuarios.filter(
      (u) => u?.estado === 'activo' && (u?.rol_codigo === 'entrenador' || u?.rol === 'entrenador')
    ).length;

    const atletasActivos = Number(jugadoresActivosRes?.total ?? 0);
    const atletasTotal = Number(jugadoresTotalRes?.total ?? atletasActivos);

    const alertas = [];
    if (!temporadaActiva) {
      alertas.push({
        id: 'sin-temporada',
        nivel: 'advertencia',
        titulo: 'No hay temporada activa',
        descripcion: 'Activa una temporada vigente para conformar planteles y registrar asistencia.',
        ruta: '/(app)/deportivo',
      });
    }
    if (categoriasActivas === 0) {
      alertas.push({
        id: 'sin-categorias',
        nivel: 'info',
        titulo: 'Configura las categorías del club',
        descripcion: 'Registra tus divisiones de Campo o Sala para organizar los equipos.',
        ruta: '/(app)/deportivo',
      });
    } else if (equiposActivos === 0) {
      alertas.push({
        id: 'sin-equipos',
        nivel: 'info',
        titulo: 'Sin equipos activos',
        descripcion: 'Crea al menos un equipo para asignar atletas y cuerpo técnico.',
        ruta: '/(app)/deportivo',
      });
    }
    if (entrenadoresActivos === 0) {
      alertas.push({
        id: 'sin-entrenadores',
        nivel: 'info',
        titulo: 'Sin entrenadores activos',
        descripcion: 'Registra a tu cuerpo técnico desde Personal para asignarles planteles.',
        ruta: '/(app)/personal',
      });
    }

    return {
      temporadaActiva,
      atletasActivos,
      atletasTotal,
      equiposActivos,
      equiposTotal: equipos.length,
      categoriasActivas,
      personalActivo,
      entrenadoresActivos,
      alertas,
    };
  },

  async obtenerResumenEntrenador() {
    const respuesta = await httpClient.get('/api/v1/mis-equipos');
    const equipos = asegurarArreglo(respuesta?.equipos);
    const totalAtletasAsignados = equipos.reduce(
      (acumulado, equipo) => acumulado + Number(equipo?.total_jugadores ?? 0),
      0
    );

    const temporadaRaw = respuesta?.temporada;
    const temporadaActiva =
      temporadaRaw && temporadaRaw.id && temporadaRaw.nombre ? temporadaRaw : null;

    return {
      temporadaActiva,
      totalEquipos: Number(respuesta?.total ?? equipos.length),
      totalAtletasAsignados,
      equipos,
    };
  },
};

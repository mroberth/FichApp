import { Platform } from 'react-native';

const NOMBRE_BD = 'fichapp_asistencia.db';
const CLAVE_WEB_STORAGE = 'fichapp_asistencia_web_v1';

let dbPromise = null;
let estadoWebMemoria = {
  equipos: [],
  planteles: [],
  sesiones: [],
  registros: [],
};

export function generarUuidV4() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  let plantilla = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';
  return plantilla.replace(/[xy]/g, (caracter) => {
    const aleatorio = Math.floor(Math.random() * 16);
    const valor = caracter === 'x' ? aleatorio : (aleatorio & 0x3) | 0x8;
    return valor.toString(16);
  });
}

function esWeb() {
  return Platform.OS === 'web';
}

function leerEstadoWeb() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const crudo = window.localStorage.getItem(CLAVE_WEB_STORAGE);
      if (crudo) {
        const parsed = JSON.parse(crudo);
        estadoWebMemoria = {
          equipos: Array.isArray(parsed.equipos) ? parsed.equipos : [],
          planteles: Array.isArray(parsed.planteles) ? parsed.planteles : [],
          sesiones: Array.isArray(parsed.sesiones) ? parsed.sesiones : [],
          registros: Array.isArray(parsed.registros) ? parsed.registros : [],
        };
      }
    }
  } catch {
    // Usa memoria si localStorage no está disponible
  }
  return estadoWebMemoria;
}

function guardarEstadoWeb(nuevoEstado) {
  estadoWebMemoria = nuevoEstado;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CLAVE_WEB_STORAGE, JSON.stringify(nuevoEstado));
    }
  } catch {
    // Ignora cuota llena en modo web
  }
}

async function obtenerDb() {
  if (esWeb()) {
    return null;
  }

  if (!dbPromise) {
    dbPromise = (async () => {
      const SQLite = await import('expo-sqlite');
      const db = await SQLite.openDatabaseAsync(NOMBRE_BD);

      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS cache_equipos (
          id_equipo TEXT NOT NULL,
          id_usuario TEXT NOT NULL,
          id_academia TEXT NOT NULL,
          id_temporada TEXT,
          nombre TEXT NOT NULL,
          categoria_nombre TEXT,
          categoria_modalidad TEXT,
          rol_cuerpo_tecnico TEXT,
          total_jugadores INTEGER NOT NULL DEFAULT 0,
          actualizado_en TEXT NOT NULL,
          PRIMARY KEY (id_equipo, id_usuario, id_academia)
        );

        CREATE TABLE IF NOT EXISTS cache_plantel (
          id_equipo TEXT NOT NULL,
          id_jugador TEXT NOT NULL,
          id_academia TEXT NOT NULL,
          id_temporada TEXT,
          nombre TEXT NOT NULL,
          apellido TEXT NOT NULL,
          dorsal TEXT,
          posicion TEXT,
          tipo_asignacion TEXT,
          actualizado_en TEXT NOT NULL,
          PRIMARY KEY (id_equipo, id_jugador, id_academia)
        );

        CREATE TABLE IF NOT EXISTS sesiones_locales (
          id TEXT PRIMARY KEY NOT NULL,
          id_servidor TEXT,
          id_academia TEXT NOT NULL,
          id_usuario TEXT NOT NULL,
          id_equipo TEXT NOT NULL,
          equipo_nombre TEXT,
          id_temporada TEXT,
          fecha TEXT NOT NULL,
          hora_inicio TEXT,
          lugar TEXT,
          observaciones TEXT,
          estado_sync TEXT NOT NULL DEFAULT 'pendiente',
          ultimo_error TEXT,
          creado_en TEXT NOT NULL,
          sincronizado_en TEXT,
          UNIQUE (id_academia, id_equipo, fecha)
        );

        CREATE TABLE IF NOT EXISTS registros_locales (
          id TEXT PRIMARY KEY NOT NULL,
          id_sesion_local TEXT NOT NULL,
          id_jugador TEXT NOT NULL,
          nombre TEXT,
          apellido TEXT,
          dorsal TEXT,
          posicion TEXT,
          estado_asistencia TEXT NOT NULL,
          observaciones TEXT,
          actualizado_en TEXT NOT NULL,
          UNIQUE (id_sesion_local, id_jugador),
          FOREIGN KEY (id_sesion_local) REFERENCES sesiones_locales(id) ON DELETE CASCADE
        );
      `);

      return db;
    })();
  }

  return dbPromise;
}

export const asistenciaDb = {
  async guardarCacheEquipos(idUsuario, idAcademia, equipos) {
    if (!idUsuario || !idAcademia || !Array.isArray(equipos)) {
      return;
    }

    const ahora = new Date().toISOString();

    if (esWeb()) {
      const estado = leerEstadoWeb();
      const otros = estado.equipos.filter(
        (e) => !(e.id_usuario === idUsuario && e.id_academia === idAcademia)
      );
      const nuevos = equipos.map((eq) => ({
        id_equipo: String(eq.id_equipo || eq.id),
        id: String(eq.id_equipo || eq.id),
        id_usuario: idUsuario,
        id_academia: idAcademia,
        id_temporada: eq.id_temporada || null,
        nombre: eq.nombre || '',
        categoria_nombre: eq.categoria_nombre || '',
        categoria_modalidad: eq.categoria_modalidad || '',
        rol_cuerpo_tecnico: eq.rol_cuerpo_tecnico || '',
        total_jugadores: Number(eq.total_jugadores || 0),
        actualizado_en: ahora,
      }));
      guardarEstadoWeb({ ...estado, equipos: [...otros, ...nuevos] });
      return;
    }

    const db = await obtenerDb();
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        'DELETE FROM cache_equipos WHERE id_usuario = ? AND id_academia = ?',
        [idUsuario, idAcademia]
      );

      for (const eq of equipos) {
        const idEquipo = String(eq.id_equipo || eq.id);
        await db.runAsync(
          `INSERT INTO cache_equipos (
            id_equipo, id_usuario, id_academia, id_temporada,
            nombre, categoria_nombre, categoria_modalidad,
            rol_cuerpo_tecnico, total_jugadores, actualizado_en
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            idEquipo,
            idUsuario,
            idAcademia,
            eq.id_temporada || null,
            eq.nombre || '',
            eq.categoria_nombre || null,
            eq.categoria_modalidad || null,
            eq.rol_cuerpo_tecnico || null,
            Number(eq.total_jugadores || 0),
            ahora,
          ]
        );
      }
    });
  },

  async obtenerCacheEquipos(idUsuario, idAcademia) {
    if (!idUsuario || !idAcademia) {
      return [];
    }

    if (esWeb()) {
      const estado = leerEstadoWeb();
      return estado.equipos.filter(
        (e) => e.id_usuario === idUsuario && e.id_academia === idAcademia
      );
    }

    const db = await obtenerDb();
    const filas = await db.getAllAsync(
      `SELECT id_equipo, id_equipo AS id, id_temporada, nombre,
              categoria_nombre, categoria_modalidad, rol_cuerpo_tecnico,
              total_jugadores, actualizado_en
       FROM cache_equipos
       WHERE id_usuario = ? AND id_academia = ?
       ORDER BY nombre ASC`,
      [idUsuario, idAcademia]
    );
    return filas || [];
  },

  async guardarCachePlantel(idEquipo, idAcademia, idTemporada, jugadores) {
    if (!idEquipo || !idAcademia || !Array.isArray(jugadores)) {
      return;
    }

    const ahora = new Date().toISOString();

    if (esWeb()) {
      const estado = leerEstadoWeb();
      const otros = estado.planteles.filter(
        (j) => !(j.id_equipo === idEquipo && j.id_academia === idAcademia)
      );
      const nuevos = jugadores.map((j) => ({
        id_equipo: idEquipo,
        id_jugador: String(j.id_jugador || j.id),
        id_academia: idAcademia,
        id_temporada: idTemporada || j.id_temporada || null,
        nombre: j.nombre || '',
        apellido: j.apellido || '',
        dorsal: j.dorsal || null,
        posicion: j.posicion || null,
        tipo_asignacion: j.tipo_asignacion || 'base',
        actualizado_en: ahora,
      }));
      guardarEstadoWeb({ ...estado, planteles: [...otros, ...nuevos] });
      return;
    }

    const db = await obtenerDb();
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        'DELETE FROM cache_plantel WHERE id_equipo = ? AND id_academia = ?',
        [idEquipo, idAcademia]
      );

      for (const j of jugadores) {
        await db.runAsync(
          `INSERT INTO cache_plantel (
            id_equipo, id_jugador, id_academia, id_temporada,
            nombre, apellido, dorsal, posicion, tipo_asignacion, actualizado_en
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            idEquipo,
            String(j.id_jugador || j.id),
            idAcademia,
            idTemporada || j.id_temporada || null,
            j.nombre || '',
            j.apellido || '',
            j.dorsal || null,
            j.posicion || null,
            j.tipo_asignacion || 'base',
            ahora,
          ]
        );
      }
    });
  },

  async obtenerCachePlantel(idEquipo, idAcademia) {
    if (!idEquipo || !idAcademia) {
      return [];
    }

    if (esWeb()) {
      const estado = leerEstadoWeb();
      return estado.planteles
        .filter((j) => j.id_equipo === idEquipo && j.id_academia === idAcademia)
        .sort((a, b) =>
          `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`)
        );
    }

    const db = await obtenerDb();
    const filas = await db.getAllAsync(
      `SELECT id_equipo, id_jugador, id_temporada, nombre, apellido,
              dorsal, posicion, tipo_asignacion, actualizado_en
       FROM cache_plantel
       WHERE id_equipo = ? AND id_academia = ?
       ORDER BY CASE WHEN tipo_asignacion = 'base' THEN 0 ELSE 1 END,
                apellido ASC, nombre ASC`,
      [idEquipo, idAcademia]
    );
    return filas || [];
  },

  async guardarSesionYRegistrosLocal(sesion, registros) {
    const ahora = new Date().toISOString();

    if (esWeb()) {
      const estado = leerEstadoWeb();
      const idxExistente = estado.sesiones.findIndex(
        (s) =>
          s.id_academia === sesion.id_academia &&
          s.id_equipo === sesion.id_equipo &&
          s.fecha === sesion.fecha
      );

      const idSesionLocal =
        idxExistente >= 0 ? estado.sesiones[idxExistente].id : sesion.id || generarUuidV4();

      const sesionGuardada = {
        id: idSesionLocal,
        id_servidor: idxExistente >= 0 ? estado.sesiones[idxExistente].id_servidor : sesion.id_servidor || null,
        id_academia: sesion.id_academia,
        id_usuario: sesion.id_usuario,
        id_equipo: sesion.id_equipo,
        equipo_nombre: sesion.equipo_nombre || '',
        id_temporada: sesion.id_temporada || null,
        fecha: sesion.fecha,
        hora_inicio: sesion.hora_inicio || null,
        lugar: sesion.lugar || null,
        observaciones: sesion.observaciones || null,
        estado_sync: sesion.estado_sync || 'pendiente',
        ultimo_error: null,
        creado_en: idxExistente >= 0 ? estado.sesiones[idxExistente].creado_en : ahora,
        sincronizado_en: sesion.sincronizado_en || null,
      };

      const sesionesActualizadas =
        idxExistente >= 0
          ? estado.sesiones.map((s, i) => (i === idxExistente ? sesionGuardada : s))
          : [sesionGuardada, ...estado.sesiones];

      const registrosPreviosSesion = estado.registros.filter(
        (r) => r.id_sesion_local === idSesionLocal
      );
      const mapaIdsPrevios = new Map(
        registrosPreviosSesion.map((r) => [r.id_jugador, r.id])
      );

      const otrosRegistros = estado.registros.filter(
        (r) => r.id_sesion_local !== idSesionLocal
      );

      const nuevosRegistros = registros.map((reg) => ({
        id: mapaIdsPrevios.get(reg.id_jugador) || reg.id || generarUuidV4(),
        id_sesion_local: idSesionLocal,
        id_jugador: reg.id_jugador,
        nombre: reg.nombre || '',
        apellido: reg.apellido || '',
        dorsal: reg.dorsal || null,
        posicion: reg.posicion || null,
        estado_asistencia: reg.estado_asistencia,
        observaciones: reg.observaciones || null,
        actualizado_en: ahora,
      }));

      guardarEstadoWeb({
        ...estado,
        sesiones: sesionesActualizadas,
        registros: [...otrosRegistros, ...nuevosRegistros],
      });

      return { sesion: sesionGuardada, registros: nuevosRegistros };
    }

    const db = await obtenerDb();
    let idSesionLocal = sesion.id || generarUuidV4();
    let registrosGuardados = [];

    await db.withTransactionAsync(async () => {
      const existente = await db.getFirstAsync(
        `SELECT id, id_servidor, creado_en
         FROM sesiones_locales
         WHERE id_academia = ? AND id_equipo = ? AND fecha = ?
         LIMIT 1`,
        [sesion.id_academia, sesion.id_equipo, sesion.fecha]
      );

      if (existente?.id) {
        idSesionLocal = existente.id;
        await db.runAsync(
          `UPDATE sesiones_locales
           SET id_temporada = COALESCE(?, id_temporada),
               equipo_nombre = COALESCE(?, equipo_nombre),
               hora_inicio = ?,
               lugar = ?,
               observaciones = ?,
               estado_sync = ?,
               ultimo_error = NULL,
               sincronizado_en = COALESCE(?, sincronizado_en)
           WHERE id = ?`,
          [
            sesion.id_temporada || null,
            sesion.equipo_nombre || null,
            sesion.hora_inicio || null,
            sesion.lugar || null,
            sesion.observaciones || null,
            sesion.estado_sync || 'pendiente',
            sesion.sincronizado_en || null,
            idSesionLocal,
          ]
        );
      } else {
        await db.runAsync(
          `INSERT INTO sesiones_locales (
            id, id_servidor, id_academia, id_usuario, id_equipo, equipo_nombre,
            id_temporada, fecha, hora_inicio, lugar, observaciones,
            estado_sync, ultimo_error, creado_en, sincronizado_en
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
          [
            idSesionLocal,
            sesion.id_servidor || null,
            sesion.id_academia,
            sesion.id_usuario,
            sesion.id_equipo,
            sesion.equipo_nombre || null,
            sesion.id_temporada || null,
            sesion.fecha,
            sesion.hora_inicio || null,
            sesion.lugar || null,
            sesion.observaciones || null,
            sesion.estado_sync || 'pendiente',
            ahora,
            sesion.sincronizado_en || null,
          ]
        );
      }

      const previos = await db.getAllAsync(
        'SELECT id, id_jugador FROM registros_locales WHERE id_sesion_local = ?',
        [idSesionLocal]
      );
      const mapaPrevios = new Map((previos || []).map((p) => [p.id_jugador, p.id]));

      for (const reg of registros) {
        const idReg = mapaPrevios.get(reg.id_jugador) || reg.id || generarUuidV4();
        await db.runAsync(
          `INSERT INTO registros_locales (
            id, id_sesion_local, id_jugador, nombre, apellido, dorsal, posicion,
            estado_asistencia, observaciones, actualizado_en
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (id_sesion_local, id_jugador) DO UPDATE SET
            estado_asistencia = excluded.estado_asistencia,
            observaciones = excluded.observaciones,
            nombre = COALESCE(excluded.nombre, registros_locales.nombre),
            apellido = COALESCE(excluded.apellido, registros_locales.apellido),
            dorsal = COALESCE(excluded.dorsal, registros_locales.dorsal),
            posicion = COALESCE(excluded.posicion, registros_locales.posicion),
            actualizado_en = excluded.actualizado_en`,
          [
            idReg,
            idSesionLocal,
            reg.id_jugador,
            reg.nombre || null,
            reg.apellido || null,
            reg.dorsal || null,
            reg.posicion || null,
            reg.estado_asistencia,
            reg.observaciones || null,
            ahora,
          ]
        );

        registrosGuardados.push({
          ...reg,
          id: idReg,
          id_sesion_local: idSesionLocal,
        });
      }
    });

    const sesionFinal = await db.getFirstAsync(
      'SELECT * FROM sesiones_locales WHERE id = ? LIMIT 1',
      [idSesionLocal]
    );

    return { sesion: sesionFinal, registros: registrosGuardados };
  },

  async obtenerSesionLocalPorEquipoYFecha(idAcademia, idEquipo, fecha) {
    if (!idAcademia || !idEquipo || !fecha) {
      return null;
    }

    if (esWeb()) {
      const estado = leerEstadoWeb();
      const sesion = estado.sesiones.find(
        (s) => s.id_academia === idAcademia && s.id_equipo === idEquipo && s.fecha === fecha
      );
      if (!sesion) {
        return null;
      }
      const registros = estado.registros.filter((r) => r.id_sesion_local === sesion.id);
      return { sesion, registros };
    }

    const db = await obtenerDb();
    const sesion = await db.getFirstAsync(
      `SELECT * FROM sesiones_locales
       WHERE id_academia = ? AND id_equipo = ? AND fecha = ?
       LIMIT 1`,
      [idAcademia, idEquipo, fecha]
    );

    if (!sesion) {
      return null;
    }

    const registros = await db.getAllAsync(
      `SELECT * FROM registros_locales
       WHERE id_sesion_local = ?
       ORDER BY apellido ASC, nombre ASC`,
      [sesion.id]
    );

    return { sesion, registros: registros || [] };
  },

  async obtenerSesionesPendientes(idAcademia, idUsuario) {
    if (!idAcademia || !idUsuario) {
      return [];
    }

    if (esWeb()) {
      const estado = leerEstadoWeb();
      const pendientes = estado.sesiones.filter(
        (s) =>
          s.id_academia === idAcademia &&
          s.id_usuario === idUsuario &&
          (s.estado_sync === 'pendiente' || s.estado_sync === 'error')
      );
      return pendientes.map((s) => ({
        ...s,
        registros: estado.registros.filter((r) => r.id_sesion_local === s.id),
      }));
    }

    const db = await obtenerDb();
    const sesiones = await db.getAllAsync(
      `SELECT * FROM sesiones_locales
       WHERE id_academia = ?
         AND id_usuario = ?
         AND estado_sync IN ('pendiente', 'error')
       ORDER BY fecha ASC, creado_en ASC`,
      [idAcademia, idUsuario]
    );

    const resultado = [];
    for (const s of sesiones || []) {
      const registros = await db.getAllAsync(
        'SELECT * FROM registros_locales WHERE id_sesion_local = ?',
        [s.id]
      );
      resultado.push({ ...s, registros: registros || [] });
    }

    return resultado;
  },

  async listarSesionesLocales(idAcademia, idUsuario, { idEquipo = null } = {}) {
    if (!idAcademia || !idUsuario) {
      return [];
    }

    if (esWeb()) {
      const estado = leerEstadoWeb();
      return estado.sesiones
        .filter(
          (s) =>
            s.id_academia === idAcademia &&
            s.id_usuario === idUsuario &&
            (!idEquipo || s.id_equipo === idEquipo)
        )
        .map((s) => {
          const regs = estado.registros.filter((r) => r.id_sesion_local === s.id);
          return {
            ...s,
            total_registros: regs.length,
            total_asistio: regs.filter((r) => r.estado_asistencia === 'asistio').length,
            total_no_asistio: regs.filter((r) => r.estado_asistencia === 'no_asistio').length,
            total_justificado: regs.filter((r) => r.estado_asistencia === 'justificado').length,
            registros: regs,
          };
        })
        .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
    }

    const db = await obtenerDb();
    const params = [idAcademia, idUsuario];
    let whereExtra = '';
    if (idEquipo) {
      whereExtra = ' AND sl.id_equipo = ?';
      params.push(idEquipo);
    }

    const filas = await db.getAllAsync(
      `SELECT sl.*,
              COUNT(rl.id) AS total_registros,
              SUM(CASE WHEN rl.estado_asistencia = 'asistio' THEN 1 ELSE 0 END) AS total_asistio,
              SUM(CASE WHEN rl.estado_asistencia = 'no_asistio' THEN 1 ELSE 0 END) AS total_no_asistio,
              SUM(CASE WHEN rl.estado_asistencia = 'justificado' THEN 1 ELSE 0 END) AS total_justificado
       FROM sesiones_locales sl
       LEFT JOIN registros_locales rl ON rl.id_sesion_local = sl.id
       WHERE sl.id_academia = ? AND sl.id_usuario = ?${whereExtra}
       GROUP BY sl.id
       ORDER BY sl.fecha DESC, sl.creado_en DESC`,
      params
    );

    return (filas || []).map((f) => ({
      ...f,
      total_registros: Number(f.total_registros || 0),
      total_asistio: Number(f.total_asistio || 0),
      total_no_asistio: Number(f.total_no_asistio || 0),
      total_justificado: Number(f.total_justificado || 0),
    }));
  },

  async marcarSesionesSincronizadas(sesionesOk) {
    if (!Array.isArray(sesionesOk) || sesionesOk.length === 0) {
      return;
    }

    if (esWeb()) {
      const estado = leerEstadoWeb();
      const mapa = new Map(sesionesOk.map((item) => [item.id_cliente, item]));
      const sesiones = estado.sesiones.map((s) => {
        const res = mapa.get(s.id);
        if (!res) {
          return s;
        }
        return {
          ...s,
          id_servidor: res.id_servidor || s.id,
          estado_sync: 'sincronizado',
          ultimo_error: null,
          sincronizado_en: res.sincronizado_en || new Date().toISOString(),
        };
      });
      guardarEstadoWeb({ ...estado, sesiones });
      return;
    }

    const db = await obtenerDb();
    await db.withTransactionAsync(async () => {
      for (const item of sesionesOk) {
        await db.runAsync(
          `UPDATE sesiones_locales
           SET id_servidor = ?,
               estado_sync = 'sincronizado',
               ultimo_error = NULL,
               sincronizado_en = ?
           WHERE id = ?`,
          [
            item.id_servidor || item.id_cliente,
            item.sincronizado_en || new Date().toISOString(),
            item.id_cliente,
          ]
        );
      }
    });
  },

  async marcarErroresSincronizacion(errores) {
    if (!Array.isArray(errores) || errores.length === 0) {
      return;
    }

    if (esWeb()) {
      const estado = leerEstadoWeb();
      const mapa = new Map(errores.map((item) => [item.id_cliente, item]));
      const sesiones = estado.sesiones.map((s) => {
        const err = mapa.get(s.id);
        if (!err) {
          return s;
        }
        return {
          ...s,
          estado_sync: 'error',
          ultimo_error: err.mensaje || 'Error al sincronizar con el servidor.',
        };
      });
      guardarEstadoWeb({ ...estado, sesiones });
      return;
    }

    const db = await obtenerDb();
    await db.withTransactionAsync(async () => {
      for (const err of errores) {
        await db.runAsync(
          `UPDATE sesiones_locales
           SET estado_sync = 'error',
               ultimo_error = ?
           WHERE id = ?`,
          [err.mensaje || 'Error al sincronizar con el servidor.', err.id_cliente]
        );
      }
    });
  },

  async contarPendientes(idAcademia, idUsuario) {
    if (!idAcademia || !idUsuario) {
      return 0;
    }

    if (esWeb()) {
      const estado = leerEstadoWeb();
      return estado.sesiones.filter(
        (s) =>
          s.id_academia === idAcademia &&
          s.id_usuario === idUsuario &&
          (s.estado_sync === 'pendiente' || s.estado_sync === 'error')
      ).length;
    }

    const db = await obtenerDb();
    const fila = await db.getFirstAsync(
      `SELECT COUNT(*) AS total
       FROM sesiones_locales
       WHERE id_academia = ?
         AND id_usuario = ?
         AND estado_sync IN ('pendiente', 'error')`,
      [idAcademia, idUsuario]
    );
    return Number(fila?.total || 0);
  },
};

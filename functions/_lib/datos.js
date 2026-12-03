// Carga de datos desde D1 para los cálculos
import { all, first } from "./util.js";
import { CONFIG_BASE, indexar } from "./logica.js";

export async function cargarConfig(db) {
  const filas = await all(db, "SELECT clave, valor FROM configuracion");
  const cfg = structuredClone(CONFIG_BASE);
  for (const f of filas) { try { cfg[f.clave] = JSON.parse(f.valor); } catch {} }
  cfg.metas = { ...CONFIG_BASE.metas, ...(cfg.metas || {}) };
  cfg.puntos = { ...CONFIG_BASE.puntos, ...(cfg.puntos || {}) };
  return cfg;
}

export async function semestreActual(db) {
  return (await first(db, "SELECT * FROM semestres WHERE abierto = 1 ORDER BY inicio DESC LIMIT 1"))
    || (await first(db, "SELECT * FROM semestres ORDER BY inicio DESC LIMIT 1"))
    || { id: 0, nombre: "Sin semestre", inicio: new Date().toISOString(), fin: new Date().toISOString(), abierto: 0 };
}

/** Todo lo necesario para estados y porcentajes. Pocas consultas en lote. */
export async function cargarTodo(env) {
  const db = env.DB;
  const semestre = await semestreActual(db);
  const [config, divisiones, miembros, md, actividades, asistencia] = await Promise.all([
    cargarConfig(db),
    all(db, "SELECT * FROM divisiones WHERE activa = 1 ORDER BY orden, nombre"),
    all(db, "SELECT id, tipo, nombre, gamertag, cif, email, carrera, categoria, discord, fecha_ingreso, baja_fecha, baja_motivo, anonimizado, telefono_cif, cedula_cif, edad, sexo FROM miembros"),
    all(db, "SELECT * FROM miembro_division"),
    all(db, "SELECT * FROM actividades WHERE semestre_id = ?", semestre.id),
    all(db, "SELECT x.actividad_id, x.miembro_id, x.via FROM asistencia x JOIN actividades a ON a.id = x.actividad_id WHERE a.semestre_id = ?", semestre.id),
  ]);
  return indexar({ config, semestre, divisiones, miembros, md, actividades, asistencia });
}

export async function cargarExtras(env) {
  const db = env.DB;
  const [seguimientos, bienvenida, consultas, respuestas30, respuestasSem] = await Promise.all([
    all(db, "SELECT * FROM seguimientos"),
    all(db, "SELECT * FROM bienvenida"),
    all(db, "SELECT * FROM consultas"),
    all(db, "SELECT r.* FROM encuesta_respuestas r JOIN encuestas e ON e.id = r.encuesta_id WHERE e.tipo = '30dias'"),
    all(db, "SELECT r.* FROM encuesta_respuestas r JOIN encuestas e ON e.id = r.encuesta_id WHERE e.tipo = 'semestral'"),
  ]);
  return { seguimientos, bienvenida, consultas, respuestas30, respuestasSem };
}

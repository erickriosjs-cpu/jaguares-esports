// Reglas del club: estados automáticos, participación, bienvenida e indicadores.
// Funciones puras: reciben los datos ya cargados y devuelven resultados calculados.
import { DIA } from "./util.js";

export const CONFIG_BASE = {
  puntos: { discord: 1, presencial: 3, evento: 3, torneo: 2 },
  encuentros: ["presencial", "evento"],          // cuentan para "dos encuentros seguidos"
  inactivo_encuentros: 2,
  desvinculado_dias: 30,
  nuevo_dias: 30,
  induccion_sesiones: 4,
  meta_convalidacion: 80,
  plazo_m5_dias: 7,
  baja_conservar_dias: 365,
  metas: {
    induccion: 90, cobertura: 100, respuesta_h: 24, reactivacion: 20, desconexion: 45,
    nula: 20, claridad: 4, csat: 4, nps: 40, reconocimiento: 3.2, trazabilidad: 20,
  },
};

export const ESTADOS = {
  nuevo: "Nuevo", activo: "Activo", inactivo: "Inactivo", desvinculado: "Desvinculado", baja: "Baja",
};
export const TIPOS = { discord: "Entrenamiento en Discord", presencial: "Práctica presencial", evento: "Evento", torneo: "Torneo" };
export const CATEGORIAS = { casual: "Club casual", amateur: "Club amateur", tier2: "Elite Tier 2", tier1: "Elite Tier 1" };

const t = (d) => new Date(d).getTime();

/**
 * Indexa los datos para calcular rápido.
 * datos = { config, semestre, miembros, md (miembro_division), actividades, asistencia }
 */
export function indexar(datos) {
  const asis = new Map(); // miembro -> Set(actividad)
  for (const a of datos.asistencia) {
    if (!asis.has(a.miembro_id)) asis.set(a.miembro_id, new Set());
    asis.get(a.miembro_id).add(a.actividad_id);
  }
  const divsDe = new Map(); // miembro -> [{division_id, desde}]
  for (const r of datos.md) {
    if (!divsDe.has(r.miembro_id)) divsDe.set(r.miembro_id, []);
    divsDe.get(r.miembro_id).push(r);
  }
  const actsDiv = new Map(); // division -> actividades ordenadas
  for (const a of [...datos.actividades].sort((x, y) => t(x.fecha) - t(y.fecha))) {
    if (!actsDiv.has(a.division_id)) actsDiv.set(a.division_id, []);
    actsDiv.get(a.division_id).push(a);
  }
  return { ...datos, asis, divsDe, actsDiv };
}

/** Actividades que le corresponden a un miembro (de sus divisiones, desde su ingreso, ya ocurridas). */
function actividadesDe(ix, m, ahora, divisionId = null) {
  const out = [];
  for (const md of ix.divsDe.get(m.id) || []) {
    if (divisionId && md.division_id !== divisionId) continue;
    const desde = Math.max(t(m.fecha_ingreso), t(md.desde), t(ix.semestre.inicio));
    for (const a of ix.actsDiv.get(md.division_id) || []) {
      const ta = t(a.fecha);
      // Una sesión cuenta cuando el capitán pasó lista (cerrada) o, si lo olvidó, al día siguiente
      if (ta >= desde - DIA / 2 && ta <= ahora && (a.cerrada || ta < ahora - DIA)) out.push(a);
    }
  }
  return out.sort((x, y) => t(x.fecha) - t(y.fecha));
}

/** Estado automático (módulo 5) */
export function estadoDe(ix, m, ahora = Date.now()) {
  const cfg = ix.config;
  if (m.baja_fecha) return { estado: "baja", faltas_seguidas: 0, dias_sin_asistir: null, ultima: null, asistidas: 0 };
  const acts = actividadesDe(ix, m, ahora);
  const set = ix.asis.get(m.id) || new Set();
  let ultima = null, asistidas = 0;
  for (const a of acts) if (set.has(a.id)) { asistidas++; ultima = a.fecha; }
  let faltas = 0;
  for (let i = acts.length - 1; i >= 0; i--) {
    const a = acts[i];
    if (set.has(a.id)) break;
    if (cfg.encuentros.includes(a.tipo)) faltas++;
  }
  const ref = ultima ? t(ultima) : t(m.fecha_ingreso);
  const dias = Math.floor((ahora - ref) / DIA);
  let estado;
  if (dias > cfg.desvinculado_dias) estado = "desvinculado";
  else if (faltas >= cfg.inactivo_encuentros) estado = "inactivo";
  else if (ahora - t(m.fecha_ingreso) <= cfg.nuevo_dias * DIA && asistidas < cfg.induccion_sesiones) estado = "nuevo";
  else estado = "activo";
  return { estado, faltas_seguidas: faltas, dias_sin_asistir: dias, ultima, asistidas };
}

/** Porcentaje de participación por puntos: lo obtenido sobre lo posible en sus divisiones durante el semestre. */
export function participacion(ix, m, ahora = Date.now(), divisionId = null) {
  const p = ix.config.puntos;
  const set = ix.asis.get(m.id) || new Set();
  let posible = 0, obtenido = 0;
  for (const a of actividadesDe(ix, m, ahora, divisionId)) {
    const pts = p[a.tipo] ?? 0;
    const opcional = a.tipo === "torneo";      // los torneos suman como apoyo, no se exigen
    if (!opcional) posible += pts;
    if (set.has(a.id)) obtenido += pts;
  }
  const pct = posible ? Math.min(100, Math.round((obtenido / posible) * 1000) / 10) : 0;
  return { posible, obtenido, pct };
}

export function convalidacion(ix, m, part) {
  if (m.tipo !== "uam") return { aplica: false, texto: "No aplica a miembros externos" };
  const meta = ix.config.meta_convalidacion;
  if (part.pct >= meta) return { aplica: true, alcanza: true, texto: `Alcanza el ${meta}%` };
  return { aplica: true, alcanza: false, texto: ix.semestre.abierto ? `En curso: le falta ${Math.round((meta - part.pct) * 10) / 10} puntos porcentuales` : `No alcanzó el ${meta}%` };
}

/** Historial sesión por sesión */
export function historial(ix, m, ahora = Date.now()) {
  const set = ix.asis.get(m.id) || new Set();
  return actividadesDe(ix, m, ahora).reverse().map((a) => ({
    id: a.id, fecha: a.fecha, titulo: a.titulo, tipo: a.tipo, division_id: a.division_id,
    asistio: set.has(a.id), puntos: set.has(a.id) ? ix.config.puntos[a.tipo] ?? 0 : 0,
    opcional: a.tipo === "torneo",
  }));
}

/** Checklist de bienvenida (módulo 10) */
export function bienvenidaDe(ix, m, b, ahora = Date.now()) {
  const est = estadoDe(ix, m, ahora);
  const m1 = !!(b?.m1_at && t(b.m1_at) - t(m.fecha_ingreso) <= 2 * DIA);
  const items = [
    { clave: "m1", texto: "M1 enviado en 48 horas", ok: m1, fecha: b?.m1_at || null },
    { clave: "presentacion", texto: "Se presentó en el grupo", ok: !!b?.presentacion },
    { clave: "companero", texto: "Tiene compañero de referencia", ok: !!b?.companero_id },
    { clave: "primera", texto: "Asistió a su primera sesión", ok: est.asistidas >= 1 },
    { clave: "segunda", texto: "Asistió a su segunda sesión", ok: est.asistidas >= 2 },
    { clave: "induccion", texto: `Inducción completa (sesión ${ix.config.induccion_sesiones})`, ok: est.asistidas >= ix.config.induccion_sesiones },
  ];
  return { items, completa: items.every((i) => i.ok), avance: items.filter((i) => i.ok).length };
}

const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);
const prom = (arr) => (arr.length ? Math.round((arr.reduce((s, x) => s + x, 0) / arr.length) * 100) / 100 : null);

/**
 * Indicadores de la tesis (sección 6). extra = { seguimientos, bienvenida, consultas, respuestas30, respuestasSem }
 * divisionId opcional para el dashboard por división.
 */
export function indicadores(ix, extra, ahora = Date.now(), divisionId = null) {
  const cfg = ix.config, metas = cfg.metas;
  const enDiv = (m) => !divisionId || (ix.divsDe.get(m.id) || []).some((d) => d.division_id === divisionId);
  const miembros = ix.miembros.filter(enDiv).filter((m) => !m.anonimizado);
  const estados = {};
  for (const k of Object.keys(ESTADOS)) estados[k] = 0;
  const calc = miembros.map((m) => ({ m, e: estadoDe(ix, m, ahora), p: participacion(ix, m, ahora, divisionId) }));
  for (const c of calc) estados[c.e.estado]++;

  // Tasa de inducción: miembros que ingresaron este semestre hace al menos 4 semanas
  const bmap = new Map(extra.bienvenida.map((b) => [b.miembro_id, b]));
  const cohorte = miembros.filter((m) => t(m.fecha_ingreso) >= t(ix.semestre.inicio) && ahora - t(m.fecha_ingreso) >= 28 * DIA && !m.baja_fecha);
  const induc = cohorte.filter((m) => bienvenidaDe(ix, m, bmap.get(m.id), ahora).completa).length;

  // Cobertura de seguimiento: inactivos contactados dentro del plazo de 7 días
  const segs = extra.seguimientos.filter((s) => !divisionId || s.division_id === divisionId);
  const vencibles = segs.filter((s) => s.contactado_at || ahora - t(s.detectado_at) > cfg.plazo_m5_dias * DIA);
  const aTiempo = vencibles.filter((s) => s.contactado_at && t(s.contactado_at) - t(s.detectado_at) <= cfg.plazo_m5_dias * DIA).length;

  // Tiempo de respuesta de consultas
  const cons = extra.consultas.filter((c) => (!divisionId || c.division_id === divisionId) && c.respondida_at);
  const horas = cons.map((c) => (t(c.respondida_at) - t(c.recibida_at)) / 3600000).sort((a, b) => a - b);
  const mediana = horas.length ? Math.round(horas[Math.floor(horas.length / 2)] * 10) / 10 : null;

  // Asistencia promedio por encuentro
  const acts = [...(divisionId ? ix.actsDiv.get(divisionId) || [] : ix.actividades)].filter((a) => cfg.encuentros.includes(a.tipo) && t(a.fecha) <= ahora);
  const porAct = new Map();
  for (const a of ix.asistencia) porAct.set(a.actividad_id, (porAct.get(a.actividad_id) || 0) + 1);
  const asisProm = acts.length ? Math.round((acts.reduce((s, a) => s + (porAct.get(a.id) || 0), 0) / acts.length) * 10) / 10 : null;

  // Reactivación
  const contactados = segs.filter((s) => s.contactado_at);
  const volvieron = contactados.filter((s) => s.volvio === 1).length;

  // Desconexión y participación nula
  const total = miembros.length;
  const desconectados = estados.desvinculado + estados.baja;
  const nula = calc.filter((c) => c.e.asistidas === 0 && ahora - t(c.m.fecha_ingreso) > 14 * DIA).length;

  // Encuestas
  const r30 = extra.respuestas30.filter((r) => !divisionId || r.division_id === divisionId).map((r) => JSON.parse(r.respuestas));
  const rs = extra.respuestasSem.filter((r) => !divisionId || r.division_id === divisionId).map((r) => JSON.parse(r.respuestas));
  const claridad = prom(r30.map((r) => r.claridad).filter(Number.isFinite));
  const csat = prom(rs.map((r) => r.csat).filter(Number.isFinite));
  const npsV = rs.map((r) => r.nps).filter(Number.isFinite);
  const nps = npsV.length ? Math.round(pct(npsV.filter((x) => x >= 9).length, npsV.length) - pct(npsV.filter((x) => x <= 6).length, npsV.length)) : null;
  const recon = prom(rs.map((r) => r.reconocimiento).filter(Number.isFinite));
  const trazV = rs.map((r) => r.sabe_donde_consultar).filter((x) => typeof x === "boolean");
  const traz = trazV.length ? pct(trazV.filter((x) => !x).length, trazV.length) : null;

  const discord = pct(miembros.filter((m) => m.discord && !m.baja_fecha).length, miembros.filter((m) => !m.baja_fecha).length);

  const ind = (clave, nombre, valor, meta, sentido, unidad, fuente, frecuencia, lectura, n) => ({
    clave, nombre, valor, meta, sentido, unidad, fuente, frecuencia, lectura, n,
    cumple: valor == null || meta == null ? null : sentido === ">=" ? valor >= meta : valor <= meta,
  });

  return {
    total, estados,
    participacion_promedio: ((v) => (v == null ? null : Math.round(v * 10) / 10))(prom(calc.filter((c) => !c.m.baja_fecha).map((c) => c.p.pct))),
    alcanzan_80: calc.filter((c) => c.m.tipo === "uam" && !c.m.baja_fecha && c.p.pct >= cfg.meta_convalidacion).length,
    uam: calc.filter((c) => c.m.tipo === "uam" && !c.m.baja_fecha).length,
    indicadores: [
      ind("induccion", "Tasa de inducción", pct(induc, cohorte.length), metas.induccion, ">=", "%", "Checklist de bienvenida", "Mensual", "Inmediata", cohorte.length),
      ind("cobertura", "Cobertura de seguimiento", pct(aTiempo, vencibles.length), metas.cobertura, ">=", "%", "Bandeja de seguimiento", "Semanal", "Inmediata", vencibles.length),
      ind("respuesta", "Tiempo de respuesta (mediana)", mediana, metas.respuesta_h, "<=", "h", "Módulo de consultas", "Mensual", "Inmediata", cons.length),
      ind("asistencia", "Asistencia promedio por encuentro", asisProm, null, null, "personas", "Asistencia por sesión", "Por encuentro", "Inmediata", acts.length),
      ind("reactivacion", "Tasa de reactivación", pct(volvieron, contactados.length), metas.reactivacion, ">=", "%", "Seguimiento y asistencia posterior", "Mensual", "Semestral", contactados.length),
      ind("desconexion", "Tasa de desconexión", pct(desconectados, total), metas.desconexion, "<=", "%", "Estados automáticos", "Semestral", "Semestral", total),
      ind("nula", "Participación nula", pct(nula, total), metas.nula, "<=", "%", "Asistencia", "Semestral", "Semestral", total),
      ind("claridad", "Claridad inicial", claridad, metas.claridad, ">=", "/ 5", "Encuesta a los 30 días", "Por cohorte", "Semestral", r30.length),
      ind("csat", "CSAT", csat, metas.csat, ">=", "/ 5", "Encuesta semestral", "Semestral", "Semestral", rs.length),
      ind("nps", "NPS", nps, metas.nps, ">=", "", "Encuesta semestral", "Semestral", "Semestral", rs.length),
      ind("reconocimiento", "Reconocimiento", recon, metas.reconocimiento, ">=", "/ 5", "Encuesta semestral", "Semestral", "Semestral", rs.length),
      ind("trazabilidad", "No sabe dónde consultar su avance", traz, metas.trazabilidad, "<=", "%", "Encuesta semestral", "Semestral", "Semestral", rs.length),
      ind("discord", "Adopción de Discord", discord, null, null, "%", "Cuentas de Discord vinculadas", "Semestral", "Línea base I semestre 2027", total),
    ],
  };
}

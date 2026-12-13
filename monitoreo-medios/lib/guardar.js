import { generarInforme } from './informe.js';

export async function obtenerConfig(db, clave) {
  const r = await db.prepare('SELECT valor FROM config WHERE clave = ?').bind(clave).first();
  return r ? r.valor : null;
}

// Turno según la hora de Nicaragua (UTC-6): antes de las 12:00 matutino, después vespertino.
export function turnoPorHora(ahora = new Date()) {
  return ((ahora.getUTCHours() + 18) % 24) < 12 ? 'matutino' : 'vespertino';
}

// Genera el informe del turno, lo guarda (reemplaza el mismo turno del día) y avisa.
export async function generarYGuardar(env, { turno, avisar = true, guardar = true, ahora = new Date() } = {}) {
  turno = turno || turnoPorHora(ahora);
  let excluir = [];
  const desdeVespertino = (await obtenerConfig(env.DB, 'matutino_desde')) === 'vespertino';
  if (turno === 'matutino' && desdeVespertino) {
    // No repetir lo que ya salió en el vespertino de ayer.
    const ayer = new Date(ahora.getTime() - 30 * 3600 * 1000).toISOString().slice(0, 10);
    const pm = await env.DB.prepare('SELECT datos FROM reportes WHERE id = ?').bind(`${ayer}-vespertino`).first();
    if (pm) { try { excluir = JSON.parse(pm.datos).noticias.map(n => n.titulo); } catch {} }
  }
  if (turno === 'vespertino') {
    // No repetir lo que ya salió en el matutino del mismo día.
    const fechaNi = new Date(ahora.getTime() - 6 * 3600 * 1000).toISOString().slice(0, 10);
    const am = await env.DB.prepare('SELECT datos FROM reportes WHERE id = ?').bind(`${fechaNi}-matutino`).first();
    if (am) { try { excluir = JSON.parse(am.datos).noticias.map(n => n.titulo); } catch {} }
  }
  const inf = await generarInforme(ahora, turno, excluir, { matutinoDesdeVespertino: desdeVespertino });
  if (guardar) await env.DB.prepare('INSERT OR REPLACE INTO reportes (id, fecha, turno, texto, datos, creado) VALUES (?, ?, ?, ?, ?, datetime(\'now\'))')
    .bind(`${inf.fecha}-${inf.turno}`, inf.fecha, inf.turno, inf.texto, JSON.stringify({ noticias: inf.noticias, estado: inf.estado }))
    .run();
  const aviso = avisar && guardar ? await enviarAviso(env, inf) : 'no solicitado';
  return { ...inf, aviso };
}

async function enviarAviso(env, inf) {
  const tema = await obtenerConfig(env.DB, 'ntfy_tema');
  if (!tema) return 'sin configurar';
  const pagina = (await obtenerConfig(env.DB, 'url_pagina')) || 'https://monitoreo-medios.pages.dev/';
  const [a, m, d] = inf.fecha.split('-');
  const r = await fetch(`https://ntfy.sh/${encodeURIComponent(tema)}`, {
    method: 'POST',
    headers: { Title: `Resumen ${inf.turno} listo`, Click: `${pagina}?id=${inf.fecha}-${inf.turno}`, Priority: 'high' },
    body: `El resumen ${inf.turno} del ${Number(d)}/${Number(m)}/${a} ya está listo con ${inf.total} noticias. Toca para abrirlo y copiarlo.`,
  });
  return r.ok ? 'enviado' : `error ${r.status}`;
}

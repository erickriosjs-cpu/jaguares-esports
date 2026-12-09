import { generarInforme } from './informe.js';

export async function obtenerConfig(db, clave) {
  const r = await db.prepare('SELECT valor FROM config WHERE clave = ?').bind(clave).first();
  return r ? r.valor : null;
}

// Genera el informe del día, lo guarda (reemplaza el del mismo día) y avisa.
export async function generarYGuardar(env, { avisar = true } = {}) {
  const inf = await generarInforme(new Date());
  await env.DB.prepare('INSERT OR REPLACE INTO informes (fecha, texto, datos, creado) VALUES (?, ?, ?, datetime(\'now\'))')
    .bind(inf.fecha, inf.texto, JSON.stringify({ noticias: inf.noticias, estado: inf.estado }))
    .run();
  let aviso = 'sin configurar';
  if (avisar) aviso = await enviarAviso(env, inf);
  return { ...inf, aviso };
}

async function enviarAviso(env, inf) {
  const tema = await obtenerConfig(env.DB, 'ntfy_tema');
  if (!tema) return 'sin configurar';
  const pagina = (await obtenerConfig(env.DB, 'url_pagina')) || 'https://monitoreo-medios.pages.dev/';
  const [a, m, d] = inf.fecha.split('-');
  const r = await fetch(`https://ntfy.sh/${encodeURIComponent(tema)}`, {
    method: 'POST',
    headers: { Title: 'Informe de noticias listo', Click: pagina, Priority: 'high' },
    body: `El informe del ${Number(d)}/${Number(m)}/${a} ya está listo con ${inf.total} noticias. Toca para abrirlo y copiarlo.`,
  });
  return r.ok ? 'enviado' : `error ${r.status}`;
}

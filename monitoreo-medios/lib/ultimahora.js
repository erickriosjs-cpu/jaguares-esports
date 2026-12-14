// Alertas de última hora: cada 10 minutos revisa los medios y avisa por ntfy de cada nota nueva.
import { FUENTES, leerFuente, esPolitica, esOpinion, parecidas, recortar, RUIDO } from './informe.js';
import { obtenerConfig } from './guardar.js';

const MAX_AVISOS_POR_RONDA = 6;
const RE_EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}‍️]/gu;

// Enlace limpio para abrir en el celular: sin parámetros de rastreo y con el dominio principal de RT.
export function enlaceAbrir(link) {
  try {
    const u = new URL(link);
    if (u.hostname === 'actualidad-rt.com' || u.hostname === 'www.actualidad-rt.com') u.hostname = 'actualidad.rt.com';
    for (const k of [...u.searchParams.keys()]) if (/^utm_/i.test(k)) u.searchParams.delete(k);
    return u.toString();
  } catch { return link; }
}

export async function revisarUltimaHora(env) {
  const db = env.DB;
  const modo = (await obtenerConfig(db, 'ultima_modo')) || 'politica'; // politica | todas | nicaragua
  let tema = await obtenerConfig(db, 'ntfy_tema_ultima');
  if (!tema) {
    tema = 'ultima-hora-' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    await db.prepare("INSERT OR IGNORE INTO config (clave, valor) VALUES ('ntfy_tema_ultima', ?)").bind(tema).run();
  }
  const fuentes = FUENTES.filter(f => f.id !== 'papa' && (modo !== 'nicaragua' || ['laprensa', 'confidencial'].includes(f.id)));
  const resultados = await Promise.all(fuentes.map(leerFuente));

  // Últimos titulares avisados (para no repetir la misma noticia de otro medio).
  const { results: recientes } = await db.prepare(
    "SELECT titulo FROM vistos WHERE notificado = 1 AND creado >= datetime('now', '-12 hours')").all();
  const avisados = recientes.map(r => r.titulo);

  const nuevas = [];
  const inserts = [];
  const resumen = [];
  for (let i = 0; i < fuentes.length; i++) {
    const f = fuentes[i], items = resultados[i].items.slice(0, 25);
    if (!items.length) { resumen.push({ fuente: f.nombre, error: resultados[i].errores }); continue; }
    const links = items.map(it => it.link);
    const ph = links.map(() => '?').join(',');
    const { results: ya } = await db.prepare(`SELECT link FROM vistos WHERE link IN (${ph})`).bind(...links).all();
    const vistosSet = new Set(ya.map(r => r.link));
    const primeraVez = !(await db.prepare('SELECT 1 FROM vistos WHERE fuente = ? LIMIT 1').bind(f.nombre).first());
    let n = 0;
    for (const it of items) {
      if (!it.link || vistosSet.has(it.link)) continue;
      n++;
      const pasa = !primeraVez && it.titulo
        && !(f.excluir && f.excluir.test(it.link)) && !RUIDO.test(it.titulo) && !esOpinion(it)
        && (modo === 'todas' || esPolitica(it));
      inserts.push({ link: it.link, fuente: f.nombre, titulo: it.titulo, pasa, it });
    }
    resumen.push({ fuente: f.nombre, nuevas: n, primeraVez });
  }
  // Más antiguas primero; máximo por ronda (el resto queda como visto sin aviso).
  for (const x of inserts.filter(x => x.pasa).reverse()) {
    if (nuevas.length >= MAX_AVISOS_POR_RONDA) break;
    if ([...avisados, ...nuevas.map(n => n.titulo)].some(t => parecidas(t, x.titulo))) continue;
    nuevas.push(x);
  }
  const avisadosSet = new Set(nuevas.map(n => n.link));
  if (inserts.length) {
    await db.batch(inserts.map(x => db.prepare(
      'INSERT OR IGNORE INTO vistos (link, fuente, titulo, notificado) VALUES (?, ?, ?, ?)')
      .bind(x.link, x.fuente, x.titulo, avisadosSet.has(x.link) ? 1 : 0)));
  }
  let enviados = 0;
  for (const x of nuevas) {
    const cuerpo = (x.titulo + (x.it.bajada ? '\n' + recortar(x.it.bajada, 220) : '')).replace(RE_EMOJI, '');
    const r = await fetch(`https://ntfy.sh/${encodeURIComponent(tema)}`, {
      method: 'POST',
      headers: {
        Title: `Ultima hora - ${x.fuente}`,
        Click: enlaceAbrir(x.link),
        Actions: `view, Abrir nota, ${enlaceAbrir(x.link)}`,
        Priority: 'default',
      },
      body: cuerpo,
    });
    if (r.ok) enviados++;
  }
  // Limpieza: se guardan 10 días.
  await db.prepare("DELETE FROM vistos WHERE creado < datetime('now', '-10 days')").run();
  return { modo, enviados, resumen };
}

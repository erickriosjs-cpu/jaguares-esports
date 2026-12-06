// Contador de visitas y panel privado del Novenario a La Purísima (Cloudflare Pages Functions + D1).
// No guarda IP ni datos personales: solo conteos por día, un identificador aleatorio del navegador y el país.

const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS conteo (dia TEXT NOT NULL, tipo TEXT NOT NULL, clave TEXT NOT NULL DEFAULT '', n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (dia, tipo, clave))`,
  `CREATE TABLE IF NOT EXISTS visitante (dia TEXT NOT NULL, vid TEXT NOT NULL, PRIMARY KEY (dia, vid))`,
  `CREATE TABLE IF NOT EXISTS ajuste (k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sesion (token TEXT PRIMARY KEY, vence INTEGER NOT NULL)`,
];
let listo = false;
async function preparar(db) {
  if (listo) return;
  await db.batch(ESQUEMA.map((s) => db.prepare(s)));
  listo = true;
}

const TIPOS = new Set(['visita', 'canto', 'acordes', 'pdf']);
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

// Fecha de Nicaragua (UTC-6, sin horario de verano)
function diaNi(ms = Date.now()) {
  return new Date(ms - 6 * 3600e3).toISOString().slice(0, 10);
}

function hex(buf) { return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join(''); }
function azar(n = 32) { return hex(crypto.getRandomValues(new Uint8Array(n))); }
async function derivar(clave, sal) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sal), iterations: 20000 }, k, 256);
  return hex(bits);
}
function igual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function leerJSON(req) { try { return JSON.parse(await req.text()); } catch { return {}; } }

async function autorizado(req, db) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!/^[a-f0-9]{64}$/.test(t)) return false;
  const r = await db.prepare('SELECT vence FROM sesion WHERE token = ?').bind(t).first();
  return !!r && r.vence > Date.now();
}

export async function onRequest({ request, env, params }) {
  const db = env.DB;
  if (!db) return json({ error: 'Falta la base de datos' }, 500);
  await preparar(db);
  const ruta = (params.ruta || []).join('/');
  const m = request.method;

  // --- Registrar un evento (público) ---
  if (ruta === 'v' && m === 'POST') {
    const b = await leerJSON(request);
    const tipo = String(b.t || '');
    if (!TIPOS.has(tipo)) return new Response(null, { status: 204 });
    const clave = tipo === 'visita' || tipo === 'pdf' ? '' : String(b.c || '').slice(0, 60).replace(/[^a-z0-9-]/g, '');
    const dia = diaNi();
    const st = [db.prepare('INSERT INTO conteo (dia, tipo, clave, n) VALUES (?, ?, ?, 1) ON CONFLICT (dia, tipo, clave) DO UPDATE SET n = n + 1').bind(dia, tipo, clave)];
    if (tipo === 'visita') {
      const pais = String((request.cf && request.cf.country) || 'XX').slice(0, 2).toUpperCase();
      st.push(db.prepare("INSERT INTO conteo (dia, tipo, clave, n) VALUES (?, 'pais', ?, 1) ON CONFLICT (dia, tipo, clave) DO UPDATE SET n = n + 1").bind(dia, pais));
      const vid = String(b.vid || '');
      if (/^[a-z0-9]{8,40}$/.test(vid)) st.push(db.prepare('INSERT OR IGNORE INTO visitante (dia, vid) VALUES (?, ?)').bind(dia, vid));
    }
    await db.batch(st);
    return new Response(null, { status: 204 });
  }

  // --- Panel ---
  if (ruta === 'panel/estado' && m === 'GET') {
    const r = await db.prepare("SELECT 1 FROM ajuste WHERE k = 'clave_hash'").first();
    return json({ configurado: !!r });
  }

  if (ruta === 'panel/crear' && m === 'POST') {
    const { clave } = await leerJSON(request);
    if (typeof clave !== 'string' || clave.length < 8) return json({ error: 'La contraseña debe tener al menos 8 caracteres.' }, 400);
    const ya = await db.prepare("SELECT 1 FROM ajuste WHERE k = 'clave_hash'").first();
    if (ya) return json({ error: 'La contraseña ya fue creada.' }, 409);
    const sal = azar(16);
    await db.batch([
      db.prepare("INSERT INTO ajuste (k, v) VALUES ('clave_sal', ?)").bind(sal),
      db.prepare("INSERT INTO ajuste (k, v) VALUES ('clave_hash', ?)").bind(await derivar(clave, sal)),
    ]);
    return entrar(db);
  }

  if (ruta === 'panel/entrar' && m === 'POST') {
    const { clave } = await leerJSON(request);
    const sal = await db.prepare("SELECT v FROM ajuste WHERE k = 'clave_sal'").first();
    const h = await db.prepare("SELECT v FROM ajuste WHERE k = 'clave_hash'").first();
    if (!sal || !h || typeof clave !== 'string') return json({ error: 'Contraseña incorrecta.' }, 401);
    if (!igual(await derivar(clave, sal.v), h.v)) {
      await new Promise((r) => setTimeout(r, 800));
      return json({ error: 'Contraseña incorrecta.' }, 401);
    }
    return entrar(db);
  }

  if (ruta === 'panel/salir' && m === 'POST') {
    const t = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    await db.prepare('DELETE FROM sesion WHERE token = ?').bind(t).run();
    return json({ ok: true });
  }

  if (ruta === 'panel/datos' && m === 'GET') {
    if (!(await autorizado(request, db))) return json({ error: 'Sesión vencida' }, 401);
    const hoy = diaNi();
    const desde = diaNi(Date.now() - 29 * 864e5);
    const q = (s, ...a) => db.prepare(s).bind(...a).all().then((r) => r.results);
    const [totales, hoyT, unicos, unicosHoy, porDia, cantos, acordes, paises] = await Promise.all([
      q("SELECT tipo, SUM(n) n FROM conteo WHERE tipo IN ('visita','pdf','canto','acordes') GROUP BY tipo"),
      q("SELECT tipo, SUM(n) n FROM conteo WHERE dia = ? AND tipo IN ('visita','pdf','canto','acordes') GROUP BY tipo", hoy),
      q('SELECT COUNT(DISTINCT vid) n FROM visitante'),
      q('SELECT COUNT(*) n FROM visitante WHERE dia = ?', hoy),
      q("SELECT c.dia, c.n visitas, (SELECT COUNT(*) FROM visitante v WHERE v.dia = c.dia) personas FROM conteo c WHERE c.tipo = 'visita' AND c.dia >= ? ORDER BY c.dia", desde),
      q("SELECT clave, SUM(n) n FROM conteo WHERE tipo = 'canto' GROUP BY clave ORDER BY n DESC"),
      q("SELECT clave, SUM(n) n FROM conteo WHERE tipo = 'acordes' GROUP BY clave ORDER BY n DESC"),
      q("SELECT clave, SUM(n) n FROM conteo WHERE tipo = 'pais' GROUP BY clave ORDER BY n DESC LIMIT 12"),
    ]);
    const obj = (rows) => Object.fromEntries(rows.map((r) => [r.tipo, r.n]));
    return json({ hoy, totales: obj(totales), deHoy: obj(hoyT), personas: unicos[0].n, personasHoy: unicosHoy[0].n, porDia, cantos, acordes, paises });
  }

  return json({ error: 'No encontrado' }, 404);
}

async function entrar(db) {
  const token = azar(32);
  await db.batch([
    db.prepare('DELETE FROM sesion WHERE vence < ?').bind(Date.now()),
    db.prepare('INSERT INTO sesion (token, vence) VALUES (?, ?)').bind(token, Date.now() + 30 * 864e5),
  ]);
  return json({ token });
}

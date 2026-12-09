import { generarYGuardar, obtenerConfig } from '../_lib/guardar.js';

const json = (d, s = 200) => new Response(JSON.stringify(d), {
  status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

export async function onRequest({ request, env, params }) {
  const ruta = (params.ruta || []).join('/');
  const db = env.DB;

  if (request.method === 'GET' && ruta === 'informes') {
    const { results } = await db.prepare('SELECT fecha FROM informes ORDER BY fecha DESC LIMIT 120').all();
    return json(results.map(r => r.fecha));
  }
  if (request.method === 'GET' && (ruta === 'informes/ultimo' || /^informes\/\d{4}-\d{2}-\d{2}$/.test(ruta))) {
    const fecha = ruta.split('/')[1];
    const fila = fecha === 'ultimo'
      ? await db.prepare('SELECT * FROM informes ORDER BY fecha DESC LIMIT 1').first()
      : await db.prepare('SELECT * FROM informes WHERE fecha = ?').bind(fecha).first();
    if (!fila) return json({ error: 'No hay informe para esa fecha' }, 404);
    return json({ fecha: fila.fecha, texto: fila.texto, creado: fila.creado });
  }
  // Generación manual (pruebas o regenerar): exige la clave guardada en la base.
  if (request.method === 'POST' && ruta === 'generar') {
    const clave = await obtenerConfig(db, 'clave_generar');
    if (!clave || request.headers.get('X-Clave') !== clave) return json({ error: 'No autorizado' }, 401);
    const avisar = new URL(request.url).searchParams.get('avisar') === '1';
    const r = await generarYGuardar(env, { avisar });
    return json({ fecha: r.fecha, total: r.total, aviso: r.aviso, estado: r.estado, texto: r.texto });
  }
  // Diagnóstico de fuentes desde Cloudflare (protegido con la misma clave).
  if (request.method === 'POST' && ruta === 'sondeo') {
    const clave = await obtenerConfig(db, 'clave_generar');
    if (!clave || request.headers.get('X-Clave') !== clave) return json({ error: 'No autorizado' }, 401);
    const pedidos = await request.json(); // [{u, buscar: [textos], ventana}]
    const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
    const salida = [];
    for (const p of pedidos) {
      try {
        const r = await fetch(p.u, { headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'Accept-Language': 'es-419,es;q=0.9' } });
        const t = await r.text();
        const trozos = [];
        for (const b of (p.buscar || [])) {
          let i = -1, n = 0;
          while ((i = t.indexOf(b, i + 1)) >= 0 && n < (p.max || 2)) { trozos.push(t.slice(Math.max(0, i - (p.ventana || 400)), i + (p.ventana || 400))); n++; i += b.length; }
        }
        salida.push({ u: p.u, status: r.status, largo: t.length, inicio: t.slice(0, p.inicio || 300), trozos });
      } catch (e) { salida.push({ u: p.u, error: e.message }); }
    }
    return json(salida);
  }
  return json({ error: 'No encontrado' }, 404);
}

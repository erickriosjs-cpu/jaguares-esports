import { generarYGuardar, obtenerConfig } from '../_lib/guardar.js';

const json = (d, s = 200) => new Response(JSON.stringify(d), {
  status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});
const RE_ID = /^\d{4}-\d{2}-\d{2}-(matutino|vespertino)$/;

export async function onRequest({ request, env, params }) {
  const ruta = (params.ruta || []).join('/');
  const db = env.DB;

  if (request.method === 'GET' && ruta === 'informes') {
    const { results } = await db.prepare("SELECT id, fecha, turno FROM reportes ORDER BY fecha DESC, turno DESC LIMIT 240").all();
    return json(results);
  }
  if (request.method === 'GET' && ruta.startsWith('informes/')) {
    const id = ruta.slice(9);
    if (id !== 'ultimo' && !RE_ID.test(id)) return json({ error: 'Identificador no válido' }, 400);
    const fila = id === 'ultimo'
      ? await db.prepare('SELECT * FROM reportes ORDER BY creado DESC LIMIT 1').first()
      : await db.prepare('SELECT * FROM reportes WHERE id = ?').bind(id).first();
    if (!fila) return json({ error: 'No hay informe' }, 404);
    return json({ id: fila.id, fecha: fila.fecha, turno: fila.turno, texto: fila.texto, creado: fila.creado });
  }
  // Generación manual (pruebas o regenerar): exige la clave guardada en la base.
  if (request.method === 'POST' && ruta === 'generar') {
    const clave = await obtenerConfig(db, 'clave_generar');
    if (!clave || request.headers.get('X-Clave') !== clave) return json({ error: 'No autorizado' }, 401);
    const u = new URL(request.url);
    const turno = ['matutino', 'vespertino'].includes(u.searchParams.get('turno')) ? u.searchParams.get('turno') : undefined;
    const r = await generarYGuardar(env, { turno, avisar: u.searchParams.get('avisar') === '1', guardar: u.searchParams.get('guardar') !== '0' });
    return json({ id: `${r.fecha}-${r.turno}`, total: r.total, aviso: r.aviso, estado: r.estado, texto: r.texto });
  }
  return json({ error: 'No encontrado' }, 404);
}

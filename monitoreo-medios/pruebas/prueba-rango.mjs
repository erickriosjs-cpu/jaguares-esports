// Prueba sin red del filtro por turno: solo noticias del día y del rango.
import { generarInforme } from '../lib/informe.js';
const hoy = '2026-12-09';
const rss = items => `<rss>${items.map(([t, f]) => `<item><title>${t}</title><link>https://x.com/${encodeURIComponent(t)}</link><description>Bajada de ${t}.</description><pubDate>${new Date(f).toUTCString()}</pubDate></item>`).join('')}</rss>`;
const feed = rss([
  ['Ayer noche Venezuela gobierno', '2026-12-09T03:00:00Z'],        // 8 dic 21:00 Nicaragua -> fuera
  ['Madrugada Rusia ataque misil', '2026-12-09T09:00:00Z'],          // 9 dic 3:00 -> matutino
  ['Mediodia Trump Casa Blanca anuncia', '2026-12-09T19:00:00Z'],    // 9 dic 13:00 -> vespertino
]);
globalThis.fetch = async () => new Response(feed, { status: 200 });
const am = await generarInforme(new Date('2026-12-09T12:00:00Z'), 'matutino');
const pm = await generarInforme(new Date('2026-12-09T22:00:00Z'), 'vespertino', am.noticias.map(n => n.titulo));
console.log(am.texto); console.log(pm.texto);
const ok = am.texto.includes('Madrugada') && !am.texto.includes('Ayer') && !am.texto.includes('Mediodia')
  && pm.texto.includes('Mediodia') && !pm.texto.includes('Madrugada') && !pm.texto.includes('Ayer') && am.fecha === hoy;
if (!ok) { console.error('FALLA: filtro por turno'); process.exit(1); }
console.log('OK: rangos por turno');
const am2 = await generarInforme(new Date('2026-12-09T12:00:00Z'), 'matutino', [], { matutinoDesdeVespertino: true });
if (!am2.texto.includes('Ayer noche') || am2.texto.includes('Mediodia')) { console.error('FALLA: matutino desde el vespertino'); process.exit(1); }
console.log('OK: matutino desde las 4 p. m. de ayer');

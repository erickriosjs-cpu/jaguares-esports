// Prueba sin red de las alertas de última hora con una base simulada.
import { revisarUltimaHora } from '../lib/ultimahora.js';
const vistos = new Map(); const config = new Map([['ultima_modo', 'politica']]); const enviados = [];
const stmt = (sql, args = []) => ({
  bind: (...a) => stmt(sql, a),
  async first() {
    if (sql.includes('FROM config')) return config.has(args[0]) ? { valor: config.get(args[0]) } : null;
    if (sql.includes('WHERE fuente')) return [...vistos.values()].some(v => v.fuente === args[0]) ? { 1: 1 } : null;
    return null;
  },
  async all() {
    if (sql.includes('link IN')) return { results: args.filter(l => vistos.has(l)).map(link => ({ link })) };
    if (sql.includes('notificado = 1')) return { results: [...vistos.values()].filter(v => v.notificado).map(v => ({ titulo: v.titulo })) };
    return { results: [] };
  },
  async run() {
    if (sql.includes('INTO config')) config.set('ntfy_tema_ultima', args[0]);
    if (sql.includes('INTO vistos') && !vistos.has(args[0])) vistos.set(args[0], { fuente: args[1], titulo: args[2], notificado: args[3] });
  },
});
const env = { DB: { prepare: s => stmt(s), batch: async l => { for (const s of l) await s.run(); } } };
let ronda = 1;
globalThis.fetch = async (url, op) => {
  if (String(url).includes('ntfy.sh')) { enviados.push(op.body); return new Response('ok'); }
  const items = [['Gobierno de Ortega anuncia nueva ley de aduanas', 1], ['Receta de nacatamal', 1], ['Trump habla con Putin sobre Ucrania', 2]]
    .filter(([, r]) => r <= ronda);
  const xml = `<rss>${items.map(([t]) => `<item><title>${t}</title><link>https://confidencial.digital/x/${encodeURIComponent(t)}/</link><description>Bajada.</description><pubDate>${new Date().toUTCString()}</pubDate></item>`).join('')}</rss>`;
  return new Response(xml);
};
await revisarUltimaHora(env);            // primera vez: solo marca como vistas
if (enviados.length) { console.error('FALLA: avisó en la primera ronda'); process.exit(1); }
ronda = 2; await revisarUltimaHora(env);  // aparece una nota política nueva
ronda = 2; await revisarUltimaHora(env);  // no se repite
if (enviados.length !== 1 || !enviados[0].includes('Trump')) { console.error('FALLA: avisos', enviados); process.exit(1); }
console.log('OK: última hora avisa solo lo nuevo y político');
import { enlaceAbrir } from '../lib/ultimahora.js';
const e = enlaceAbrir('https://actualidad-rt.com/actualidad/642621-enviado-putin?utm_source=rss&utm_medium=rss&utm_campaign=all');
if (e !== 'https://actualidad.rt.com/actualidad/642621-enviado-putin') { console.error('FALLA enlace:', e); process.exit(1); }
console.log('OK: enlace limpio');

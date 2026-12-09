// Prueba sin red: usa RSS de muestra para verificar limpieza y formato.
import { leerFeed, armarTexto, limpiar } from '../lib/informe.js';
const xml = `<rss><channel>
<item><title><![CDATA[Delcy Rodríguez dijo que la caída de Maduro fue &#8220;el principio&#8221; 🇻🇪]]></title>
<link>https://www.infobae.com/venezuela/2026/12/08/x/</link><pubDate>Tue, 08 Dec 2026 23:00:00 GMT</pubDate>
<description><![CDATA[<p>La presidenta encargada habló 🔥 en una entrevista https://t.co/abc sobre prioridades económicas.</p><p>The post X appeared first on Infobae.</p>]]></description></item>
<item><title>Noches más frescas marcarán esta semana en Nicaragua</title><link>https://www.laprensani.com/2026/12/08/nacionales/x/</link>
<description>&lt;p&gt;Clima en Nicaragua tendrá días calurosos de hasta 37 grados [&amp;hellip;]&lt;/p&gt;&lt;p&gt;La entrada Noches más frescas se publicó primero en La Prensa.&lt;/p&gt;</description></item>
</channel></rss>`;
const it = leerFeed(xml);
console.log(it);
const t = armarTexto('2026-12-08', { 'Internacionales': [it[0]], 'La prensa': [it[1]], 'El Papa': [{ titulo: 'Ángelus del Papa', bajada: 'León XIV instó...' }] });
console.log('-----\n' + t);
if (/https?:|www\./.test(t) || /\p{Extended_Pictographic}/u.test(t)) { console.error('FALLA: hay enlace o emoji'); process.exit(1); }
console.log('OK: sin enlaces ni emojis');
const x = leerFeed(`<rss><item><title>A</title><link>https://x.com/a</link><description>Uno dos. Tres cuatro cinco seis siete ocho nueve diez once doce. Trece cator ...</description></item>
<item><title>B</title><link>https://x.com/b</link><description><![CDATA[<p>Sin detallar cuále ...</p>]]></description></item></rss>`);
console.log(x.map(i => [i.bajada, i.cortada]));
if (!x[0].cortada || !x[1].cortada || x[1].bajada !== 'Sin detallar cuále') { console.error('FALLA: no detecta bajada cortada'); process.exit(1); }

// Solo lectura: intenta obtener el código de las funciones de growth-lab-uam.
import { mkdirSync, writeFileSync } from 'node:fs';
const A = `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}`;
const P = `/pages/projects/growth-lab-uam`;
const H = { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` };
mkdirSync('salida', { recursive: true });
let n = 0;
const ver = async (ruta) => {
  const r = await fetch(A + ruta, { headers: H });
  const t = Buffer.from(await r.arrayBuffer());
  writeFileSync(`salida/${String(++n).padStart(3, '0')}.txt`, `${r.status} ${r.headers.get('content-type')} ${ruta}\n${t}`);
  console.log(n, r.status, t.length);
  try { return JSON.parse(t).result; } catch { return null; }
};
const W = 'pages-worker--25609443-production';
const V = ['e1581de8-5a4e-49e7-a191-57debfb4bae3', '5d251336-bf98-4b4e-83d8-9ab173e702fb', '28115bc9-669a-4e32-af63-25731df6ea51', '402f12c1-7d27-4b5f-bf35-f7343f608e81'];
await ver(`/workers/workers/${W}`);
await ver(`/workers/workers/${W}/versions`);
await ver(`/workers/scripts/${W}/content`);
await ver(`/workers/scripts/${W}/deployments`);
await ver(`/workers/services/${W}`);
await ver(`/workers/services/${W}/environments/production/content`);
await ver(`/workers/services/${W}/environments/production/content/v2`);
for (const v of V) {
  await ver(`/workers/workers/${W}/versions/${v}?include=modules`);
  await ver(`/workers/scripts/${W}/versions/${v}`);
  await ver(`/workers/scripts/${W}/content/v2?version=${v}`);
}
// Copia pública vigente, para comparar con el respaldo.
for (const r of ['/', '/tablero', '/assets/base.css', '/assets/board.js', '/assets/lab.js']) {
  const x = await fetch('https://growth-lab-uam.pages.dev' + r);
  const b = Buffer.from(await x.arrayBuffer());
  writeFileSync('salida/web' + r.replaceAll('/', '_'), b);
  console.log('web', r, x.status, b.length);
}

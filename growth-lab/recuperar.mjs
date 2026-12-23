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
const p = await ver(P);
const ds = (await ver(`${P}/deployments?per_page=25`)) ?? [];
await ver(`${P}/domains`);
await ver('/workers/scripts');
const nombres = new Set(['growth-lab-uam', p?.production_script_name, p?.preview_script_name].filter(Boolean));
for (const s of nombres) for (const f of ['', '/content/v2', '/settings', '/versions']) await ver(`/workers/scripts/${s}${f}`);
for (const d of ds) {
  await ver(`${P}/deployments/${d.id}`);
  for (const f of ['functions', 'files', 'download', 'source', 'content']) await ver(`${P}/deployments/${d.id}/${f}`);
}

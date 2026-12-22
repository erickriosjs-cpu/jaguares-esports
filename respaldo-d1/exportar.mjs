// Exporta a SQL las bases indicadas y lista qué proyectos Pages las usan. Solo lectura.
import { mkdirSync, writeFileSync } from 'node:fs';
const API = `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}`;
const H = { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' };
const BASES = {
  'pf-lab': 'bd869f2a-4a4f-484d-a8f8-b631ffa8b98c',
  'growth-lab': 'c23dd787-1fe9-4e0f-b1a9-931abfa10426',
  'novenario-estadisticas': '7df395b9-0869-436c-b110-aa251f00bb2f',
};
const pedir = async (ruta, opc = {}) => (await fetch(API + ruta, { headers: H, ...opc })).json();
mkdirSync('salida', { recursive: true });
for (const [nombre, id] of Object.entries(BASES)) {
  let marca, url;
  for (let i = 0; i < 60 && !url; i++) {
    const r = await pedir(`/d1/database/${id}/export`, { method: 'POST', body: JSON.stringify({ output_format: 'polling', ...(marca && { current_bookmark: marca }) }) });
    if (!r.success || r.result?.status === 'error') throw new Error(`${nombre}: ${JSON.stringify(r.errors)} ${r.result?.error ?? ''}`);
    marca = r.result.at_bookmark ?? marca;
    url = r.result.result?.signed_url;
    if (!url) await new Promise((f) => setTimeout(f, 1000));
  }
  if (!url) throw new Error(`${nombre}: la exportación no terminó`);
  const d = await fetch(url);
  if (!d.ok) throw new Error(`${nombre}: descarga ${d.status}`);
  writeFileSync(`salida/${nombre}.sql`, Buffer.from(await d.arrayBuffer()));
  console.log(nombre, 'exportada');
}
const proyectos = [];
for (let p = 1; ; p++) {
  const r = await pedir(`/pages/projects?page=${p}`);
  if (!r.success) throw new Error(JSON.stringify(r.errors));
  proyectos.push(...r.result);
  if (!r.result.length || proyectos.length >= r.result_info.total_count) break;
}
const ids = Object.values(BASES);
writeFileSync('salida/paginas.json', JSON.stringify(proyectos.map((x) => ({
  nombre: x.name, dominios: x.domains, origen: x.source?.type ?? 'subida directa', repo: x.source?.config?.repo_name,
  usa: ['production', 'preview'].flatMap((e) => Object.entries(x.deployment_configs?.[e]?.d1_databases ?? {}).filter(([, v]) => ids.includes(v.id)).map(([k, v]) => ({ entorno: e, variable: k, id: v.id }))),
  variables: Object.keys(x.deployment_configs?.production?.env_vars ?? {}),
})), null, 1));

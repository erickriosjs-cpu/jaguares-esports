// Lee (solo lectura) el consumo de la cuenta de Cloudflare y lo guarda en salida.json.
// No crea, cambia ni borra nada en Cloudflare.
// Última lectura pedida: 2026-12-22.
import { writeFileSync } from 'node:fs';
const T = process.env.CLOUDFLARE_API_TOKEN, A = process.env.CLOUDFLARE_ACCOUNT_ID;
const H = { Authorization: `Bearer ${T}`, 'Content-Type': 'application/json' };
const out = { generado: new Date().toISOString(), rest: {}, gql: {} };
async function rest(clave, ruta) {
  try {
    const r = await fetch(`https://api.cloudflare.com/client/v4${ruta}`, { headers: H });
    const j = await r.json();
    out.rest[clave] = { status: r.status, result: j.result, errors: j.errors, result_info: j.result_info };
    return j.result;
  } catch (e) { out.rest[clave] = { error: String(e) }; }
}
async function gql(clave, query, variables) {
  try {
    const r = await fetch('https://api.cloudflare.com/client/v4/graphql', { method: 'POST', headers: H, body: JSON.stringify({ query, variables }) });
    const j = await r.json();
    out.gql[clave] = { status: r.status, data: j.data, errors: j.errors };
    return j;
  } catch (e) { out.gql[clave] = { error: String(e) }; }
}
const hoy = new Date();
const d = (n) => new Date(hoy.getTime() - n * 864e5).toISOString().slice(0, 10);
const hasta = d(0);

await rest('verificar', '/user/tokens/verify');
await rest('cuenta', `/accounts/${A}`);
await rest('suscripciones', `/accounts/${A}/subscriptions`);
await rest('zonas', `/zones?per_page=50&account.id=${A}`);
await rest('workers_ajustes', `/accounts/${A}/workers/account-settings`);
const scripts = await rest('workers', `/accounts/${A}/workers/scripts`);
out.rest.crons = {};
for (const s of scripts || []) {
  try {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${A}/workers/scripts/${s.id}/schedules`, { headers: H });
    const j = await r.json(); out.rest.crons[s.id] = { status: r.status, result: j.result, errors: j.errors };
  } catch (e) { out.rest.crons[s.id] = { error: String(e) }; }
}
const proyectos = [];
for (let page = 1; page <= 20; page++) {
  const lote = await rest('pages_' + page, `/accounts/${A}/pages/projects?page=${page}`);
  if (!lote || !lote.length) break;
  proyectos.push(...lote);
  const info = out.rest['pages_' + page].result_info;
  if (info && page >= info.total_pages) break;
}
out.rest.pages = { result: proyectos, total: proyectos.length };
out.rest.despliegues = {};
for (const p of proyectos || []) {
  const lista = [];
  for (let page = 1; page <= 4; page++) {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${A}/pages/projects/${p.name}/deployments?per_page=25&page=${page}`, { headers: H });
    const j = await r.json();
    if (!j.result || !j.result.length) { if (page === 1) out.rest.despliegues[p.name] = { status: r.status, errors: j.errors }; break; }
    for (const x of j.result) lista.push({ created_on: x.created_on, env: x.environment, tipo: x.deployment_trigger?.type, fuente: x.source?.type || null, estado: x.latest_stage?.status });
    if (j.result.length < 25) break;
  }
  if (lista.length) out.rest.despliegues[p.name] = lista;
}
await rest('d1', `/accounts/${A}/d1/database?per_page=100`);
await rest('kv', `/accounts/${A}/storage/kv/namespaces?per_page=100`);
await rest('r2', `/accounts/${A}/r2/buckets`);

const consultas = {
  workers: `query($a:String!,$desde:Date!,$hasta:Date!){viewer{accounts(filter:{accountTag:$a}){workersInvocationsAdaptive(limit:10000,filter:{date_geq:$desde,date_leq:$hasta}){sum{requests errors subrequests} quantiles{cpuTimeP50 cpuTimeP99} dimensions{date scriptName}}}}}`,
  pagesFunctions: `query($a:String!,$desde:Date!,$hasta:Date!){viewer{accounts(filter:{accountTag:$a}){pagesFunctionsInvocationsAdaptiveGroups(limit:10000,filter:{date_geq:$desde,date_leq:$hasta}){sum{requests errors} dimensions{date scriptName}}}}}`,
  workersCron: `query($a:String!,$desde:Date!,$hasta:Date!){viewer{accounts(filter:{accountTag:$a}){workersInvocationsScheduled(limit:1000,filter:{date_geq:$desde,date_leq:$hasta}){scriptName cron status cpuTimeUs datetime}}}}`,
  workersOverview: `query($a:String!,$desde:Date!,$hasta:Date!){viewer{accounts(filter:{accountTag:$a}){workersOverviewRequestsAdaptiveGroups(limit:10000,filter:{date_geq:$desde,date_leq:$hasta}){sum{requests} dimensions{date}}}}}`,
  d1: `query($a:String!,$desde:Date!,$hasta:Date!){viewer{accounts(filter:{accountTag:$a}){d1AnalyticsAdaptiveGroups(limit:10000,filter:{date_geq:$desde,date_leq:$hasta}){sum{readQueries writeQueries rowsRead rowsWritten} dimensions{date databaseId}}}}}`,
  d1Almacen: `query($a:String!,$desde:Date!,$hasta:Date!){viewer{accounts(filter:{accountTag:$a}){d1StorageAdaptiveGroups(limit:10000,filter:{date_geq:$desde,date_leq:$hasta}){max{databaseSizeBytes} dimensions{date databaseId}}}}}`,
};
for (const [k, q] of Object.entries(consultas)) {
  for (const dias of [30, 7, 1]) {
    const j = await gql(`${k}_${dias}`, q, { a: A, desde: d(dias), hasta });
    if (j && !j.errors) break;
  }
}
out.gql.workersDiario = {};
for (let n = 0; n <= 30; n++) {
  const j = await gql('tmp', consultas.workers, { a: A, desde: d(n), hasta: d(n) });
  out.gql.workersDiario[d(n)] = j?.data?.viewer?.accounts?.[0]?.workersInvocationsAdaptive || j?.errors;
}
delete out.gql.tmp;
writeFileSync('salida.json', JSON.stringify(out));
console.log('listo', Object.keys(out.rest), Object.keys(out.gql));

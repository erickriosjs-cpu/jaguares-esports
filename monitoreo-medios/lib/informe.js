// Arma el informe diario de noticias a partir de los RSS y portadas de cada medio.
// Sin emojis y sin enlaces en el texto final: pensado para pegar en WhatsApp.

// tipo: rss (feed propio), bing (Bing Noticias filtrado por sitio, para medios que bloquean a Cloudflare),
//       laprensa (portada de laprensani.com, en el orden editorial del diario).
// ordenar: 'relevancia' prioriza política y asuntos internacionales; 'portada' respeta el orden del medio.
const bing = q => `https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&setlang=es&qft=sortbydate%3d%221%22`;
export const FUENTES = [
  {
    id: 'papa', nombre: 'Vatican News', seccion: 'El Papa', cantidad: 1, tipo: 'rss', ordenar: 'portada',
    urls: ['https://www.vaticannews.va/es/papa.rss.xml', 'https://www.vaticannews.va/es.rss.xml'],
    bajadaMax: 700,
  },
  {
    id: 'infobae', nombre: 'Infobae', seccion: 'Internacionales', cantidad: 4, tipo: 'bing', ordenar: 'relevancia',
    urls: [bing('site:infobae.com/america'), bing('site:infobae.com')],
    incluir: /infobae\.com\/(america\/(mundo|america-latina|venezuela|eeuu|estados-unidos|politica)|estados-unidos|venezuela|cuba)\//i,
    excluir: /\/(deportes|entretenimiento|teleshow|tendencias|salud|cultura|tecno|tecnologia|gastronomia|recetas|horoscopo|estilo|moda|turismo|espacio-no-editorial|parati|que-puedes-ver|mascotas|ciencia|virales|movant|educacion|autos|lifestyle|wapo|fotos|video|economia|sociedad)\//i,
    bajadaMax: 400,
  },
  {
    id: 'rt', nombre: 'RT', seccion: 'Internacionales', cantidad: 2, tipo: 'rss', ordenar: 'relevancia',
    urls: ['https://actualidad.rt.com/feeds/all.rss', 'https://esp.rt.com/feeds/all.rss'],
    excluir: /\/(deportes|viral|ciencias|tecnologia|cultura|programas|video|opinion)\b/i,
    bajadaMax: 400,
  },
  {
    id: 'cnn', nombre: 'CNN', seccion: 'Internacionales', cantidad: 2, tipo: 'bing', ordenar: 'relevancia',
    urls: [bing('site:cnnespanol.cnn.com')],
    excluir: /\/(video|videos|entretenimiento|estilo|deportes|salud|tecnologia|ciencia|viajes|cnn-underscored|horoscopo|comida|economia|cultura|entretenimiento|tendencias)\//i,
    bajadaMax: 400,
  },
  {
    id: 'laprensa', nombre: 'La Prensa', seccion: 'La prensa', cantidad: 7, tipo: 'laprensa', ordenar: 'portada',
    urls: ['https://www.laprensani.com/'],
    excluir: /\/(horoscopo|farandula|espectaculo|entretenimiento|tecnologia|videos?)\//i,
    bajadaMax: 400,
  },
  {
    id: 'confidencial', nombre: 'Confidencial', seccion: 'Confidencial', cantidad: 3, tipo: 'rss', ordenar: 'portada',
    urls: ['https://confidencial.digital/feed/'],
    excluir: /\/(podcast|video)\//i,
    bajadaMax: 400,
  },
];

const ORDEN_SECCIONES = ['El Papa', 'Internacionales', 'La prensa', 'Confidencial'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const MAX_BYTES_FEED = 400000; // recorte para no gastar CPU de más
const HORA_NI = 6 * 3600 * 1000;
// Turnos: el matutino toma noticias publicadas desde las 00:00 del día; el vespertino, desde las 6:00.
// Nunca entran noticias de días anteriores.
export const TURNOS = {
  matutino: { nombre: 'matutino', desdeHora: 0 },
  vespertino: { nombre: 'vespertino', desdeHora: 6 },
};
// Inicio del rango en milisegundos UTC para la fecha de Nicaragua.
function inicioRango(fechaISO, horaNi) {
  return Date.parse(fechaISO + 'T00:00:00Z') + HORA_NI + horaNi * 3600 * 1000;
}

// Nicaragua: UTC-6 todo el año.
export function fechaNicaragua(ahora = new Date()) {
  const d = new Date(ahora.getTime() - 6 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

export function tituloInforme(fechaISO, turno = 'matutino') {
  const [a, m, d] = fechaISO.split('-').map(Number);
  const mes = MESES[m - 1];
  return `*Resumen ${turno} de noticias nacionales e internacionales del ${d} de ${mes[0].toUpperCase() + mes.slice(1)}, ${a}*`;
}

// ---------- Limpieza de texto ----------
const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', hellip: '…', ndash: '–', mdash: '—', iexcl: '¡', iquest: '¿', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', uuml: 'ü', Uuml: 'Ü', deg: '°', ordm: 'º', ordf: 'ª' };

function decodificar(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return String.fromCodePoint(n); } catch { return ''; }
    }
    return ENTIDADES[e] ?? m;
  });
}

const RE_EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}‍︎️⃣]/gu;
const RE_URL = /\b(?:https?:\/\/|www\.)\S+/gi;

export function limpiar(texto) {
  if (!texto) return '';
  let s = texto.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  s = decodificar(s);
  s = s.replace(/<(script|style|figure|figcaption)[\s\S]*?<\/\1>/gi, ' ');
  s = s.replace(/<[^>]+>/g, ' ');
  s = decodificar(s); // dobles codificaciones
  s = s.replace(/\s(La entrada|The post|El post)\s[\s\S]*$/, '');
  s = s.replace(RE_URL, '');
  s = s.replace(RE_EMOJI, '');
  s = s.replace(/\[\s*(…|\.\.\.|&hellip;)\s*\]/g, '');
  s = s.replace(/\s*(Leer todo|Leer más|Seguir leyendo|Continuar leyendo|Lee más)\.?\s*$/i, '');
  s = s.replace(/\s*(\.\.\.|…)\s*$/, ''); // resúmenes cortados de Bing
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

// Bajada que el medio dejó a medias: se cierra en la última oración completa si la hay;
// si no, se deja tal cual (los medios cortan en palabra completa).
function cerrarBajada(s) {
  if (/[.!?»"”)]$/.test(s)) return s;
  const fin = Math.max(s.lastIndexOf('. '), s.lastIndexOf('.» '), s.lastIndexOf('.” '));
  return fin > s.length * 0.4 ? s.slice(0, fin + 1) : s;
}

export function recortar(s, max) {
  if (s.length <= max) return s;
  // corta en el último fin de oración dentro del límite; si no hay, en un espacio
  const trozo = s.slice(0, max);
  const fin = Math.max(trozo.lastIndexOf('. '), trozo.lastIndexOf('.» '), trozo.lastIndexOf('." '));
  if (fin > max * 0.5) return trozo.slice(0, fin + 1).trim();
  const esp = trozo.lastIndexOf(' ');
  return trozo.slice(0, esp > 0 ? esp : max).replace(/[,;:\s]+$/, '').trim();
}

// ---------- Lectura de RSS/Atom sin DOM ----------
function etiqueta(bloque, nombres) {
  for (const n of nombres) {
    const re = new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${n}>`, 'i');
    const m = bloque.match(re);
    if (m && m[1].trim()) return m[1];
  }
  return '';
}

export function leerFeed(xml) {
  const items = [];
  const re = /<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = re.exec(xml)) && items.length < 40) {
    const b = m[2];
    const crudo = t => decodificar(t.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).trim();
    let link = crudo(etiqueta(b, ['link']));
    if (!link) { const h = b.match(/<link[^>]+href="([^"]+)"/i); if (h) link = h[1]; }
    if (!/^https?:/.test(link)) link = crudo(etiqueta(b, ['guid']));
    const fechaTxt = limpiar(etiqueta(b, ['pubDate', 'published', 'updated', 'dc:date']));
    const fecha = fechaTxt ? Date.parse(fechaTxt) : NaN;
    const desc = etiqueta(b, ['description', 'summary', 'content:encoded', 'content']);
    items.push({
      titulo: limpiar(etiqueta(b, ['title'])),
      bajada: limpiar(desc),
      cortada: /\[\s*(…|&#8230;|&hellip;|\.\.\.)\s*\]|(\.\.\.|…|&#8230;)\s*(<\/p>)?\s*(\]\]>)?\s*$/.test(desc.trim()),
      link: link.trim(),
      fecha: Number.isFinite(fecha) ? fecha : null,
      categorias: [...b.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map(c => limpiar(c[1]).toLowerCase()),
    });
  }
  return items;
}

async function descargar(url, maxBytes = MAX_BYTES_FEED) {
  const r = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/xml, text/xml, */*' },
    cf: { cacheTtl: 300 },
    redirect: 'follow',
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const txt = await r.text();
  return txt.length > maxBytes ? txt.slice(0, maxBytes) : txt;
}

// Portada de La Prensa: cada <article> trae titular (itemprop=headline) y bajada (itemprop=description).
export function leerPortadaLaPrensa(html) {
  const items = [], vistos = new Set();
  const re = /<article\b[^>]*NewsArticle[^>]*>([\s\S]*?)<\/article>/gi;
  let m;
  while ((m = re.exec(html)) && items.length < 60) {
    const b = m[1];
    const h = b.match(/itemprop="headline"[^>]*>\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!h || vistos.has(h[1])) continue;
    vistos.add(h[1]);
    const d = b.match(/itemprop="description"[^>]*>([\s\S]*?)<\/div>/i);
    const f = b.match(/itemprop="datePublished" content="([^"]+)"/i);
    const fecha = f ? Date.parse(f[1]) : NaN;
    items.push({ titulo: limpiar(h[2]), bajada: d ? limpiar(d[1]) : '', link: h[1], fecha: Number.isFinite(fecha) ? fecha : null });
  }
  return items;
}

// Bing Noticias: el enlace real va en el parámetro url=.
function linkReal(link) {
  const m = link.match(/[?&]url=([^&]+)/);
  if (!m) return link;
  try { return decodeURIComponent(m[1]); } catch { return link; }
}

export async function leerFuente(f) {
  const errores = [];
  for (const url of f.urls) {
    try {
      const cuerpo = await descargar(url, f.tipo === 'laprensa' ? 900000 : MAX_BYTES_FEED);
      let items = f.tipo === 'laprensa' ? leerPortadaLaPrensa(cuerpo) : leerFeed(cuerpo);
      if (f.tipo === 'bing') items = items.map(it => {
        // La fecha de Bing no es confiable (a veces llega atrasada): se usa la fecha del enlace /AAAA/MM/DD/.
        const link = linkReal(it.link);
        const m = link.match(/\/(20\d\d)\/(\d\d)\/(\d\d)\//);
        if (!m) return { ...it, link };
        return { ...it, link, fecha: Date.parse(`${m[1]}-${m[2]}-${m[3]}T06:00:00Z`), soloDia: true };
      });
      if (items.length) return { items, url, errores };
      errores.push(`${url}: sin noticias`);
    } catch (e) {
      errores.push(`${url}: ${e.message}`);
    }
  }
  return { items: [], url: null, errores };
}

// ---------- Selección ----------
const DURAS = /\b(trump|biden|rubio|vance|casa blanca|washington|congreso|senado|gobierno|president[ea]|canciller|ministr[oa]|elecciones|guerra|ataque|misil|militar|ej[eé]rcito|otan|onu|sanciones|r[eé]gimen|dictadura|rusia|putin|ucrania|zelensky|ir[aá]n|israel|gaza|hamas|hezbol|l[ií]bano|china|taiw[aá]n|venezuela|maduro|delcy|machado|cuba|nicaragua|ortega|murillo|honduras|guatemala|salvador|bukele|costa rica|panam[aá]|colombia|petro|m[eé]xico|sheinbaum|brasil|lula|argentina|milei|papa|vaticano|migrantes|deport|frontera|arancel|cia|fbi|narco|c[aá]rtel|terroris)/gi;
const BLANDAS = /\b(mariposa|receta|hor[oó]scopo|famos|celebridad|actriz|actor|cantante|pel[ií]cula|serie|netflix|f[uú]tbol|mundial|nba|mlb|gol|moda|belleza|dieta|estudio revela|cient[ií]fic|asteroide|planeta|mascota|perro|gato|viral|tiktok|recompra|bolsa|acciones|nvidia|vikingo|arque[oó]log|c[oó]mic|hollywood|m[uú]sic|tigre|zool[oó]gico|estadio|partido de vuelta|partido de ida|liga|campeonato|b[eé]isbol|temporal|tormenta|lluvias?|inundaci|clima|sismo|terremoto|hurac[aá]n|accidente|incendio forestal)/i;
// Solo noticias políticas (pedido del usuario): debe mencionar instituciones, cargos, conflictos o actores políticos.
const POLITICA = /\b(gobiern|gobernante|president[ea]|vicepresident|mandatari|canciller|ministr|elecci|electoral|votaci|congres|senad|parlament|asamblea|diputad|legislat|partido pol[ií]tico|partido de gobierno|oposici|opositor|r[eé]gimen|dictadur|dictador|sanci[oó]n|sanciones|diplom|embajad|cumbre|tratado|negociaci|guerra|bombarde|ataque|ofensiva|misil|militar|ej[eé]rcito|fuerzas armadas|otan|onu|uni[oó]n europea|casa blanca|kremlin|pent[aá]gono|cia|trump|biden|rubio|vance|putin|zelensky|netanyahu|maduro|delcy|machado|urrutia|ortega|murillo|bukele|petro|sheinbaum|lula|milei|noboa|hamas|hezbol|hut[ií]es|terroris|golpe de estado|protesta|manifestaci|exiliad|exilio|desnacionaliz|pres[oa]s? pol[ií]tic|persecuci|represi|derechos humanos|polic[ií]a|alcald|funcionari|estatal|del estado|aduana|migra|deport|arancel|soberan|constituci|decreto|tribunal|fiscal[ií]a|corte suprema|obispos|episcopal|cancillería|reforma|penal|ley |leyes|captura|orden de arresto|detenid|encarcel|cárcel|carcel|prisi[oó]n|acusad|juicio|condena)/i;
const OPINION = /\/(opinion|opiniones|columnistas?|columna|editorial|editoriales|blogs?|tribuna|analisis-y-opinion)\//i;
export const RUIDO = /(^video:|^fotos:|^en fotos|hor[oó]scopo|receta|loter[ií]a|resultados del sorteo|qu[eé] ver en|en vivo:|minuto a minuto|EN VIVO|cartelera)/i;
export function esPolitica(it) {
  const t = it.titulo + ' ' + (it.bajada || '');
  return POLITICA.test(t) && !BLANDAS.test(it.titulo);
}
export function esOpinion(it) {
  return OPINION.test(it.link || '') || /^(opini[oó]n|columna|editorial|an[aá]lisis)\s*[:|]/i.test(it.titulo)
    || (it.categorias || []).some(c => /^(opini[oó]n|columnistas?|editorial)/i.test(c));
}

function puntaje(it) {
  const t = it.titulo + ' ' + (it.bajada || '').slice(0, 200);
  const duras = t.match(DURAS);
  let p = duras ? Math.min(duras.length, 3) * 2 : 0;
  if (BLANDAS.test(t)) p -= 5;
  return p;
}
const PALABRAS_VACIAS = new Set('el la los las de del y en a un una que por con para se su sus al lo es como mas más tras sobre ante sin este esta'.split(' '));
function claves(t) {
  return new Set(t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !PALABRAS_VACIAS.has(w)));
}
export function parecidas(a, b) {
  const A = claves(a), B = claves(b);
  if (!A.size || !B.size) return false;
  let comun = 0; for (const w of A) if (B.has(w)) comun++;
  return comun / Math.min(A.size, B.size) >= 0.6;
}

function seleccionar(f, items, rango, yaElegidas, excluirTitulos = []) {
  // La Prensa solo publica la fecha (sin hora) en su portada: se exige que sea del mismo día.
  const enRango = it => {
    if (it.fecha == null) return false;
    if (f.tipo === 'laprensa' || it.soloDia) return it.fecha >= rango.inicioDia && it.fecha <= rango.hasta;
    return it.fecha >= rango.desde && it.fecha <= rango.hasta + 15 * 60 * 1000;
  };
  const ruido = RUIDO;
  // Motivo de descarte de cada noticia (se guarda en el estado para diagnosticar).
  const motivo = it => {
    if (!it.titulo || !it.link) return 'sin datos';
    if ((f.excluir && f.excluir.test(it.link)) || ruido.test(it.titulo)) return 'sección excluida';
    if (!enRango(it)) return 'fuera de horario';
    if (esOpinion(it)) return 'opinión';
    if (f.id !== 'papa' && !esPolitica(it)) return 'no política';
    if (excluirTitulos.some(t => parecidas(t, it.titulo))) return 'ya enviada';
    return '';
  };
  const descartes = {};
  let candidatos = items.filter(it => {
    const m = motivo(it);
    if (m) (descartes[m] ||= []).push(it.titulo.slice(0, 90));
    return !m;
  });
  seleccionar.ultimosDescartes = descartes;
  if (f.id === 'papa') {
    const papa = candidatos.filter(it => /(papa|pont[ií]fice|le[oó]n xiv|santo padre|[aá]ngelus|vaticano)/i.test(it.titulo + ' ' + it.bajada));
    if (papa.length) candidatos = papa;
  }
  if (f.incluir) {
    const pref = candidatos.filter(it => f.incluir.test(it.link));
    if (pref.length >= f.cantidad) candidatos = pref;
  }
  if (f.ordenar === 'relevancia') {
    candidatos = candidatos.map((it, i) => ({ it, i, p: puntaje(it) }))
      .sort((a, b) => b.p - a.p || a.i - b.i).map(x => x.it);
  }
  const elegidas = [];
  for (const it of candidatos) {
    if (elegidas.length >= f.cantidad) break;
    if ([...yaElegidas, ...elegidas].some(e => parecidas(e.titulo, it.titulo))) continue;
    elegidas.push({
      titulo: it.titulo.replace(/\s*[|–-]\s*(Infobae|CNN|RT|La Prensa|Confidencial|Vatican News)\s*$/i, ''),
      bajada: (() => {
        let b = it.bajada && it.bajada !== it.titulo ? it.bajada : '';
        if (b && it.cortada) b = cerrarBajada(b);
        return recortar(b, f.bajadaMax);
      })(),
      fuente: f.nombre,
      link: it.link,
    });
  }
  return elegidas;
}

// ---------- Armado ----------
export function armarTexto(fechaISO, secciones, turno = 'matutino') {
  const partes = [tituloInforme(fechaISO, turno)];
  for (const nombre of ORDEN_SECCIONES) {
    const lista = secciones[nombre];
    if (!lista || !lista.length) continue;
    partes.push(`*${nombre}*`);
    partes.push(lista.map(n => (n.bajada ? `${n.titulo}\n${n.bajada}` : n.titulo)).join('\n\n'));
  }
  // Última pasada de seguridad: nada de emojis ni enlaces.
  return partes.join('\n\n').replace(RE_EMOJI, '').replace(RE_URL, '').replace(/[ \t]+\n/g, '\n').trim() + '\n';
}

// turno: 'matutino' | 'vespertino'. excluirTitulos: titulares ya enviados hoy (para no repetir).
// opciones.matutinoDesdeVespertino: el matutino toma también lo publicado desde las 4:00 p. m. del día anterior.
export async function generarInforme(ahora = new Date(), turno = 'matutino', excluirTitulos = [], opciones = {}) {
  const fecha = fechaNicaragua(ahora);
  const t = TURNOS[turno] || TURNOS.matutino;
  const rango = { inicioDia: inicioRango(fecha, 0), desde: inicioRango(fecha, t.desdeHora), hasta: ahora.getTime() };
  if (t.nombre === 'matutino' && opciones.matutinoDesdeVespertino) {
    rango.desde = inicioRango(fecha, 0) - 8 * 3600 * 1000;   // 16:00 del día anterior
    rango.inicioDia = inicioRango(fecha, 0) - 24 * 3600 * 1000; // notas fechadas solo por día: desde ayer
  }
  const resultados = await Promise.all(FUENTES.map(leerFuente));
  const secciones = {};
  const elegidasTodas = [];
  const estado = [];
  FUENTES.forEach((f, i) => {
    const r = resultados[i];
    const elegidas = seleccionar(f, r.items, rango, elegidasTodas, excluirTitulos);
    elegidasTodas.push(...elegidas);
    (secciones[f.seccion] ||= []).push(...elegidas);
    const descartes = Object.fromEntries(Object.entries(seleccionar.ultimosDescartes || {}).map(([k, v]) => [k, { total: v.length, ejemplos: v.slice(0, 4) }]));
    estado.push({ fuente: f.nombre, url: r.url, leidas: r.items.length, elegidas: elegidas.length, errores: r.errores, descartes });
  });
  const texto = armarTexto(fecha, secciones, t.nombre);
  // Los enlaces se guardan aparte, nunca en el texto a copiar.
  const noticias = elegidasTodas.map(n => ({ titulo: n.titulo, fuente: n.fuente, link: n.link }));
  return { fecha, turno: t.nombre, texto, noticias, estado, total: elegidasTodas.length };
}

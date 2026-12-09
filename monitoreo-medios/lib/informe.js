// Arma el informe diario de noticias a partir de los RSS de cada medio.
// Sin emojis y sin enlaces en el texto final: pensado para pegar en WhatsApp.

export const FUENTES = [
  {
    id: 'papa', nombre: 'Vatican News', seccion: 'El Papa', cantidad: 1,
    urls: ['https://www.vaticannews.va/es/papa.rss.xml', 'https://www.vaticannews.va/es.rss.xml'],
    bajadaMax: 700,
  },
  {
    id: 'infobae', nombre: 'Infobae', seccion: 'Internacionales', cantidad: 4,
    urls: [
      'https://www.infobae.com/arc/outboundfeeds/rss/category/america/?outputType=xml',
      'https://www.infobae.com/arc/outboundfeeds/rss/?outputType=xml',
    ],
    // Solo secciones de noticias duras.
    incluir: /\/(america-latina|mundo|estados-unidos|venezuela|cuba|eeuu|politica|colombia|mexico|centroamerica|america\/[a-z-]*\/?\d{4})\b/i,
    excluir: /\/(deportes|entretenimiento|teleshow|tendencias|salud|cultura|tecno|tecnologia|gastronomia|recetas|horoscopo|estilo|moda|turismo|espacio-no-editorial|parati|que-puedes-ver|mascotas|ciencia|virales|movant|educacion|autos|lifestyle|wapo|fotos|video)/i,
    bajadaMax: 400,
  },
  {
    id: 'rt', nombre: 'RT', seccion: 'Internacionales', cantidad: 2,
    urls: ['https://actualidad.rt.com/feeds/all.rss', 'https://esp.rt.com/feeds/all.rss', 'https://actualidad.rt.com/rss'],
    excluir: /\/(deportes|viral|ciencias|tecnologia|cultura|programas|video|opinion)\b/i,
    bajadaMax: 400,
  },
  {
    id: 'cnn', nombre: 'CNN', seccion: 'Internacionales', cantidad: 2,
    urls: ['https://cnnespanol.cnn.com/feed/', 'https://cnnespanol.cnn.com/feed'],
    excluir: /\/(video|entretenimiento|estilo|deportes|salud|tecnologia|ciencia|viajes|cnn-underscored|horoscopo|comida)\b/i,
    bajadaMax: 400,
  },
  {
    id: 'laprensa', nombre: 'La Prensa', seccion: 'La prensa', cantidad: 7,
    urls: ['https://www.laprensani.com/feed/', 'https://www.laprensani.com/feed'],
    excluir: /\/(horoscopo|farandula|vida|espectaculo|entretenimiento|tecnologia)\//i,
    bajadaMax: 400,
  },
  {
    id: 'confidencial', nombre: 'Confidencial', seccion: 'Confidencial', cantidad: 3,
    urls: ['https://confidencial.digital/feed/', 'https://confidencial.digital/feed'],
    excluir: /\/(podcast|video)\//i,
    bajadaMax: 400,
  },
];

const ORDEN_SECCIONES = ['El Papa', 'Internacionales', 'La prensa', 'Confidencial'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const MAX_BYTES_FEED = 400000; // recorte para no gastar CPU de más
const VENTANA_HORAS = 30; // noticias de las últimas ~30 horas

// Nicaragua: UTC-6 todo el año.
export function fechaNicaragua(ahora = new Date()) {
  const d = new Date(ahora.getTime() - 6 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

export function tituloInforme(fechaISO) {
  const [a, m, d] = fechaISO.split('-').map(Number);
  const mes = MESES[m - 1];
  return `*Informe de noticias nacionales e internacionales del ${d} de ${mes[0].toUpperCase() + mes.slice(1)}, ${a}*`;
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
  s = s.replace(/(La entrada|The post|El post)\s.+?\s(se public[oó] primero en|apareci[oó] primero en|appeared first on)\s.+$/i, '');
  s = s.replace(RE_URL, '');
  s = s.replace(RE_EMOJI, '');
  s = s.replace(/\[\s*(…|\.\.\.|&hellip;)\s*\]/g, '');
  s = s.replace(/\s*(Leer más|Seguir leyendo|Continuar leyendo|Lee más)\.?\s*$/i, '');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

function recortar(s, max) {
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
    items.push({
      titulo: limpiar(etiqueta(b, ['title'])),
      bajada: limpiar(etiqueta(b, ['description', 'summary', 'content:encoded', 'content'])),
      link: link.trim(),
      fecha: Number.isFinite(fecha) ? fecha : null,
      categorias: [...b.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map(c => limpiar(c[1]).toLowerCase()),
    });
  }
  return items;
}

async function descargar(url) {
  const r = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/xml, text/xml, */*' },
    cf: { cacheTtl: 300 },
    redirect: 'follow',
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const txt = await r.text();
  return txt.length > MAX_BYTES_FEED ? txt.slice(0, MAX_BYTES_FEED) : txt;
}

async function leerFuente(f) {
  const errores = [];
  for (const url of f.urls) {
    try {
      const items = leerFeed(await descargar(url));
      if (items.length) return { items, url, errores };
      errores.push(`${url}: sin noticias`);
    } catch (e) {
      errores.push(`${url}: ${e.message}`);
    }
  }
  return { items: [], url: null, errores };
}

// ---------- Selección ----------
const PALABRAS_VACIAS = new Set('el la los las de del y en a un una que por con para se su sus al lo es como mas más tras sobre ante sin este esta'.split(' '));
function claves(t) {
  return new Set(t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !PALABRAS_VACIAS.has(w)));
}
function parecidas(a, b) {
  const A = claves(a), B = claves(b);
  if (!A.size || !B.size) return false;
  let comun = 0; for (const w of A) if (B.has(w)) comun++;
  return comun / Math.min(A.size, B.size) >= 0.6;
}

function seleccionar(f, items, ahora, yaElegidas) {
  const limite = ahora - VENTANA_HORAS * 3600 * 1000;
  const ruido = /(hor[oó]scopo|receta|loter[ií]a|resultados del sorteo|qu[eé] ver en|en vivo:|minuto a minuto|EN VIVO|cartelera)/i;
  let candidatos = items.filter(it => it.titulo && it.link
    && !(f.excluir && f.excluir.test(it.link))
    && !ruido.test(it.titulo)
    && (it.fecha == null || it.fecha >= limite));
  if (f.id === 'papa') {
    const papa = candidatos.filter(it => /(papa|pont[ií]fice|le[oó]n xiv|santo padre|[aá]ngelus|vaticano)/i.test(it.titulo + ' ' + it.bajada));
    if (papa.length) candidatos = papa;
  }
  if (f.incluir) {
    const pref = candidatos.filter(it => f.incluir.test(it.link));
    if (pref.length >= f.cantidad) candidatos = pref;
  }
  const elegidas = [];
  for (const it of candidatos) {
    if (elegidas.length >= f.cantidad) break;
    if ([...yaElegidas, ...elegidas].some(e => parecidas(e.titulo, it.titulo))) continue;
    elegidas.push({
      titulo: it.titulo.replace(/\s*[|–-]\s*(Infobae|CNN|RT|La Prensa|Confidencial|Vatican News)\s*$/i, ''),
      bajada: recortar(it.bajada && it.bajada !== it.titulo ? it.bajada : '', f.bajadaMax),
      fuente: f.nombre,
      link: it.link,
    });
  }
  return elegidas;
}

// ---------- Armado ----------
export function armarTexto(fechaISO, secciones) {
  const partes = [tituloInforme(fechaISO)];
  for (const nombre of ORDEN_SECCIONES) {
    const lista = secciones[nombre];
    if (!lista || !lista.length) continue;
    partes.push(`*${nombre}*`);
    partes.push(lista.map(n => (n.bajada ? `${n.titulo}\n${n.bajada}` : n.titulo)).join('\n\n'));
  }
  // Última pasada de seguridad: nada de emojis ni enlaces.
  return partes.join('\n\n').replace(RE_EMOJI, '').replace(RE_URL, '').replace(/[ \t]+\n/g, '\n').trim() + '\n';
}

export async function generarInforme(ahora = new Date()) {
  const fecha = fechaNicaragua(ahora);
  const resultados = await Promise.all(FUENTES.map(leerFuente));
  const secciones = {};
  const elegidasTodas = [];
  const estado = [];
  FUENTES.forEach((f, i) => {
    const r = resultados[i];
    const elegidas = seleccionar(f, r.items, ahora.getTime(), elegidasTodas);
    elegidasTodas.push(...elegidas);
    (secciones[f.seccion] ||= []).push(...elegidas);
    estado.push({ fuente: f.nombre, url: r.url, leidas: r.items.length, elegidas: elegidas.length, errores: r.errores });
  });
  const texto = armarTexto(fecha, secciones);
  // Los enlaces se guardan aparte (para revisar en la página), nunca en el texto a copiar.
  const noticias = elegidasTodas.map(n => ({ titulo: n.titulo, fuente: n.fuente, link: n.link }));
  return { fecha, texto, noticias, estado, total: elegidasTodas.length };
}

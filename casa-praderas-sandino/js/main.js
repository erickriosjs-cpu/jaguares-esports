// Casa 2G-6 · Praderas de Sandino
(() => {
  'use strict';

  // Datos de contacto: rellenar para activar los botones de WhatsApp y llamada.
  // whatsapp en formato internacional sin "+" ni espacios, p. ej. "50588887777".
  const CONTACTO = { whatsapp: '50587201455', telefono: '', correo: '' };
  // Avalúo: ruta del PDF dentro del sitio (p. ej. '/docs/avaluo.pdf'). Vacío = se pide por WhatsApp.
  const AVALUO = '/docs/avaluo-casa-2G-6.pdf';

  const EN = document.documentElement.lang === 'en';
  const tr = (es, en) => EN ? en : es;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Fotos ----------
  const CAP_EN = {"Fachada principal desde la calle": "Main façade from the street", "Fachada principal y portón vehicular": "Main façade and vehicle gate", "Vista frontal de la casa esquinera": "Front view of the corner house", "Vista frontal con jardín": "Front view with garden", "Fachada y jardín frontal": "Façade and front garden", "Esquina con portón vehicular": "Corner with vehicle gate", "Portón vehicular desde la esquina": "Vehicle gate from the corner", "Jardín frontal y verja": "Front garden and railing", "Verja frontal": "Front railing", "Jardín frontal": "Front garden", "Frente de la casa": "Front of the house", "Verja perimetral frontal": "Front perimeter railing", "Verja frontal y jardín": "Front railing and garden", "Verja y entrada peatonal": "Railing and pedestrian entrance", "Verja lateral": "Side railing", "Acceso peatonal principal": "Main pedestrian access", "Entrada peatonal con verja": "Pedestrian entrance with railing", "Puerta peatonal": "Pedestrian gate", "Portón visto desde adentro": "Gate seen from inside", "Corredor de entrada": "Entrance corridor", "Pasillo de acceso": "Access walkway", "Entrada principal de la casa 2G-6": "Main entrance of house 2G-6", "Puerta principal y ventanal": "Front door and window", "Puerta principal abierta": "Front door open", "Puerta principal": "Front door", "Ventana lateral": "Side window", "Pasillo lateral": "Side walkway", "Sala principal": "Living room", "Pasillo interior": "Interior hallway", "Cocina (pantry)": "Kitchen (pantry)", "Habitación principal con aire acondicionado": "Main bedroom with air conditioning", "Habitación": "Bedroom", "Puerta de habitación": "Bedroom door", "Baño completo": "Full bathroom", "Costado de la casa y patio": "Side of the house and yard", "Área de lavado": "Laundry area", "Área de lavado con lavandero": "Laundry area with washbasin", "Parte trasera de la casa": "Back of the house", "Patio lateral": "Side yard", "Patio y terreno adicional": "Yard and additional land", "Terreno adicional cercado": "Fenced additional land", "Terreno adicional": "Additional land", "Parte trasera y terreno adicional": "Back of the house and additional land", "Terreno adicional y muro": "Additional land and wall", "Patio trasero": "Backyard", "Detalle decorativo en la pared": "Decorative detail on the wall", "Jardín junto al muro": "Garden along the wall", "Muro perimetral": "Perimeter wall", "Muro perimetral con luminaria": "Perimeter wall with light fixture", "Muro y jardín lateral": "Wall and side garden", "Muro perimetral exterior": "Exterior perimeter wall"};
  const CATS = EN ? {
    fachada: 'Façade and corner', accesos: 'Access and entrance', interior: 'Interior', terreno: 'Yard and additional land', muro: 'Walls and garden',
  } : {
    fachada: 'Fachada y esquina',
    accesos: 'Accesos y entrada',
    interior: 'Interiores',
    terreno: 'Patio y terreno adicional',
    muro: 'Muro y jardín',
  };
  const F = [
    ['01', 'fachada', 'Fachada principal desde la calle'],
    ['02', 'fachada', 'Fachada principal y portón vehicular'],
    ['20', 'fachada', 'Vista frontal de la casa esquinera'],
    ['21', 'fachada', 'Vista frontal con jardín'],
    ['57', 'fachada', 'Fachada y jardín frontal'],
    ['49', 'fachada', 'Esquina con portón vehicular'],
    ['48', 'fachada', 'Portón vehicular desde la esquina'],
    ['11', 'fachada', 'Jardín frontal y verja'],
    ['12', 'fachada', 'Verja frontal'],
    ['13', 'fachada', 'Jardín frontal'],
    ['19', 'fachada', 'Jardín frontal y verja'],
    ['24', 'fachada', 'Frente de la casa'],
    ['51', 'fachada', 'Verja perimetral frontal'],
    ['52', 'fachada', 'Verja frontal y jardín'],
    ['58', 'fachada', 'Verja y entrada peatonal'],
    ['59', 'fachada', 'Verja lateral'],
    ['23', 'accesos', 'Acceso peatonal principal'],
    ['47', 'accesos', 'Entrada peatonal con verja'],
    ['50', 'accesos', 'Puerta peatonal'],
    ['26', 'accesos', 'Portón visto desde adentro'],
    ['25', 'accesos', 'Corredor de entrada'],
    ['07', 'accesos', 'Pasillo de acceso'],
    ['08', 'accesos', 'Pasillo de acceso'],
    ['09', 'accesos', 'Entrada principal de la casa 2G-6'],
    ['10', 'accesos', 'Puerta principal y ventanal'],
    ['61', 'accesos', 'Puerta principal abierta'],
    ['62', 'accesos', 'Puerta principal'],
    ['63', 'accesos', 'Ventana lateral'],
    ['64', 'accesos', 'Pasillo lateral'],
    ['68', 'interior', 'Sala principal'],
    ['34', 'interior', 'Pasillo interior'],
    ['42', 'interior', 'Cocina (pantry)'],
    ['37', 'interior', 'Habitación principal con aire acondicionado'],
    ['35', 'interior', 'Habitación'],
    ['36', 'interior', 'Puerta de habitación'],
    ['38', 'interior', 'Habitación'],
    ['39', 'interior', 'Habitación'],
    ['41', 'interior', 'Habitación'],
    ['40', 'interior', 'Baño completo'],
    ['03', 'terreno', 'Costado de la casa y patio'],
    ['04', 'terreno', 'Área de lavado'],
    ['05', 'terreno', 'Área de lavado con lavandero'],
    ['06', 'terreno', 'Parte trasera de la casa'],
    ['43', 'terreno', 'Patio lateral'],
    ['44', 'terreno', 'Patio y terreno adicional'],
    ['45', 'terreno', 'Terreno adicional cercado'],
    ['46', 'terreno', 'Patio lateral'],
    ['27', 'terreno', 'Terreno adicional'],
    ['28', 'terreno', 'Terreno adicional'],
    ['29', 'terreno', 'Parte trasera y terreno adicional'],
    ['30', 'terreno', 'Terreno adicional y muro'],
    ['32', 'terreno', 'Patio trasero'],
    ['33', 'terreno', 'Patio trasero'],
    ['66', 'terreno', 'Terreno adicional'],
    ['67', 'terreno', 'Parte trasera de la casa'],
    ['31', 'terreno', 'Detalle decorativo en la pared'],
    ['14', 'muro', 'Jardín junto al muro'],
    ['15', 'muro', 'Muro perimetral'],
    ['16', 'muro', 'Muro perimetral'],
    ['17', 'muro', 'Muro perimetral con luminaria'],
    ['18', 'muro', 'Muro y jardín lateral'],
    ['53', 'muro', 'Muro perimetral exterior'],
    ['54', 'muro', 'Muro perimetral exterior'],
    ['55', 'muro', 'Muro perimetral exterior'],
  ].map(([n, cat, txt]) => ({ n, cat, txt: EN ? (CAP_EN[txt] || txt) : txt, chica: `/img/fotos/${n}-640.webp`, grande: `/img/fotos/${n}-1600.webp` }));
  const porNum = Object.fromEntries(F.map(f => [f.n, f]));

  // ---------- Menú ----------
  const menuBtn = $('#menuBtn'), menu = $('#menu');
  menuBtn.addEventListener('click', () => {
    const abierto = menu.classList.toggle('abierto');
    menuBtn.setAttribute('aria-expanded', abierto);
  });
  $$('a', menu).forEach(a => a.addEventListener('click', () => { menu.classList.remove('abierto'); menuBtn.setAttribute('aria-expanded', false); }));
  const barra = $('#barra');
  const alScroll = () => barra.classList.toggle('solida', scrollY > 40);
  addEventListener('scroll', alScroll, { passive: true }); alScroll();

  // ---------- Portada (carrusel) ----------
  const pf = $$('#portadaFotos img'), puntos = $('#portadaPuntos');
  let pi = 0, pTimer;
  pf.forEach((_, i) => { const b = document.createElement('span'); if (!i) b.className = 'activo'; puntos.append(b); });
  const irPortada = i => {
    const img = pf[i]; if (img.dataset.src) { if (img.dataset.srcset) { img.srcset = img.dataset.srcset; delete img.dataset.srcset; } img.src = img.dataset.src; delete img.dataset.src; }
    pf[pi].classList.remove('activa'); puntos.children[pi].classList.remove('activo');
    pi = i; pf[pi].classList.add('activa'); puntos.children[pi].classList.add('activo');
  };
  if (!reducir) pTimer = setInterval(() => irPortada((pi + 1) % pf.length), 5500);

  // ---------- Contadores ----------
  const contar = el => {
    const fin = parseFloat(el.dataset.contar), dec = +(el.dataset.dec || 0), t0 = performance.now();
    const paso = t => { const p = Math.min(1, (t - t0) / 1200), v = fin * (1 - Math.pow(1 - p, 3)); el.textContent = v.toFixed(dec); if (p < 1) requestAnimationFrame(paso); };
    if (!reducir) requestAnimationFrame(paso);
  };
  $$('[data-contar]').forEach(contar);

  // ---------- Revelado al hacer scroll ----------
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { threshold: .12 });
  $$('.revelar').forEach(el => io.observe(el));

  // ---------- Área: m² / varas² ----------
  const AREA = EN ? { m2: ['229.41', 'm²', '325.39 square varas'], v2: ['325.39', 'varas²', '229.41 square meters'] } : { m2: ['229.41', 'm²', '325.39 varas cuadradas'], v2: ['325.39', 'varas²', '229.41 metros cuadrados'] };
  $$('.interruptor button').forEach(b => b.addEventListener('click', () => {
    $$('.interruptor button').forEach(x => { x.classList.toggle('activo', x === b); x.setAttribute('aria-pressed', x === b); });
    const [v, u, o] = AREA[b.dataset.unidad];
    $('#areaValor').textContent = v; $('#areaUnidad').textContent = u; $('#areaOtra').textContent = o;
  }));


  // ---------- Plano: resaltar linderos ----------
  const resaltar = l => $$('[data-linea]').forEach(el => el.classList.toggle('activo', el.dataset.linea === l));
  $$('.pl-lado, .derrotero tbody tr').forEach(el => {
    const l = el.dataset.linea;
    el.addEventListener('mouseenter', () => resaltar(l));
    el.addEventListener('focus', () => resaltar(l));
    el.addEventListener('click', () => resaltar(l));
  });
  $('#plano').addEventListener('mouseleave', () => resaltar(null));
  const verCoord = $('#verCoord');
  verCoord.addEventListener('click', () => {
    const on = $('.derrotero').classList.toggle('con-coord');
    verCoord.setAttribute('aria-pressed', on);
    verCoord.textContent = on ? tr('Ocultar coordenadas', 'Hide coordinates') : tr('Mostrar coordenadas', 'Show coordinates');
  });


  // ---------- Plano interno ----------
  const AMB = {"sala": {"nombre": "Sala y comedor", "area": 12.5, "fotos": ["68", "34"], "texto": "Ambiente principal con sala y comedor, piso de cerámica y cielo raso. Dos tomacorrientes.", "medidas": "5.24 × 2.38 m"}, "cocina": {"nombre": "Cocina (pantry)", "area": 5.2, "fotos": ["42"], "texto": "Cocina tipo pantry integrada al comedor.", "medidas": "2.17 × 2.38 m"}, "pasillo": {"nombre": "Pasillo", "area": null, "fotos": ["34"], "texto": "Pasillo que conecta la sala con los dormitorios y el baño.", "medidas": "1.38 × 1.67 m"}, "dorm1": {"nombre": "Dormitorio 1", "area": 9.8, "fotos": ["37", "35", "38", "39", "41", "36"], "texto": "Dormitorio con ventana corrediza de aluminio y vidrio y 2 tomacorrientes. Uno de los tres dormitorios, el principal, tiene aire acondicionado.", "medidas": "2.78 × 3.52 m"}, "bano": {"nombre": "Baño", "area": 2.4, "fotos": ["40"], "texto": "Baño completo: inodoro, lavamanos y ducha con división corrediza; paredes con enchape de cerámica.", "medidas": "1.24 × 1.93 m"}, "dorm2": {"nombre": "Dormitorio 2", "area": 8.5, "fotos": ["37", "35", "38", "39", "41", "36"], "texto": "Dormitorio con ventana corrediza de aluminio y vidrio y 2 tomacorrientes. Uno de los tres dormitorios, el principal, tiene aire acondicionado.", "medidas": "2.99 × 2.85 m"}, "dorm3": {"nombre": "Dormitorio 3", "area": 9.0, "fotos": ["37", "35", "38", "39", "41", "36"], "texto": "Dormitorio con ventana corrediza de aluminio y vidrio y 2 tomacorrientes. Uno de los tres dormitorios, el principal, tiene aire acondicionado.", "medidas": "2.95 × 3.05 m"}, "porche": {"nombre": "Porche", "area": 3.6, "fotos": ["09", "10", "61"], "texto": "Porche techado en la entrada principal.", "medidas": "1.22 × 2.93 m"}, "lavado": {"nombre": "Lavandería", "area": 4.8, "fotos": ["05", "04"], "texto": "Área de lavado independiente con lavandero (5.06 m²).", "medidas": "2.13 × 2.24 m"}, "emb1": {"nombre": "Embaldosado de entrada", "area": 5.5, "fotos": ["25", "07", "08"], "texto": "Embaldosado rústico de acceso peatonal.", "medidas": "1.87 × 2.97 m"}, "terreno": {"nombre": "Terreno adicional", "area": null, "sub": "Esquina del lote, junto a la Calle No 10", "fotos": ["44", "45", "27", "28", "29", "30", "66"], "texto": "Terreno adicional cercado por el muro perimetral, con espacio libre para patio, jardín o futuras ampliaciones.", "medidas": null}, "emb2": {"nombre": "Embaldosado y huellas", "area": 6.8, "fotos": ["64", "26"], "texto": "Embaldosado frente a los dormitorios y huellas vehiculares.", "medidas": "1.87 × 3.62 m"}};

  if (EN) { const AE = {"sala": ["Living and dining room", "Main room with living and dining areas, ceramic floor and ceiling. Two outlets."], "cocina": ["Kitchen (pantry)", "Pantry-style kitchen open to the dining area."], "pasillo": ["Hallway", "Hallway connecting the living room with the bedrooms and bathroom."], "dorm1": ["Bedroom 1", "Bedroom with sliding aluminum-and-glass window and 2 outlets. One of the three bedrooms, the main one, has air conditioning."], "dorm2": ["Bedroom 2", "Bedroom with sliding aluminum-and-glass window and 2 outlets. One of the three bedrooms, the main one, has air conditioning."], "dorm3": ["Bedroom 3", "Bedroom with sliding aluminum-and-glass window and 2 outlets. One of the three bedrooms, the main one, has air conditioning."], "bano": ["Bathroom", "Full bathroom: toilet, sink and shower with sliding door; ceramic-tiled walls."], "porche": ["Porch", "Covered porch at the main entrance."], "lavado": ["Laundry room", "Separate laundry area with washbasin (5.06 m²)."], "emb1": ["Entrance paving", "Rustic paving at the pedestrian entrance."], "emb2": ["Paving and driveway", "Paving in front of the bedrooms and driveway strips."], "terreno": ["Additional land", "Additional land enclosed by the perimeter wall, with open space for a yard, garden or future additions."]}; for (const k in AE) { AMB[k].nombre = AE[k][0]; AMB[k].texto = AE[k][1]; } }
  const ambG = $$('.in-amb');
  const elegirAmb = id => {
    const a = AMB[id]; if (!a) return;
    ambG.forEach(g => g.classList.toggle('activo', g.dataset.amb === id));
    $('#ambNombre').textContent = a.nombre;
    $('#ambMedidas').textContent = a.sub ? tr(a.sub, 'Corner of the lot, next to Calle No 10') : a.area ? `≈ ${a.medidas} · ≈ ${a.area.toString().replace('.', '.')} m²` : tr('Circulación entre ambientes', 'Circulation between rooms');
    $('#ambTexto').textContent = a.texto;
    const fotos = a.fotos.map(n => porNum[n]).filter(Boolean), cont = $('#ambFotos');
    cont.innerHTML = '';
    fotos.forEach((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${tr('Ampliar', 'Enlarge')}: ${f.txt}`); b.innerHTML = `<img src="${f.chica}" alt="" loading="lazy">`; b.addEventListener('click', () => abrir(fotos, i)); cont.append(b); });
  };
  ambG.forEach(g => {
    g.addEventListener('click', () => elegirAmb(g.dataset.amb));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegirAmb(g.dataset.amb); } });
  });
  elegirAmb('sala');

  // ---------- Pestañas ----------
  const tabs = $$('[role=tab]');
  const activar = t => {
    tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
    $$('.revelar', $('#' + t.getAttribute('aria-controls'))).forEach(el => el.classList.add('visto'));
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => activar(t));
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); activar(n); }
    });
  });

  // Tarjetas de espacios abren el visor con sus fotos
  $$('.tarjeta').forEach(t => {
    t.tabIndex = 0; t.setAttribute('role', 'button'); const ti = $('img', t); if (ti) ti.alt = '';
    const lista = t.dataset.fotos.split(',').map(n => porNum[n.trim()]).filter(Boolean);
    t.setAttribute('aria-label', `${$('h3', t).textContent}, ${tr('ver', 'view')} ${lista.length} ${tr('foto', 'photo')}${lista.length > 1 ? 's' : ''}`);
    const abrirT = () => abrir(lista, 0);
    t.addEventListener('click', abrirT);
    t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirT(); } });
  });

  // ---------- Comparador antes/después ----------
  const rango = $('#compararRango'), arriba = $('#compararArriba'), linea = $('#compararLinea');
  const mover = () => { arriba.style.clipPath = `inset(0 ${100 - rango.value}% 0 0)`; linea.style.left = rango.value + '%'; };
  rango.addEventListener('input', mover); mover();

  // ---------- Galería ----------
  const grid = $('#galeriaGrid'), filtros = $('#filtros');
  let filtro = 'todas';
  const visibles = () => filtro === 'todas' ? F : F.filter(f => f.cat === filtro);
  const contarCat = c => F.filter(f => f.cat === c).length;
  [['todas', `${tr('Todas', 'All')} (${F.length})`], ...Object.entries(CATS).map(([k, v]) => [k, `${v} (${contarCat(k)})`])].forEach(([k, v], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = v; b.dataset.cat = k;
    b.setAttribute('aria-pressed', i === 0); if (!i) b.classList.add('activo');
    b.addEventListener('click', () => { filtro = k; $$('button', filtros).forEach(x => { x.classList.toggle('activo', x === b); x.setAttribute('aria-pressed', x === b); }); pintar(); });
    filtros.append(b);
  });
  const pintar = () => {
    grid.innerHTML = '';
    visibles().forEach((f, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'foto';
      b.setAttribute('aria-label', `${tr('Ampliar', 'Enlarge')}: ${f.txt}`);
      b.innerHTML = `<img loading="lazy" src="${f.chica}" alt=""><span>${f.txt}</span>`;
      b.style.animationDelay = Math.min(i, 20) * 25 + 'ms';
      b.addEventListener('click', () => abrir(visibles(), i));
      grid.append(b);
    });
  };
  pintar();
  $$('[data-abrir-categoria]').forEach(b => b.addEventListener('click', () => abrir(F.filter(f => f.cat === b.dataset.abrirCategoria), 0)));

  // ---------- Visor ----------
  const visor = $('#visor'), vImg = $('#visorImg'), vTxt = $('#visorTexto'), vCta = $('#visorCuenta'), tiras = $('#visorTiras');
  let vl = [], vi = 0, foco = null;
  const mostrar = i => {
    vi = (i + vl.length) % vl.length; const f = vl[vi];
    vImg.classList.remove('lista'); vImg.src = f.grande; vImg.alt = f.txt;
    vTxt.textContent = f.txt; vCta.textContent = `${vi + 1} / ${vl.length}`;
    $$('button', tiras).forEach((b, k) => b.classList.toggle('activo', k === vi));
    tiras.children[vi]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reducir ? 'auto' : 'smooth' });
    [vi + 1, vi - 1].forEach(k => { const p = vl[(k + vl.length) % vl.length]; if (p) new Image().src = p.grande; });
  };
  vImg.addEventListener('load', () => vImg.classList.add('lista'));
  function abrir(lista, i) {
    vl = lista; foco = document.activeElement;
    tiras.innerHTML = '';
    vl.forEach((f, k) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${tr('Foto', 'Photo')} ${k + 1}`); b.innerHTML = `<img src="${f.chica}" alt="" loading="lazy">`; b.addEventListener('click', () => mostrar(k)); tiras.append(b); });
    tiras.hidden = vl.length < 2; $('#visorAnt').hidden = $('#visorSig').hidden = vl.length < 2;
    visor.hidden = false; document.body.classList.add('sin-scroll');
    mostrar(i); $('#visorCerrar').focus();
  }
  const cerrar = () => { visor.hidden = true; document.body.classList.remove('sin-scroll'); foco?.focus(); };
  $('#visorCerrar').addEventListener('click', cerrar);
  $('#visorAnt').addEventListener('click', () => mostrar(vi - 1));
  $('#visorSig').addEventListener('click', () => mostrar(vi + 1));
  visor.addEventListener('click', e => { if (e.target === visor) cerrar(); });
  addEventListener('keydown', e => {
    if (visor.hidden) return;
    if (e.key === 'Escape') cerrar();
    else if (e.key === 'ArrowRight') mostrar(vi + 1);
    else if (e.key === 'ArrowLeft') mostrar(vi - 1);
    else if (e.key === 'Tab') { const f = $$('button:not([hidden])', visor).filter(b => b.offsetParent); const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
  let x0 = null;
  visor.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  visor.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 45) mostrar(vi + (dx < 0 ? 1 : -1)); x0 = null; });

  // ---------- Avalúo ----------
  const av = $('#avaluoAcciones');
  if (AVALUO) av.innerHTML = `<a class="btn" href="${AVALUO}" download>${tr('Descargar avalúo (PDF, 1.7 MB)', 'Download appraisal (PDF, 1.7 MB, Spanish)')}</a> <a class="btn btn-claro" href="${AVALUO}" target="_blank" rel="noopener">${tr('Ver en el navegador', 'Open in browser')}</a>`;
  else av.innerHTML = `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${CONTACTO.whatsapp}?text=${encodeURIComponent('Hola, ¿me pueden enviar el avalúo de la casa 2G-6 en Praderas de Sandino?')}">${tr('Solicitar el avalúo por WhatsApp', 'Request the appraisal on WhatsApp')}</a>`;

  // ---------- Agendar visita ----------
  const form = $('#citaForm');
  if (form) {
    const hoy = new Date(); const man = new Date(hoy.getTime() + 864e5);
    const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    form.fecha.min = iso(man);
    const loc = EN ? 'en-US' : 'es-NI';
    const fechaTxt = v => new Date(v + 'T12:00').toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const etiqueta = (name) => { const el = form.querySelector(`[name="${name}"]:checked`) || form[name]; if (!el) return ''; if (el.tagName === 'SELECT') return el.options[el.selectedIndex]?.text || ''; return el.dataset.txt || el.value; };
    const datos = () => {
      const f = new FormData(form);
      return { nombre: (f.get('nombre') || '').trim(), tel: (f.get('telefono') || '').trim(), correo: (f.get('correo') || '').trim(), fecha: f.get('fecha'), hora: f.get('hora'), modalidad: etiqueta('modalidad'), personas: f.get('personas'), interes: etiqueta('interes'), nota: (f.get('nota') || '').trim() };
    };
    const resumen = $('#citaResumen');
    const pintarResumen = () => {
      const d = datos();
      const fila = (k, v) => v ? `<div><dt>${k}</dt><dd>${v.replace(/</g, '&lt;')}</dd></div>` : '';
      resumen.innerHTML = fila(tr('Fecha', 'Date'), d.fecha ? fechaTxt(d.fecha) : '') + fila(tr('Hora', 'Time'), d.hora ? etiqueta('hora') : '') + fila(tr('Modalidad', 'Type'), d.modalidad) + fila(tr('Personas', 'People'), d.personas) + fila(tr('Interés', 'Purchase'), d.interes) + fila(tr('Nombre', 'Name'), d.nombre) + fila(tr('Teléfono', 'Phone'), d.tel);
      if (!resumen.innerHTML) resumen.innerHTML = `<p class="cita-vacia">${tr('Completa el formulario para ver el resumen de tu cita.', 'Fill in the form to see your appointment summary.')}</p>`;
    };
    form.addEventListener('input', pintarResumen); form.addEventListener('change', pintarResumen); pintarResumen();
    const mensaje = d => [
      tr('Hola, quiero agendar una visita a la casa 2G-6 en Praderas de Sandino (US$ 78,000).', 'Hello, I would like to schedule a visit to house 2G-6 in Praderas de Sandino (US$ 78,000).'),
      '',
      `• ${tr('Nombre', 'Name')}: ${d.nombre}`,
      `• ${tr('Teléfono', 'Phone')}: ${d.tel}`,
      d.correo ? `• ${tr('Correo', 'Email')}: ${d.correo}` : null,
      `• ${tr('Fecha', 'Date')}: ${fechaTxt(d.fecha)}`,
      `• ${tr('Hora', 'Time')}: ${etiqueta('hora')}`,
      `• ${tr('Modalidad', 'Type')}: ${d.modalidad}`,
      `• ${tr('Personas', 'People')}: ${d.personas}`,
      `• ${tr('Interés de compra', 'Purchase plan')}: ${d.interes}`,
      d.nota ? `• ${tr('Comentarios', 'Comments')}: ${d.nota}` : null,
    ].filter(x => x !== null).join('\n');
    const ics = d => {
      const [h, m] = d.hora.split(':'); const ini = d.fecha.replace(/-/g, '') + 'T' + h + m + '00';
      const finH = String(+h + 1).padStart(2, '0'); const fin = d.fecha.replace(/-/g, '') + 'T' + finH + m + '00';
      const txt = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Casa 2G-6//ES', 'BEGIN:VEVENT',
        'UID:' + Date.now() + '@casa-praderas-sandino.pages.dev', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
        'DTSTART;TZID=America/Managua:' + ini, 'DTEND;TZID=America/Managua:' + fin,
        'SUMMARY:' + tr('Visita casa 2G-6 Praderas de Sandino (por confirmar)', 'Visit house 2G-6 Praderas de Sandino (to be confirmed)'),
        'LOCATION:' + tr('Residencial Praderas de Sandino, Quinta Etapa, casa 2G-6, Ciudad Sandino', 'Residencial Praderas de Sandino, 5th Stage, house 2G-6, Ciudad Sandino, Nicaragua'),
        'GEO:12.156570;-86.343232',
        'DESCRIPTION:' + tr('WhatsApp: +505 8720-1455 · https://casa-praderas-sandino.pages.dev', 'WhatsApp: +505 8720-1455 · https://casa-praderas-sandino.pages.dev/en/'),
        'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'visita-casa-2G-6.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    };
    const listo = $('#citaListo');
    form.addEventListener('submit', e => {
      e.preventDefault(); if (!form.reportValidity()) return;
      const d = datos();
      open(`https://wa.me/${CONTACTO.whatsapp}?text=${encodeURIComponent(mensaje(d))}`, '_blank', 'noopener');
      listo.hidden = false; listo.scrollIntoView({ block: 'nearest', behavior: reducir ? 'auto' : 'smooth' });
    });
    $('#citaCalendario').addEventListener('click', () => { if (form.reportValidity()) ics(datos()); });
  }

  // ---------- Compartir ----------
  const URL_SITIO = EN ? 'https://casa-praderas-sandino.pages.dev/en/' : 'https://casa-praderas-sandino.pages.dev/';
  const TXT_COMP = tr('Casa esquinera en venta en Praderas de Sandino, US$ 78,000. Mira las fotos y el plano:', 'Corner house for sale in Praderas de Sandino, Nicaragua, US$ 78,000. See photos and floor plan:');
  $$('[data-compartir]').forEach(b => b.addEventListener('click', async () => {
    const tipo = b.dataset.compartir;
    if (tipo === 'whatsapp') open(`https://wa.me/?text=${encodeURIComponent(TXT_COMP + ' ' + URL_SITIO)}`, '_blank', 'noopener');
    else if (tipo === 'facebook') open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(URL_SITIO)}`, '_blank', 'noopener,width=640,height=560');
    else if (tipo === 'copiar') { try { await navigator.clipboard.writeText(URL_SITIO); const o = b.textContent; b.textContent = tr('¡Enlace copiado!', 'Link copied!'); setTimeout(() => b.textContent = o, 2200); } catch { prompt(tr('Copia el enlace:', 'Copy the link:'), URL_SITIO); } }
    else if (tipo === 'nativo') { try { await navigator.share({ title: document.title, text: TXT_COMP, url: URL_SITIO }); } catch { } }
  }));
  const nat = $('[data-compartir="nativo"]'); if (nat && !navigator.share) nat.hidden = true;

  // ---------- Preguntas frecuentes: una abierta a la vez ----------
  $$('.faq details').forEach(d => d.addEventListener('toggle', () => { if (d.open) $$('.faq details').forEach(o => { if (o !== d) o.open = false; }); }));
})();


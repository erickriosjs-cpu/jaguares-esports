// Casa 2G-6 · Praderas de Sandino
(() => {
  'use strict';

  // Datos de contacto: rellenar para activar los botones de WhatsApp y llamada.
  // whatsapp en formato internacional sin "+" ni espacios, p. ej. "50588887777".
  const CONTACTO = { whatsapp: '', telefono: '', correo: '' };

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Fotos ----------
  const CATS = {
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
  ].map(([n, cat, txt]) => ({ n, cat, txt, chica: `/img/fotos/${n}-640.webp`, grande: `/img/fotos/${n}-1600.webp` }));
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
    const img = pf[i]; if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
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
  const AREA = { m2: ['229.41', 'm²', '325.39 varas cuadradas'], v2: ['325.39', 'varas²', '229.41 metros cuadrados'] };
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
    verCoord.textContent = on ? 'Ocultar coordenadas' : 'Mostrar coordenadas';
  });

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
    t.tabIndex = 0; t.setAttribute('role', 'button');
    const lista = t.dataset.fotos.split(',').map(n => porNum[n.trim()]).filter(Boolean);
    t.setAttribute('aria-label', `${$('h3', t).textContent}: ver ${lista.length} foto${lista.length > 1 ? 's' : ''}`);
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
  [['todas', `Todas (${F.length})`], ...Object.entries(CATS).map(([k, v]) => [k, `${v} (${contarCat(k)})`])].forEach(([k, v], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = v; b.dataset.cat = k;
    b.setAttribute('aria-pressed', i === 0); if (!i) b.classList.add('activo');
    b.addEventListener('click', () => { filtro = k; $$('button', filtros).forEach(x => { x.classList.toggle('activo', x === b); x.setAttribute('aria-pressed', x === b); }); pintar(); });
    filtros.append(b);
  });
  const pintar = () => {
    grid.innerHTML = '';
    visibles().forEach((f, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'foto';
      b.setAttribute('aria-label', `Ampliar: ${f.txt}`);
      b.innerHTML = `<img loading="lazy" src="${f.chica}" alt="${f.txt}"><span>${f.txt}</span>`;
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
    vl.forEach((f, k) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Foto ${k + 1}`); b.innerHTML = `<img src="${f.chica}" alt="" loading="lazy">`; b.addEventListener('click', () => mostrar(k)); tiras.append(b); });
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

  // ---------- Mapa (se carga al tocar) ----------
  $('#mapaCargar').addEventListener('click', () => {
    $('#mapa').innerHTML = '<iframe title="Mapa de Residencial Praderas de Sandino" src="https://maps.google.com/maps?q=Residencial%20Praderas%20de%20Sandino%2C%20Managua&z=15&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>';
  });

  // ---------- Calculadora ----------
  const usd = v => 'US$ ' + Math.round(v).toLocaleString('es-NI');
  const calc = () => {
    const P = +$('#cPrecio').value || 0, pr = +$('#cPrima').value, n = +$('#cPlazo').value, t = +$('#cTasa').value;
    $('#oPrima').textContent = pr + '%'; $('#oPlazo').textContent = n + ' años'; $('#oTasa').textContent = t + '%';
    if (!P) { $('#rCuota').textContent = $('#rPrima').textContent = $('#rMonto').textContent = '—'; return; }
    const prima = P * pr / 100, M = P - prima, r = t / 1200, k = n * 12;
    const cuota = r ? M * r / (1 - Math.pow(1 + r, -k)) : M / k;
    $('#rCuota').textContent = usd(cuota); $('#rPrima').textContent = usd(prima); $('#rMonto').textContent = usd(M);
  };
  $$('#calcForm input').forEach(i => i.addEventListener('input', calc)); calc();

  // ---------- Contacto ----------
  const form = $('#contactoForm'), cb = $('#contactoBotones');
  const textoMsj = () => {
    const d = new FormData(form), dia = d.get('dia');
    let t = d.get('mensaje') || '';
    if (dia) t += `\nDía preferido para visitar: ${new Date(dia + 'T12:00').toLocaleDateString('es-NI', { weekday: 'long', day: 'numeric', month: 'long' })}.`;
    if (d.get('nombre')) t += `\n— ${d.get('nombre')}`;
    return t;
  };
  const boton = (txt, clase, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + clase; b.textContent = txt; b.addEventListener('click', () => { if (!form.reportValidity()) return; fn(); }); cb.append(b); };
  if (CONTACTO.whatsapp) boton('Enviar por WhatsApp', 'btn-wa', () => open(`https://wa.me/${CONTACTO.whatsapp}?text=${encodeURIComponent(textoMsj())}`, '_blank', 'noopener'));
  if (CONTACTO.correo) boton('Enviar por correo', 'btn-claro', () => { location.href = `mailto:${CONTACTO.correo}?subject=${encodeURIComponent('Casa 2G-6 Praderas de Sandino')}&body=${encodeURIComponent(textoMsj())}`; });
  if (CONTACTO.telefono) { const a = document.createElement('a'); a.className = 'btn btn-claro'; a.href = 'tel:+' + CONTACTO.telefono; a.textContent = 'Llamar'; cb.append(a); }
  if (!cb.children.length) boton('Copiar mensaje', 'btn-claro', async () => { try { await navigator.clipboard.writeText(textoMsj()); cb.querySelector('button').textContent = 'Mensaje copiado'; } catch { } });
})();

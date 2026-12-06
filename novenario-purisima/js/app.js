(function () {
  'use strict';
  var D = window.NOVENA;
  var CANTOS = D.cantos;
  var $ = function (s) { return document.querySelector(s); };

  /* ---------- utilidades ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) {
    return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }
  // Resalta las palabras buscadas sin importar tildes ni mayúsculas
  function resaltar(texto, palabras) {
    if (!palabras.length) return esc(texto);
    var n = norm(texto), marcas = [];
    palabras.forEach(function (p) {
      var i = 0;
      while ((i = n.indexOf(p, i)) !== -1) { marcas.push([i, i + p.length]); i += p.length; }
    });
    if (!marcas.length) return esc(texto);
    marcas.sort(function (a, b) { return a[0] - b[0]; });
    var out = '', pos = 0;
    marcas.forEach(function (m) {
      if (m[0] < pos) return;
      out += esc(texto.slice(pos, m[0])) + '<mark>' + esc(texto.slice(m[0], m[1])) + '</mark>';
      pos = m[1];
    });
    return out + esc(texto.slice(pos));
  }
  function lineas(c) {
    return c.letra.split('\n').filter(function (l) { return l.trim() && !/^\[.*\]$/.test(l.trim()); });
  }

  /* ---------- conteo de visitas (sin datos personales) ---------- */
  var vid = '';
  try { vid = localStorage.getItem('vid') || ''; if (!vid) { vid = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('vid', vid); } } catch (e) {}
  function contar(t, c) {
    if (!/\.pages\.dev$|novenario/.test(location.hostname)) return;
    var cuerpo = JSON.stringify({ t: t, c: c || '', vid: vid });
    try {
      if (navigator.sendBeacon) navigator.sendBeacon('/api/v', new Blob([cuerpo], { type: 'text/plain' }));
      else fetch('/api/v', { method: 'POST', body: cuerpo, keepalive: true });
    } catch (e) {}
  }
  var ultimo = '';

  /* ---------- tamaño de letra ---------- */
  var tam = parseFloat(localStorage.getItem('tam')) || 1;
  function aplicarTam() { document.documentElement.style.setProperty('--tam', tam); }
  aplicarTam();
  document.querySelectorAll('[data-tam]').forEach(function (b) {
    b.addEventListener('click', function () {
      tam = Math.min(1.5, Math.max(0.85, Math.round((tam + 0.1 * b.dataset.tam) * 100) / 100));
      localStorage.setItem('tam', tam); aplicarTam();
    });
  });

  /* ---------- lista + buscador ---------- */
  var modo = 'cantos';
  var input = $('#buscar'), limpiar = $('#limpiar');
  input.value = sessionStorage.getItem('q') || '';

  function pintarLista() {
    var q = input.value.trim();
    sessionStorage.setItem('q', q);
    limpiar.hidden = !q;
    var palabras = norm(q).split(/\s+/).filter(Boolean);
    var res = CANTOS.map(function (c, i) {
      var hay = norm(c.titulo + ' ' + c.letra + ' ' + (c.nota || ''));
      var ok = palabras.every(function (p) { return hay.indexOf(p) !== -1; });
      return ok ? { c: c, i: i } : null;
    }).filter(Boolean);

    var html = res.map(function (r) {
      var c = r.c, ls = lineas(c), frag = ls[0];
      if (palabras.length) {
        var enc = ls.filter(function (l) { return palabras.some(function (p) { return norm(l).indexOf(p) !== -1; }); });
        if (enc.length) frag = enc[0];
      }
      var href = (modo === 'acordes' ? '#acorde-' : '#canto-') + c.id;
      var chip = modo === 'acordes'
        ? (c.acordes ? '<span class="chip si">Con acordes</span>' : '<span class="chip no">Sin acordes por ahora</span>')
        : '';
      return '<li><a href="' + href + '"><span class="num">' + (r.i + 1) + '</span><span>' +
        '<span class="t">' + resaltar(c.titulo, palabras) + '</span>' +
        '<span class="p">' + resaltar(frag, palabras) + '…</span>' + chip + '</span></a></li>';
    }).join('');

    $('#lista').innerHTML = html || '<li class="vacio">No encontramos ningún canto con «' + esc(q) + '». Probá con otra palabra.</li>';
    $('#conteo').textContent = q
      ? (res.length === 1 ? '1 canto encontrado' : res.length + ' cantos encontrados')
      : CANTOS.length + ' cantos';
  }
  input.addEventListener('input', pintarLista);
  limpiar.addEventListener('click', function () { input.value = ''; pintarLista(); input.focus(); });

  /* ---------- canto ---------- */
  function pintarLetra(c) {
    var etq = null;
    return c.letra.split(/\n\s*\n/).map(function (bloque) {
      var ls = bloque.split('\n');
      var html = '';
      while (ls.length && /^\[.*\]$/.test(ls[0].trim())) { etq = ls.shift().trim().slice(1, -1); }
      var esCoro = etq === 'Coro';
      if (etq) html += '<span class="etq">' + esc(etq) + '</span>';
      etq = null;
      return '<p class="estrofa' + (esCoro ? ' coro' : '') + '">' + html + ls.map(esc).join('<br>') + '</p>';
    }).join('');
  }

  var RE_AC = /^(\(?([A-G]|DO|RE|MI|FA|SOL|LA|SI)(#|b)?(m|maj|min|dim|aug|sus)?\d*(\/[A-G](#|b)?)?\)?|-|\/\/?|x\d)$/;
  function esLineaAcordes(l) {
    var t = l.trim().split(/\s+/).filter(Boolean);
    if (!t.length) return false;
    if (/^Intermedio\b/i.test(l.trim())) return true;
    return t.every(function (x) { return RE_AC.test(x); });
  }
  function pintarAcordes(txt) {
    return txt.split('\n').map(function (l) {
      return esLineaAcordes(l) ? '<span class="ac">' + esc(l) + '</span>' : esc(l);
    }).join('\n');
  }

  function verCanto(id, conAcordes) {
    var i = CANTOS.findIndex(function (c) { return c.id === id; });
    if (i < 0) { location.hash = '#cantos'; return; }
    var c = CANTOS[i];
    var clave = (conAcordes ? 'a:' : 'c:') + c.id;
    if (clave !== ultimo) { ultimo = clave; contar(conAcordes ? 'acordes' : 'canto', c.id); }
    mostrar('v-canto', conAcordes ? 'acordes' : 'cantos');
    document.title = c.titulo + (conAcordes ? ' · Acordes' : '') + ' · Novenario a La Purísima';
    $('#volver').href = conAcordes ? '#acordes' : '#cantos';
    $('#volver').textContent = conAcordes ? '← Todos los acordes' : '← Todos los cantos';
    $('#canto-titulo').textContent = c.titulo;
    $('#canto-nota').textContent = c.nota || '';
    $('#canto-nota').hidden = !c.nota;

    var cambio = '', cuerpo = '', fuente = '';
    if (!conAcordes) {
      cambio = c.acordes ? '<a href="#acorde-' + c.id + '">🎸 Ver con acordes</a>' : '';
      cuerpo = pintarLetra(c);
    } else {
      cambio = '<a href="#canto-' + c.id + '">📖 Ver solo la letra</a>';
      if (c.acordes) {
        cuerpo = '<pre class="acordes">' + pintarAcordes(c.acordes.texto) + '</pre>';
        fuente = 'Acordes tal como aparecen en <a href="' + esc(c.acordes.url) + '" target="_blank" rel="noopener nofollow">' +
          esc(c.acordes.fuente) + ' · «' + esc(c.acordes.titulo_fuente) + '»</a>. El coro se escribe completo cada vez que se canta, con los mismos acordes de la fuente. La letra de la fuente puede variar un poco de la del folleto.';
      } else {
        cuerpo = '<p class="sin-acordes">Todavía no encontramos los acordes de este canto en una fuente confiable de internet, así que preferimos no inventarlos. Podés cantarlo con la letra.</p>' + pintarLetra(c);
      }
    }
    $('#canto-cambio').innerHTML = cambio;
    $('#canto-cuerpo').innerHTML = cuerpo;
    $('#canto-fuente').innerHTML = fuente;

    var base = conAcordes ? '#acorde-' : '#canto-';
    var ant = CANTOS[i - 1], sig = CANTOS[i + 1];
    $('#canto-nav').innerHTML =
      (ant ? '<a href="' + base + ant.id + '"><small>Anterior</small>' + esc(ant.titulo) + '</a>' : '<span></span>') +
      (sig ? '<a class="sig" href="' + base + sig.id + '"><small>Siguiente</small>' + esc(sig.titulo) + '</a>' : '<span></span>');
    window.scrollTo(0, 0);
  }

  /* ---------- novena ---------- */
  function diaDeHoy() {
    var h = new Date(), y = h.getFullYear();
    var ini = new Date(y, 10, 29); // 29 de noviembre
    var n = Math.floor((new Date(y, h.getMonth(), h.getDate()) - ini) / 864e5) + 1;
    return n >= 1 && n <= 9 ? n : 0;
  }
  function tpl(id) { return document.getElementById(id).innerHTML; }
  function paso(n, titulo, html, extra) {
    return '<section class="paso"><h3><span>' + n + '</span> ' + titulo + (extra ? ' <small>' + extra + '</small>' : '') + '</h3>' + html + '</section>';
  }
  function verNovena(n) {
    mostrar('v-novena', 'novena');
    document.title = 'Novena · Novenario a La Purísima';
    var hoy = diaDeHoy();
    n = n || hoy || 1;
    var dias = $('#dias');
    dias.innerHTML = D.dias.map(function (d) {
      return '<button type="button" role="tab" aria-selected="' + (d.n === n) + '" class="' + (d.n === hoy ? 'hoy' : '') +
        '" data-dia="' + d.n + '" aria-label="Día ' + d.nombre.toLowerCase() + '">' + d.n + '</button>';
    }).join('');
    var d = D.dias[n - 1];
    var partes = d.cancion.split(/\s*sois\s+concebida/i);
    var cancion = '<p class="verso">' + esc(partes[0]) + '</p>' +
      (partes.length > 1 ? '<p class="destacado">Sois concebida, María, sin pecado original.</p>' : '');
    var html = '<p class="hoy-txt">' + (n === hoy ? 'Hoy' : '&nbsp;') + '</p><h2>Día ' + d.nombre.toLowerCase() + '</h2>' +
      tpl('t-oraciones-fijas') +
      paso(3, 'Lectura bíblica', d.lectura.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '<p class="palabra">PALABRA DE DIOS.</p>', '(' + esc(d.ref) + ')') +
      paso(4, 'Canción', cancion) +
      paso(5, 'Consideración', d.consideracion.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('')) +
      tpl('t-tres-avemarias') +
      paso(7, 'Oración del día', '<p>' + esc(d.oracion) + '</p>') +
      paso(8, 'Jaculatoria', '<p class="destacado">' + esc(d.jaculatoria) + '</p>') +
      tpl('t-oracion-final') +
      (n === 9 ? '<p class="rubrica">Al terminar el último día se reza la <a href="#ultima" data-abrir="2">Oración a la Virgen Santísima</a>.</p>' : '');
    $('#rezo').innerHTML = html;
  }
  $('#dias').addEventListener('click', function (e) {
    var b = e.target.closest('[data-dia]');
    if (b) { location.hash = '#novena-' + b.dataset.dia; }
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-abrir]');
    if (!a) return;
    e.preventDefault();
    var det = document.querySelectorAll('#v-novena .plegable')[+a.dataset.abrir];
    if (det) { det.open = true; det.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });

  /* ---------- navegación ---------- */
  function mostrar(vista, seccion) {
    document.querySelectorAll('.vista').forEach(function (v) { v.hidden = v.id !== vista; });
    document.querySelectorAll('.pestanas a').forEach(function (a) {
      if (a.dataset.seccion === seccion) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  function verLista(m) {
    modo = m;
    mostrar('v-lista', m);
    var ac = m === 'acordes';
    document.title = ac ? 'Acordes para guitarra · Novenario a La Purísima' : 'Novenario a La Purísima · Cantos, acordes y novena';
    $('#intro-cantos').hidden = ac;
    $('#titulo-lista').textContent = ac ? 'Acordes para guitarra' : 'Cantos a La Purísima';
    var con = CANTOS.filter(function (c) { return c.acordes; }).length;
    $('#ayuda-lista').textContent = ac
      ? 'Los mismos cantos con acordes tomados de fuentes de internet (citamos cada una). ' + con + ' de ' + CANTOS.length + ' tienen acordes.'
      : 'Buscá por título o por cualquier palabra de la letra.';
    pintarLista();
  }
  function ruta() {
    var h = location.hash.replace(/^#\/?/, ''), m;
    if ((m = h.match(/^canto-(.+)$/))) return verCanto(m[1], false);
    if ((m = h.match(/^acorde-(.+)$/))) return verCanto(m[1], true);
    if ((m = h.match(/^novena(?:-(\d))?$/))) return verNovena(parseInt(m[1], 10) || 0);
    if (h === 'acordes') return verLista('acordes');
    if (h === 'rosario' || h === 'ultima') return;
    verLista('cantos');
  }
  window.addEventListener('hashchange', function () { ruta(); window.scrollTo(0, 0); });
  document.getElementById('anio').textContent = new Date().getFullYear();
  document.addEventListener('click', function (e) { if (e.target.closest('.descargar')) contar('pdf'); });
  contar('visita');
  ruta();
})();

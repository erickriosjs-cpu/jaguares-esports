// Sitio público de Jaguares E-Sports
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tz = "America/Managua";
  const fmt = (d, o) => new Intl.DateTimeFormat("es-NI", { timeZone: tz, ...o }).format(new Date(d));
  const api = async (url, opts = {}) => {
    const r = await fetch(url, { headers: { "content-type": "application/json" }, ...opts });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || "Error de conexión"), { data: j });
    return j;
  };

  // Menú móvil
  const tog = $(".nav-toggle"), nav = $("#menu");
  tog?.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    tog.setAttribute("aria-expanded", open);
    tog.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  });
  $$("[data-year]").forEach((e) => (e.textContent = new Date().getFullYear()));

  const img = (src, w = 800) => (src || "/img/foto-2").replace(/(-\d+)?\.(webp|jpg)$/, "") + `-${w}.webp`;

  const eventoCard = (e) => `
    <article class="evento">
      <div class="fecha" aria-hidden="true"><b>${fmt(e.fecha, { day: "numeric" })}</b><span>${fmt(e.fecha, { month: "short" }).replace(".", "")}</span></div>
      <div>
        ${e.division ? `<span class="tag">${esc(e.division)}</span>` : `<span class="tag">Todo el club</span>`}
        <h3><a href="/eventos/?e=${encodeURIComponent(e.slug)}">${esc(e.titulo)}</a></h3>
        <p class="meta"><time datetime="${esc(e.fecha)}">${fmt(e.fecha, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}</time> · ${esc(e.lugar)}</p>
        <p class="small" style="margin:0">${esc(e.resumen || "")}</p>
      </div>
    </article>`;

  const noticiaCard = (n) => `
    <article class="noticia">
      <img src="${img(n.imagen)}" width="800" height="500" loading="lazy" alt="${esc(n.imagen_alt || "")}">
      <div class="body">
        <span class="tag" style="align-self:start">${esc(n.categoria || "Club")}</span>
        <h3><a href="/noticias/?n=${encodeURIComponent(n.slug)}">${esc(n.titulo)}</a></h3>
        <time datetime="${esc(n.fecha)}">${fmt(n.fecha, { day: "numeric", month: "long", year: "numeric" })}</time>
        <p>${esc(n.resumen)}</p>
      </div>
    </article>`;

  const divisionCard = (d) => `
    <div class="division">
      <span class="tag">${d.tipo === "grupo" ? "Grupo de juego" : "División competitiva"}</span>
      <h3>${esc(d.nombre)}</h3>
      <p>${esc(d.descripcion || "")}</p>
    </div>`;

  let publico;
  const getPublico = () => (publico ??= api("/api/public/home"));

  async function renderListas() {
    const targets = $$("[data-render]");
    if (!targets.length) return;
    let data;
    try { data = await getPublico(); }
    catch { targets.forEach((t) => (t.innerHTML = `<p class="vacio">No pudimos cargar esta sección. Intenta de nuevo en un momento.</p>`)); return; }
    for (const t of targets) {
      const lim = +t.dataset.limit || 99;
      const kind = t.dataset.render;
      if (kind === "eventos") {
        const l = data.eventos.slice(0, lim);
        t.innerHTML = l.length ? l.map(eventoCard).join("") : `<p class="vacio">Pronto anunciaremos nuevos eventos.</p>`;
      } else if (kind === "eventos-pasados") {
        t.innerHTML = data.eventos_pasados.length ? data.eventos_pasados.map(eventoCard).join("") : `<p class="vacio">Aún no hay eventos anteriores.</p>`;
      } else if (kind === "noticias") {
        const l = data.noticias.slice(0, lim);
        t.innerHTML = l.length ? l.map(noticiaCard).join("") : `<p class="vacio">Pronto publicaremos noticias.</p>`;
      } else if (kind === "divisiones") {
        t.innerHTML = data.divisiones.map(divisionCard).join("");
      } else if (kind === "divisiones-check") {
        t.innerHTML = data.divisiones.map((d) => `<label class="check card" style="margin:0"><input type="checkbox" name="divisiones" value="${d.id}"> <span><b>${esc(d.nombre)}</b><br><span class="small muted">${d.tipo === "grupo" ? "Grupo de juego" : "División competitiva"}</span></span></label>`).join("");
      }
    }
  }

  // Detalle de evento
  async function detalleEvento(slug) {
    $("[data-view=lista]").hidden = true;
    const v = $("[data-view=detalle]"); v.hidden = false;
    let e;
    try { e = await api(`/api/public/eventos/${encodeURIComponent(slug)}`); }
    catch { v.innerHTML = `<div class="wrap section"><p class="vacio">No encontramos este evento. <a href="/eventos/">Ver todos los eventos</a></p></div>`; return; }
    document.title = `${e.titulo} · Jaguares E-Sports`;
    $("[data-f=cuando]", v).textContent = fmt(e.fecha, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
    $("[data-f=titulo]", v).textContent = e.titulo;
    $("[data-f=lugar]", v).textContent = `${e.lugar}${e.division ? " · " + e.division : ""}`;
    if (e.imagen) { const i = $("[data-f=imagen]", v); i.src = img(e.imagen, 1600); i.alt = e.imagen_alt || ""; i.hidden = false; }
    $("[data-f=descripcion]", v).innerHTML = (e.descripcion || "").split(/\n\n+/).map((p) => `<p>${esc(p)}</p>`).join("");
    if (e.lista_publicada) {
      $("[data-f=lista]", v).innerHTML = `<h2 style="margin-top:2rem">Lista de participantes</h2>
        <p class="muted small">Publicada 48 horas antes del evento. Se muestran solo gamertags.</p>
        ${e.participantes.length ? `<ol>${e.participantes.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>` : `<p class="vacio">No hubo preinscripciones.</p>`}`;
    }
    if (e.resultados) $("[data-f=lista]", v).insertAdjacentHTML("beforeend", `<h2 style="margin-top:2rem">Resultados</h2><p>${esc(e.resultados)}</p>`);
    const pre = $("[data-f=preinscripcion]", v);
    if (e.pasado) { pre.innerHTML = `<h3>Evento finalizado</h3><p class="muted">Gracias a todos los que participaron.</p>`; return; }
    if (!e.preinscripcion_abierta) {
      pre.innerHTML = `<h3>Preinscripción cerrada</h3><p class="muted">La preinscripción cerró 48 horas antes del evento y la lista de participantes ya está publicada.</p>`; return;
    }
    pre.innerHTML = `<h3>Preinscríbete</h3>
      <p class="small muted">Cierra el ${fmt(e.cierre, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}. ${e.cupo ? `Cupo: ${e.cupo} personas.` : ""}</p>
      <form id="f-pre" novalidate>
        <div id="pre-msg" role="status" aria-live="polite"></div>
        <div class="field"><label for="p-nombre">Nombre completo</label><input id="p-nombre" name="nombre" type="text" required autocomplete="name"></div>
        <div class="field"><label for="p-gt">Gamertag</label><input id="p-gt" name="gamertag" type="text" required></div>
        <div class="field"><label for="p-email">Correo</label><input id="p-email" name="email" type="email" required autocomplete="email"><p class="hint">Si eres miembro, usa el correo de tu cuenta: no te pediremos la cédula.</p></div>
        <div class="hp" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>
        <button class="btn" style="width:100%">Preinscribirme</button>
      </form>`;
    $("#f-pre").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const f = ev.target, msg = $("#pre-msg");
      if (!f.reportValidity()) return;
      const body = Object.fromEntries(new FormData(f));
      try {
        const r = await api(`/api/public/eventos/${encodeURIComponent(slug)}/preinscripcion`, { method: "POST", body: JSON.stringify(body) });
        msg.innerHTML = `<div class="alert ok">${esc(r.mensaje)}</div>`; f.reset();
      } catch (err) { msg.innerHTML = `<div class="alert err">${esc(err.message)}</div>`; }
    });
  }

  async function detalleNoticia(slug) {
    $("[data-view=lista]").hidden = true;
    const v = $("[data-view=detalle]"); v.hidden = false;
    let n;
    try { n = await api(`/api/public/noticias/${encodeURIComponent(slug)}`); }
    catch { v.innerHTML = `<div class="wrap section"><p class="vacio">No encontramos esta noticia. <a href="/noticias/">Ver todas</a></p></div>`; return; }
    document.title = `${n.titulo} · Jaguares E-Sports`;
    $("[data-f=fecha]", v).textContent = `${n.categoria || "Club"} · ${fmt(n.fecha, { day: "numeric", month: "long", year: "numeric" })}`;
    $("[data-f=titulo]", v).textContent = n.titulo;
    const i = $("[data-f=imagen]", v); i.src = img(n.imagen, 1600); i.alt = n.imagen_alt || "";
    $("[data-f=resumen]", v).textContent = n.resumen;
    $("[data-f=cuerpo]", v).innerHTML = (n.cuerpo || "").split(/\n\n+/).map((p) => `<p>${esc(p)}</p>`).join("");
  }

  // Inscripción
  function inscripcion() {
    const f = $("#form-inscripcion"); if (!f) return;
    const sync = () => {
      const tipo = f.tipo.value;
      $$("[data-solo]", f).forEach((el) => (el.hidden = el.dataset.solo !== tipo));
      f.cif.required = f.carrera.required = tipo === "uam";
      f.cedula.required = tipo === "externo";
      f.password.required = tipo === "externo";
      f.email.placeholder = tipo === "uam" ? "nombre@uamv.edu.ni" : "tucorreo@ejemplo.com";
    };
    $$("input[name=tipo]", f).forEach((r) => r.addEventListener("change", sync));
    sync();
    const q = new URLSearchParams(location.search);
    if (q.get("email")) { f.email.value = q.get("email"); f.email.readOnly = true; if (q.get("nombre")) f.nombre.value = q.get("nombre"); $("#google-box").innerHTML = "✔ Cuenta institucional verificada."; }

    // Turnstile si está configurado
    api("/api/public/config").then((c) => {
      if (!c.turnstile_sitekey) return;
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js"; s.async = true; document.head.appendChild(s);
      $("#turnstile").innerHTML = `<div class="cf-turnstile" data-sitekey="${esc(c.turnstile_sitekey)}" data-language="es" style="margin-bottom:1rem"></div>`;
      if (!c.google) $("#google-box").hidden = true;
    }).catch(() => {});

    f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const msg = $("#form-msg");
      const fd = new FormData(f);
      const body = Object.fromEntries(fd);
      body.divisiones = fd.getAll("divisiones").map(Number);
      body.consentimiento = !!fd.get("consentimiento");
      body.fotos = !!fd.get("fotos");
      body.turnstile = fd.get("cf-turnstile-response") || "";
      const errores = [];
      if (!f.checkValidity()) errores.push("Revisa los campos marcados: faltan datos obligatorios o tienen un formato incorrecto.");
      if (body.tipo === "uam" && !/@uamv\.edu\.ni$/i.test(body.email)) errores.push("Los miembros UAM se inscriben con su correo institucional @uamv.edu.ni.");
      if (!body.divisiones.length) errores.push("Elige al menos una división.");
      if (!body.consentimiento) errores.push("Para inscribirte necesitamos tu consentimiento al aviso de privacidad.");
      if (errores.length) {
        msg.innerHTML = `<div class="alert err" tabindex="-1"><b>No pudimos enviar tu inscripción:</b><ul>${errores.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>`;
        msg.firstChild.focus(); f.reportValidity(); return;
      }
      const btn = $("button[type=submit]", f); btn.disabled = true; btn.textContent = "Enviando…";
      try {
        const r = await api("/api/public/inscripcion", { method: "POST", body: JSON.stringify(body) });
        f.innerHTML = `<div class="alert ok" tabindex="-1" id="ok"><h2 style="font-size:1.8rem">¡Bienvenido a la manada!</h2><p>${esc(r.mensaje)}</p></div><p><a class="btn" href="/">Volver al inicio</a></p>`;
        $("#ok").focus();
      } catch (err) {
        msg.innerHTML = `<div class="alert err" tabindex="-1">${esc(err.message)}</div>`; msg.firstChild.focus();
        btn.disabled = false; btn.textContent = "Enviar inscripción";
      }
    });
  }

  const q = new URLSearchParams(location.search);
  if (location.pathname.startsWith("/eventos") && q.get("e")) detalleEvento(q.get("e"));
  else if (location.pathname.startsWith("/noticias") && q.get("n")) detalleNoticia(q.get("n"));
  renderListas();
  inscripcion();
})();

// En modo demostración, recordar que los datos son ficticios y ofrecer volver al recorrido
fetch("/api/public/config").then((r) => r.json()).then((c) => {
  if (!c.demo) return;
  const b = document.createElement("div");
  b.className = "demo-banner";
  b.innerHTML = 'Modo demostración · datos de ejemplo · <a href="/app/#/demo" style="color:inherit">Volver al recorrido</a>';
  document.body.prepend(b);
}).catch(() => {});

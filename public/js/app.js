// Sistema de gestión de miembros · Jaguares E-Sports
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const TZ = "America/Managua";
const fmt = (d, o) => (d ? new Intl.DateTimeFormat("es-NI", { timeZone: TZ, ...o }).format(new Date(d)) : "—");
const fFecha = (d) => fmt(d, { day: "numeric", month: "short", year: "numeric" });
const fFechaHora = (d) => fmt(d, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const num = (v, u = "") => (v == null ? "—" : `${String(v).replace(".", ",")}${u}`);
const ESTADO_NOMBRE = { nuevo: "Nuevo", activo: "Activo", inactivo: "Inactivo", desvinculado: "Desvinculado", baja: "Baja" };
const chip = (e) => `<span class="estado ${e}">${ESTADO_NOMBRE[e] || e}</span>`;
const ROL_NOMBRE = { miembro: "Miembro", capitan: "Capitán", directiva: "Directiva", logistica: "Logística" };
const NIVEL = { miembro: 0, capitan: 1, directiva: 2, logistica: 3 };

let ME = { autenticado: false };

async function api(url, opts = {}) {
  const r = await fetch("/api/" + url, { credentials: "same-origin", headers: { "content-type": "application/json" }, ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && ME.autenticado) { ME = { autenticado: false, demo: ME.demo }; toast(j.error || "Tu sesión terminó."); go("/"); throw new Error(j.error); }
  if (r.status === 403 && j.totp) { go("/dos-pasos"); throw new Error(j.error); }
  if (!r.ok) throw new Error(j.error || "No se pudo completar la acción.");
  return j;
}
function toast(msg) {
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; t.setAttribute("role", "status");
  document.body.appendChild(t); setTimeout(() => t.remove(), 4200);
}
const go = (h) => { if (location.hash !== "#" + h) location.hash = h; else render(); };
function dialogo(html) {
  const d = $("#dlg"); $("#dlg-body").innerHTML = html; d.showModal();
  $$("[data-cerrar]", d).forEach((b) => b.addEventListener("click", () => d.close()));
  return d;
}

// ---------------- Layout ----------------
const MENU = [
  { rol: "miembro", grupo: "Mi cuenta", items: [["/portal", "Mi portal"]] },
  { rol: "capitan", grupo: "Mi división", items: [["/division", "Miembros y estados"], ["/sesiones", "Sesiones y asistencia"], ["/seguimiento", "Seguimiento", "seg"], ["/bienvenida", "Bienvenida"], ["/mensajes", "Mensajes base"], ["/consultas", "Consultas"]] },
  { rol: "directiva", grupo: "Club", items: [["/dashboard", "Dashboard"], ["/convalidacion", "Convalidación"], ["/contenido", "Eventos y noticias"], ["/directorio", "Directorio de cargos"]] },
  { rol: "logistica", grupo: "Logística", items: [["/config", "Configuración"], ["/usuarios", "Roles y cargos"], ["/auditoria", "Registro de actividad"], ["/exportar", "Exportar datos"]] },
];
function inicioDe(rol) { return { miembro: "/portal", capitan: "/division", directiva: "/dashboard", logistica: "/config" }[rol] || "/portal"; }

function pintarCabecera() {
  $("#demo-banner").hidden = !ME.demo;
  const w = $("#who");
  if (!ME.autenticado) { w.innerHTML = `<a class="btn sm ghost" href="/">Volver al sitio</a>`; return; }
  const u = ME.usuario;
  w.innerHTML = `<div class="txt"><span class="rol">${esc(u.cargo || ROL_NOMBRE[u.rol])}${u.division ? " · " + esc(u.division) : ""}</span><b>${esc(u.nombre || "")}</b></div>
    <button class="btn sm ghost" id="salir">Salir</button>
    <button class="menu-btn" id="menu-btn" aria-label="Abrir menú" aria-expanded="false" aria-controls="side"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>`;
  $("#salir").onclick = async () => { await api("auth/logout", { method: "POST" }).catch(() => {}); ME = { autenticado: false, demo: ME.demo }; go(ME.demo ? "/demo" : "/"); };
}

function layout(ruta, contenido) {
  const u = ME.usuario;
  const grupos = MENU.filter((g) => (g.rol === "miembro" ? u.rol === "miembro" || true : NIVEL[u.rol] >= NIVEL[g.rol]));
  const side = grupos.filter((g) => g.rol !== "miembro" || u.tipo).map((g) => `<h2>${g.grupo}</h2>` + g.items.map(([h, t, badge]) =>
    `<a href="#${h}"${ruta === h ? ' aria-current="page"' : ""}>${t}${badge === "seg" && ME.pendientesSeg ? `<span class="badge" aria-label="${ME.pendientesSeg} sin contactar">${ME.pendientesSeg}</span>` : ""}</a>`).join("")).join("");
  $("#root").innerHTML = `<div class="layout"><nav class="side" id="side" aria-label="Secciones">${side}
    <div class="foot"><a href="/">Sitio público</a>${ME.demo ? `<a href="#/demo">Recorrido de la demo</a>` : ""}</div></nav>
    <main class="main" id="main" tabindex="-1">${contenido}</main></div>`;
  const mb = $("#menu-btn"), sd = $("#side");
  if (mb) mb.onclick = () => { const o = sd.classList.toggle("open"); mb.setAttribute("aria-expanded", o); };
  return $("#main");
}
const cargando = () => `<p class="muted" role="status">Cargando…</p>`;

// ---------------- Recorrido de la demo (sección 12) ----------------
const PASOS = [
  { n: 1, titulo: "Próximos eventos y noticias", texto: "La portada pública del club, con los próximos eventos, las noticias y las fotos.", perfil: null, ruta: "/" , externo: true },
  { n: 2, titulo: "Portal del miembro", texto: "El historial de un miembro de ejemplo, sesión por sesión, y su avance hacia el 80%.", perfil: "miembro", ruta: "/portal" },
  { n: 3, titulo: "Asistencia y estados", texto: "Un capitán pasa lista y el sistema marca a cada miembro como Activo, Inactivo o Desvinculado.", perfil: "capitan", ruta: "/pasar-lista" },
  { n: 4, titulo: "Seguimiento y reactivación", texto: "La bandeja de inactivos, el registro del M5 y el miembro que vuelve.", perfil: "capitan", ruta: "/seguimiento" },
  { n: 5, titulo: "Dashboard y convalidación", texto: "Los indicadores frente a sus metas y el reporte del semestre.", perfil: "directiva", ruta: "/dashboard" },
];
async function irPaso(n) {
  const p = PASOS.find((x) => x.n === n);
  sessionStorage.setItem("paso", n);
  if (p.externo) { location.href = "/"; return; }
  if (!ME.autenticado || ME.usuario.rol !== p.perfil || (p.perfil === "capitan" && ME.usuario.division_id !== 1)) {
    await api("auth/demo", { method: "POST", body: { perfil: p.perfil } });
    ME = await api("auth/me");
  }
  go(p.ruta);
}
function tourbar() {
  const t = $("#tourbar");
  let paso = 0; try { paso = +sessionStorage.getItem("paso") || 0; } catch {}
  if (!ME.demo) { t.innerHTML = ""; document.body.classList.remove("con-tour"); return; }
  document.body.classList.add("con-tour");
  t.innerHTML = `<nav class="tourbar" aria-label="Recorrido de la demostración"><b>Recorrido</b>${PASOS.map((p) => `<a href="#/paso/${p.n}" class="${p.n === paso ? "on" : ""}"${p.n === paso ? ' aria-current="step"' : ""}>${p.n}. ${p.titulo}</a>`).join("")}</nav>`;
}

function vistaDemo() {
  $("#root").innerHTML = `<main class="main" id="main" tabindex="-1" style="max-width:980px;margin:0 auto">
    <span class="eyebrow">Defensa · 17 de diciembre</span>
    <h1 class="page-title">Recorrido de demostración</h1>
    <p class="sub">El sitio funciona aquí con datos ficticios y en solo lectura: puedes probar todo, pero nada se guarda. Sigue los cinco pasos o entra con cualquier perfil.</p>
    <ol class="tour">${PASOS.map((p) => `<li><h3>${p.titulo}</h3><p>${p.texto}</p><button class="btn sm" data-paso="${p.n}">Ver paso ${p.n}</button></li>`).join("")}</ol>
    <h2 style="margin-top:2.5rem">Entrar con un perfil</h2>
    <div class="perfiles" id="perfiles">${cargando()}</div>
  </main>`;
  $$("[data-paso]").forEach((b) => (b.onclick = () => irPaso(+b.dataset.paso)));
  api("auth/demo/perfiles").then((ps) => {
    $("#perfiles").innerHTML = Object.entries(ps).map(([k, p]) => `<button class="perfil" data-perfil="${k}"><b>${esc(p.etiqueta)}</b>${esc(p.nombre)}<small>${esc(p.detalle)}</small></button>`).join("");
    $$("[data-perfil]").forEach((b) => (b.onclick = async () => { await api("auth/demo", { method: "POST", body: { perfil: b.dataset.perfil } }); ME = await api("auth/me"); go(inicioDe(ME.usuario.rol)); }));
  });
}

// ---------------- Acceso ----------------
function vistaLogin() {
  const q = new URLSearchParams(location.search);
  const avisos = { "verificacion=ok": ["ok", "Tu correo quedó verificado. Ya puedes entrar."], "verificacion=vencida": ["err", "El enlace de verificación venció. Escribe a la directiva."],
    "google=dominio": ["err", "Usa tu cuenta institucional @uamv.edu.ni."], "google=error": ["err", "No pudimos entrar con Google. Intenta de nuevo."], "google=no-configurado": ["warn", "El acceso con Google aún no está configurado en este sitio."] };
  const aviso = Object.entries(avisos).find(([k]) => location.search.includes(k));
  $("#root").innerHTML = `<div class="login-wrap">
    <div class="login-side"><img class="bg" src="/img/foto-5-800.webp" alt=""><div class="txt"><h2>Tu avance, siempre a la vista</h2><p>Historial, participación y convalidación en un solo lugar.</p></div></div>
    <main class="login-form" id="main" tabindex="-1">
      <img class="logo" src="/img/logo-color-640.webp" width="640" height="485" alt="Jaguares E-Sports">
      <h1 style="font-size:2.2rem">Entrar</h1>
      ${aviso ? `<div class="alert ${aviso[1][0]}">${aviso[1][1]}</div>` : ""}
      ${ME.expirada ? `<div class="alert warn">Tu sesión se cerró por 30 minutos sin actividad.</div>` : ""}
      ${ME.demo ? `<div class="alert"><b>Modo demostración.</b> <a href="#/demo">Hacer el recorrido con datos ficticios</a></div>` : ""}
      <a class="btn btn-google" href="/api/auth/google"><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.2 5.6c4.2-3.9 7.1-9.6 7.1-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.2-5.6c-2 1.4-4.7 2.3-8.7 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg> Entrar con mi cuenta @uamv.edu.ni</a>
      <div class="sep">o, si eres externo</div>
      <form id="f-login" novalidate>
        <div id="login-msg" role="status" aria-live="polite"></div>
        <div class="field"><label for="l-email">Correo</label><input id="l-email" name="email" type="email" autocomplete="username" required></div>
        <div class="field"><label for="l-pass">Contraseña</label><input id="l-pass" name="password" type="password" autocomplete="current-password" required minlength="10"></div>
        <button class="btn" style="width:100%">Entrar</button>
      </form>
      <p class="small muted" style="margin-top:1rem">¿Aún no eres miembro? <a href="/inscripcion/">Inscríbete</a>. Después de 5 intentos fallidos, la cuenta se bloquea 15 minutos.</p>
    </main></div>`;
  $("#f-login").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target; if (!f.reportValidity()) return;
    try {
      const r = await api("auth/login", { method: "POST", body: Object.fromEntries(new FormData(f)) });
      ME = await api("auth/me");
      go(r.totp ? "/dos-pasos" : inicioDe(ME.usuario.rol));
    } catch (err) { $("#login-msg").innerHTML = `<div class="alert err">${esc(err.message)}</div>`; }
  };
}

async function vistaDosPasos() {
  $("#root").innerHTML = `<main class="main" id="main" tabindex="-1" style="max-width:560px;margin:0 auto"><h1 class="page-title">Verificación en dos pasos</h1><div id="tp">${cargando()}</div></main>`;
  let r = {};
  if (!ME.totp_configurado) r = await api("auth/totp", { method: "POST", body: {} });
  $("#tp").innerHTML = `${r.configurar ? `<p>Tu cargo necesita verificación en dos pasos. Agrega esta clave en Google Authenticator, Microsoft Authenticator o similar (opción «Ingresar clave de configuración»):</p>
      <p class="codigo-grande" style="font-size:1.3rem;letter-spacing:.15em;word-break:break-all">${esc(r.secreto)}</p><p class="small"><a href="${esc(r.uri)}">Abrir en la app de autenticación</a></p>` : `<p>Escribe el código de 6 dígitos de tu app de autenticación.</p>`}
    <form id="f-totp"><div id="tp-msg" role="status"></div><div class="field"><label for="codigo">Código</label><input id="codigo" name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required pattern="\\d{6}"></div><button class="btn">Verificar</button></form>`;
  $("#f-totp").onsubmit = async (e) => {
    e.preventDefault();
    try { await api("auth/totp", { method: "POST", body: { codigo: e.target.codigo.value } }); ME = await api("auth/me"); go(inicioDe(ME.usuario.rol)); }
    catch (err) { $("#tp-msg").innerHTML = `<div class="alert err">${esc(err.message)}</div>`; }
  };
}

// ---------------- Portal del miembro (sección 4) ----------------
async function vistaPortal() {
  const main = layout("/portal", cargando());
  const d = await api("me/portal");
  const p = d.participacion, meta = d.meta, pct = p.pct;
  const pasos = { discord: "Entrenamiento en Discord", presencial: "Práctica presencial", evento: "Evento", torneo: "Torneo (opcional)" };
  main.innerHTML = `
    <span class="eyebrow">${esc(d.semestre.nombre)}</span>
    <h1 class="page-title">Hola, ${esc(d.perfil.gamertag)}</h1>
    <p class="sub">${esc(d.perfil.nombre)} · ${d.perfil.tipo === "uam" ? "Miembro UAM" : "Miembro externo"} · ${esc(d.perfil.categoria)} · ${chip(d.estado.estado)}</p>
    ${d.encuestas.length ? `<div class="alert warn"><b>Tienes ${d.encuestas.length === 1 ? "una encuesta pendiente" : d.encuestas.length + " encuestas pendientes"}.</b> Son anónimas y toman dos minutos. ${d.encuestas.map((e) => `<button class="btn sm" data-encuesta="${e.id}">Responder: ${esc(e.titulo)}</button>`).join(" ")}</div>` : ""}
    <div class="cols">
      <section class="panel" aria-labelledby="t-part">
        <h2 id="t-part">Mi participación</h2>
        <div class="big-pct">${num(pct, "%")}</div>
        <p class="muted" style="margin:0">${p.obtenido} de ${p.posible} puntos posibles en tus divisiones este semestre</p>
        <div class="progreso" role="img" aria-label="Participación ${num(pct)}% de una meta de ${meta}%">
          <div class="fill" style="width:${Math.min(100, pct)}%"></div>
          <div class="meta80" style="left:${meta}%"><span>Meta ${meta}%</span></div>
        </div>
        ${d.convalidacion.aplica ? `<p><span class="flag ${d.convalidacion.alcanza ? "ok" : "na"}">${d.convalidacion.alcanza ? "✔" : "…"} ${esc(d.convalidacion.texto)}</span></p>
          <p class="small muted">Al cierre del semestre, la directiva informa a Vida Estudiantil quiénes alcanzaron el ${meta}%. La convalidación de créditos y horas la decide la universidad.</p>`
          : `<p class="small muted">${esc(d.convalidacion.texto)}: tu participación cuenta para tu división y los eventos.</p>`}
        <details><summary>¿Cómo se calculan los puntos?</summary><ul class="small">${Object.entries(d.puntos).map(([k, v]) => `<li>${pasos[k]}: ${v} ${v === 1 ? "punto" : "puntos"}</li>`).join("")}</ul>
          <p class="small">Tu porcentaje es lo que obtuviste sobre lo posible en tu división desde tu ingreso. Los torneos son opcionales: suman como apoyo, pero no se exigen.</p></details>
      </section>
      <section class="panel" aria-labelledby="t-div">
        <h2 id="t-div">Mis divisiones</h2>
        <ul class="lista">${d.divisiones.map((x) => `<li><span><b>${esc(x.nombre)}</b><br><span class="small muted">${x.tipo === "grupo" ? "Grupo de juego" : "División competitiva"}</span></span><span class="flag na">${num(x.participacion.pct, "%")}</span></li>`).join("")}</ul>
        <h3 style="margin-top:1.2rem">Mi capitán</h3>
        <ul class="lista">${d.capitanes.map((c) => `<li><span><b>${esc(c.nombre)}</b> · ${esc(c.gamertag)}<br><span class="small muted">${esc(c.cargo)} de ${esc(c.division)}</span></span>${c.discord ? `<span class="small">Discord: ${esc(c.discord)}</span>` : ""}</li>`).join("") || "<li>Sin capitán asignado</li>"}</ul>
      </section>
    </div>
    <div class="cols">
      <section class="panel" aria-labelledby="t-prox">
        <h2 id="t-prox">Próximos entrenamientos y eventos</h2>
        <ul class="lista">${d.proximas.map((a) => `<li><span><b>${esc(a.tipo_nombre)}</b> · ${esc(a.division)}<br><span class="small muted">${fFechaHora(a.fecha)} · ${esc(a.lugar || "")}</span></span></li>`).join("")}
          ${d.eventos.map((e) => `<li><span><b>${esc(e.titulo)}</b><br><span class="small muted">${fFechaHora(e.fecha)} · ${esc(e.lugar)}</span></span><a class="btn sm ghost" href="/eventos/?e=${encodeURIComponent(e.slug)}">Ver evento</a></li>`).join("")}</ul>
      </section>
      <section class="panel" aria-labelledby="t-cod">
        <h2 id="t-cod">Registrar asistencia con código</h2>
        <p class="small muted">Si tu capitán habilitó un código temporal en la sesión, escríbelo aquí. Vale una vez por cuenta y vence al cerrar la sesión.</p>
        <form id="f-cod" class="toolbar"><label class="sr-only" for="cod">Código</label><input id="cod" name="codigo" type="text" maxlength="8" required style="text-transform:uppercase;max-width:12rem" placeholder="ABC123"><button class="btn sm">Registrar</button></form>
        <div id="cod-msg" role="status"></div>
      </section>
    </div>
    <section class="panel" aria-labelledby="t-his">
      <div class="panel-head"><h2 id="t-his">Mi historial de asistencia</h2><span class="small muted">${d.historial.filter((h) => h.asistio).length} de ${d.historial.length} sesiones</span></div>
      <div class="table-scroll"><table>
        <caption class="sr-only">Historial sesión por sesión</caption>
        <thead><tr><th scope="col">Fecha</th><th scope="col">Actividad</th><th scope="col">División</th><th scope="col">Asistencia</th><th scope="col">Puntos</th></tr></thead>
        <tbody>${d.historial.map((h) => `<tr><td>${fmt(h.fecha, { weekday: "short", day: "numeric", month: "short" })}</td><td>${esc(h.tipo_nombre)}${h.opcional ? ' <span class="tag">Opcional</span>' : ""}</td><td>${esc(h.division)}</td>
          <td>${h.asistio ? '<span class="ico-ok" aria-hidden="true">✔</span> Asistió' : '<span class="ico-no" aria-hidden="true">✖</span> No asistió'}</td><td>${h.puntos}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>
    <section class="panel" aria-labelledby="t-datos">
      <h2 id="t-datos">Mis datos</h2>
      <dl class="cols" style="gap:.4rem 1.5rem">${[["Correo", d.perfil.email], ["CIF", d.perfil.cif], ["Carrera", d.perfil.carrera], ["Teléfono", d.perfil.telefono], ["Cédula", d.perfil.cedula], ["Discord", d.perfil.discord || "Sin vincular"], ["Fecha de ingreso", fFecha(d.perfil.fecha_ingreso)], ["Fotos", d.perfil.fotos_autorizadas ? "Autorizadas" : "No autorizadas"]]
        .filter(([, v]) => v).map(([k, v]) => `<div><dt class="small muted">${k}</dt><dd style="margin:0;font-weight:600">${esc(v)}</dd></div>`).join("")}</dl>
      <div class="toolbar" style="margin-top:1rem"><button class="btn sm ghost" id="b-corregir">Corregir mis datos</button><button class="btn sm ghost" id="b-baja">Darme de baja</button></div>
    </section>`;
  $("#f-cod").onsubmit = async (e) => { e.preventDefault(); try { const r = await api("me/codigo", { method: "POST", body: { codigo: e.target.codigo.value } }); $("#cod-msg").innerHTML = `<div class="alert ok">${esc(r.mensaje)}</div>`; } catch (err) { $("#cod-msg").innerHTML = `<div class="alert err">${esc(err.message)}</div>`; } };
  $("#b-corregir").onclick = () => {
    const dl = dialogo(`<h2>Corregir mis datos</h2><form id="f-datos"><div class="field"><label for="c-gt">Gamertag</label><input id="c-gt" name="gamertag" value="${esc(d.perfil.gamertag)}"></div>
      <div class="field"><label for="c-tel">Teléfono</label><input id="c-tel" name="telefono" type="tel" value="${esc(d.perfil.telefono || "")}"></div>
      <div class="field"><label for="c-dc">Usuario de Discord</label><input id="c-dc" name="discord" value="${esc(d.perfil.discord || "")}"></div>
      <p class="small muted">Para corregir tu CIF, cédula o correo, escribe a la directiva: así queda registrado.</p>
      <div class="dlg-foot"><button type="button" class="btn ghost sm" data-cerrar>Cancelar</button><button class="btn sm">Guardar</button></div></form>`);
    $("#f-datos").onsubmit = async (e) => { e.preventDefault(); const r = await api("me/datos", { method: "POST", body: Object.fromEntries(new FormData(e.target)) }); dl.close(); toast(r.mensaje); };
  };
  $("#b-baja").onclick = () => {
    const dl = dialogo(`<h2>Darme de baja</h2><p>Lamentamos que te vayas. Tus datos se conservan un año y luego se anonimizan.</p><form id="f-baja"><div class="field"><label for="motivo">Motivo</label>
      <select id="motivo" name="motivo" required><option value="">Elige un motivo</option><option>Carga académica</option><option>Cambio de horario</option><option>Trabajo</option><option>Ya no me interesa el juego</option><option>Otro</option></select></div>
      <div class="dlg-foot"><button type="button" class="btn ghost sm" data-cerrar>Cancelar</button><button class="btn sm">Confirmar baja</button></div></form>`);
    $("#f-baja").onsubmit = async (e) => { e.preventDefault(); if (!e.target.reportValidity()) return; const r = await api("me/baja", { method: "POST", body: { motivo: e.target.motivo.value } }); dl.close(); toast(r.mensaje); };
  };
  $$("[data-encuesta]").forEach((b) => (b.onclick = () => encuesta(b.dataset.encuesta)));
}

async function encuesta(id) {
  const e = await api(`me/encuestas/${id}`);
  const preg = e.preguntas.map((p, i) => {
    if (p.abierta) return `<div class="field"><label for="q${i}">${esc(p.texto)}</label><textarea id="q${i}" name="${p.clave}" rows="3"></textarea></div>`;
    if (p.sino) return `<fieldset><legend style="font-size:1.05rem;text-transform:none;font-family:var(--f-texto)">${esc(p.texto)}</legend><label class="check"><input type="radio" name="${p.clave}" value="true" required> Sí</label><label class="check"><input type="radio" name="${p.clave}" value="false"> No</label></fieldset>`;
    const desde = p.desde ?? 1;
    return `<fieldset><legend style="font-size:1.05rem;text-transform:none;font-family:var(--f-texto)">${esc(p.texto)}</legend><div class="toolbar">${Array.from({ length: p.escala - desde + 1 }, (_, k) => k + desde).map((v) => `<label class="check" style="margin:0"><input type="radio" name="${p.clave}" value="${v}" required> ${v}</label>`).join("")}</div></fieldset>`;
  }).join("");
  const dl = dialogo(`<h2>${esc(e.titulo)}</h2><p class="small muted">Es anónima: nadie con cargo en el club puede ver quién respondió qué.</p><form id="f-enc">${preg}<div class="dlg-foot"><button type="button" class="btn ghost sm" data-cerrar>Después</button><button class="btn sm">Enviar</button></div></form>`);
  $("#f-enc").onsubmit = async (ev) => {
    ev.preventDefault(); if (!ev.target.reportValidity()) return;
    const resp = {}; for (const [k, v] of new FormData(ev.target)) resp[k] = v === "true" ? true : v === "false" ? false : isNaN(+v) || v === "" ? v : +v;
    const r = await api(`me/encuestas/${id}`, { method: "POST", body: { respuestas: resp } }); dl.close(); toast(r.mensaje);
  };
}

// ---------------- Capitán ----------------
let DIV = null; // división seleccionada
const selectorDivision = (divs, actual) => divs.length > 1 ? `<label class="sr-only" for="sel-div">División</label><select id="sel-div">${divs.map((d) => `<option value="${d.id}"${d.id === actual ? " selected" : ""}>${esc(d.nombre)}</option>`).join("")}</select>` : "";
const enlazarSelector = () => { const s = $("#sel-div"); if (s) s.onchange = () => { DIV = +s.value; render(); }; };
const qDiv = () => (DIV ? `?division=${DIV}` : "");

async function vistaDivision() {
  const main = layout("/division", cargando());
  const d = await api("staff/resumen" + qDiv());
  DIV = d.division.id; ME.pendientesSeg = d.seguimiento_pendientes;
  const e = d.indicadores.estados;
  let filtro = "todos";
  const pinta = () => {
    const filas = d.miembros.filter((m) => filtro === "todos" || m.estado === filtro);
    $("#tabla-m").innerHTML = filas.map((m) => `<tr><td><a href="#/miembro/${m.id}"><b>${esc(m.gamertag)}</b></a><br><span class="small">${esc(m.nombre)}</span></td><td>${chip(m.estado)}</td>
      <td>${num(m.pct, "%")}</td><td>${m.asistidas}</td><td>${m.ultima ? fFecha(m.ultima) : "Nunca"}${m.estado === "inactivo" || m.estado === "desvinculado" ? `<br><span class="small">${m.faltas_seguidas} encuentros seguidos sin venir</span>` : ""}</td><td>${esc(m.categoria)}</td></tr>`).join("") || `<tr><td colspan="6" class="muted">Nadie en este estado.</td></tr>`;
  };
  main.innerHTML = `<div class="panel-head"><div><h1 class="page-title">${esc(d.division.nombre)}</h1><p class="sub" style="margin:0">${d.division.tipo === "grupo" ? "Grupo de juego" : "División competitiva"} · ${esc(d.semestre.nombre)}</p></div>${selectorDivision(d.divisiones, d.division.id)}</div>
    <div class="kpis" style="margin-top:1rem">
      ${["nuevo", "activo", "inactivo", "desvinculado", "baja"].map((k) => `<div class="kpi" style="border-left-color:var(--st-${k})"><div class="lbl">${ESTADO_NOMBRE[k]}</div><div class="val">${e[k]}</div></div>`).join("")}
      <div class="kpi"><div class="lbl">Participación promedio</div><div class="val">${num(d.indicadores.participacion_promedio, "%")}</div></div>
    </div>
    ${d.seguimiento_pendientes ? `<div class="alert warn"><b>${d.seguimiento_pendientes} ${d.seguimiento_pendientes === 1 ? "persona inactiva espera" : "personas inactivas esperan"} tu M5.</b> <a href="#/seguimiento">Ir a la bandeja de seguimiento</a></div>` : ""}
    <section class="panel"><div class="panel-head"><h2>Miembros</h2>
      <div class="seg" role="group" aria-label="Filtrar por estado">${["todos", "nuevo", "activo", "inactivo", "desvinculado", "baja"].map((k) => `<button data-f="${k}" aria-pressed="${k === "todos"}">${k === "todos" ? "Todos" : ESTADO_NOMBRE[k]}</button>`).join("")}</div></div>
      <div class="table-scroll"><table><thead><tr><th scope="col">Miembro</th><th scope="col">Estado</th><th scope="col">Participación</th><th scope="col">Sesiones</th><th scope="col">Última asistencia</th><th scope="col">Categoría</th></tr></thead><tbody id="tabla-m"></tbody></table></div>
      <p class="small muted" style="margin-top:.8rem">Inactivo: dos encuentros seguidos sin venir (unos 14 días). Desvinculado: más de 30 días sin asistir. Como capitán ves nombre, gamertag, teléfono para el M5, asistencia y estado.</p>
    </section>
    <section class="panel"><h2>Indicadores de la división</h2>${tablaIndicadores(d.indicadores.indicadores)}</section>`;
  pinta(); enlazarSelector();
  $$("[data-f]").forEach((b) => (b.onclick = () => { filtro = b.dataset.f; $$("[data-f]").forEach((x) => x.setAttribute("aria-pressed", x === b)); pinta(); }));
}

function tablaIndicadores(lista) {
  return `<div class="table-scroll"><table><thead><tr><th scope="col">Indicador</th><th scope="col">Valor</th><th scope="col">Meta</th><th scope="col">Estado</th><th scope="col">Se calcula con</th><th scope="col">Lectura</th></tr></thead><tbody>
    ${lista.map((i) => `<tr><td><b>${esc(i.nombre)}</b></td><td>${num(i.valor, i.unidad === "%" ? "%" : i.unidad ? " " + i.unidad : "")}</td><td>${i.meta == null ? "Línea base" : `${i.sentido === ">=" ? "≥" : "≤"} ${num(i.meta, i.unidad === "%" ? "%" : i.unidad ? " " + i.unidad : "")}`}</td>
      <td>${i.cumple == null ? `<span class="flag na">Sin meta${i.valor == null ? " · sin datos" : ""}</span>` : i.cumple ? `<span class="flag ok">✔ Cumple</span>` : `<span class="flag bajo">⚠ Bajo meta</span>`}</td>
      <td class="small">${esc(i.fuente)} <span class="muted">(n = ${i.n})</span></td><td class="small">${esc(i.lectura)}</td></tr>`).join("")}</tbody></table></div>`;
}

async function vistaSesiones() {
  const main = layout("/sesiones", cargando());
  const d = await api("staff/resumen" + qDiv());
  DIV = d.division.id;
  const ahora = Date.now();
  const proximas = d.actividades.filter((a) => !a.cerrada).reverse();
  const pasadas = d.actividades.filter((a) => a.cerrada);
  const fila = (a) => `<li><span><b>${esc(a.titulo)}</b> <span class="tag">${esc(a.tipo_nombre)}</span><br><span class="small muted">${fFechaHora(a.fecha)} · ${esc(a.lugar || "")}${a.cerrada ? ` · ${a.presentes} presentes` : ""}</span></span>
    <a class="btn sm ${a.cerrada ? "ghost" : ""}" href="#/sesion/${a.id}">${a.cerrada ? "Ver lista" : new Date(a.fecha).getTime() - ahora < 12 * 3600000 ? "Pasar lista" : "Abrir"}</a></li>`;
  main.innerHTML = `<div class="panel-head"><div><h1 class="page-title">Sesiones y asistencia</h1><p class="sub" style="margin:0">${esc(d.division.nombre)}</p></div><div class="toolbar">${selectorDivision(d.divisiones, d.division.id)}<button class="btn sm" id="nueva">Crear sesión</button></div></div>
    <section class="panel" style="margin-top:1rem"><h2>Próximas y abiertas</h2><ul class="lista">${proximas.map(fila).join("") || "<li class='muted'>No hay sesiones programadas.</li>"}</ul></section>
    <section class="panel"><h2>Anteriores</h2><ul class="lista">${pasadas.slice(0, 40).map(fila).join("")}</ul></section>`;
  enlazarSelector();
  $("#nueva").onclick = () => {
    const dl = dialogo(`<h2>Crear sesión</h2><form id="f-ses"><div class="field"><label for="s-tipo">Tipo</label><select id="s-tipo" name="tipo" required>${Object.entries(d.tipos).map(([k, v]) => `<option value="${k}">${v} (${d.puntos[k]} pts)</option>`).join("")}</select></div>
      <div class="field"><label for="s-tit">Título</label><input id="s-tit" name="titulo" placeholder="Práctica presencial"></div>
      <div class="field"><label for="s-fecha">Fecha y hora</label><input id="s-fecha" name="fecha" type="datetime-local" required></div>
      <div class="field"><label for="s-lugar">Lugar</label><input id="s-lugar" name="lugar" placeholder="Sala de juego, UAM"></div>
      <div class="dlg-foot"><button type="button" class="btn ghost sm" data-cerrar>Cancelar</button><button class="btn sm">Crear</button></div></form>`);
    $("#f-ses").onsubmit = async (e) => { e.preventDefault(); if (!e.target.reportValidity()) return; const b = Object.fromEntries(new FormData(e.target)); b.fecha = new Date(b.fecha + "-06:00").toISOString(); b.division_id = DIV;
      const r = await api("staff/actividades", { method: "POST", body: b }); dl.close(); toast(r.mensaje || "Sesión creada."); render(); };
  };
}

async function irAPasarLista() {
  const d = await api("staff/resumen" + qDiv());
  const ahora = Date.now();
  const a = d.actividades.filter((x) => !x.cerrada).sort((x, y) => Math.abs(new Date(x.fecha) - ahora) - Math.abs(new Date(y.fecha) - ahora))[0];
  go(a ? `/sesion/${a.id}` : "/sesiones");
}

async function vistaSesion(id) {
  const main = layout("/sesiones", cargando());
  const { actividad: a, lista } = await api(`staff/actividades/${id}`);
  main.innerHTML = `<p><a href="#/sesiones">← Sesiones</a></p>
    <h1 class="page-title">${esc(a.titulo)}</h1><p class="sub">${esc(a.division)} · ${esc(a.tipo_nombre)} · ${fFechaHora(a.fecha)} · ${esc(a.lugar || "")}</p>
    <div class="cols">
      <section class="panel"><div class="panel-head"><h2>Pasar lista</h2><span class="small" id="cuenta"></span></div>
        <div class="toolbar"><button class="btn sm ghost" id="todos">Marcar a todos</button><button class="btn sm ghost" id="nadie">Desmarcar</button>${!a.cerrada ? `<button class="btn sm ghost" id="b-cod">Habilitar código temporal</button>` : ""}</div>
        <form id="f-lista">${lista.map((m) => `<label class="asis-row"><input type="checkbox" name="p" value="${m.id}"${m.presente || (ME.demo && !a.cerrada && !lista.some((x) => x.presente) && (m.estado === "activo" || m.estado === "nuevo") && m.faltas_seguidas === 0) ? " checked" : ""}><span class="n"><b>${esc(m.gamertag)}</b><small>${esc(m.nombre)}</small></span>${chip(m.estado)}</label>`).join("")}
        <button class="btn" style="width:100%;margin-top:1rem">${a.cerrada ? "Actualizar asistencia" : "Guardar asistencia y cerrar la sesión"}</button></form>
      </section>
      <section class="panel" aria-live="polite"><h2>Estados después de pasar lista</h2><div id="res">${ME.demo && !a.cerrada ? `<div class="alert">Para la demo, la lista viene marcada con quienes suelen venir. Los que ya faltaron al encuentro anterior están sin marcar: al guardar, pasan a Inactivo. Marca a alguien Inactivo para ver cómo vuelve a Activo.</div>` : ""}<p class="muted">Marca quién vino y guarda. El sistema recalcula el estado de cada miembro: quien vuelve pasa a Activo; quien suma dos encuentros seguidos sin venir pasa a Inactivo, y entra a tu bandeja de seguimiento.</p></div></section>
    </div>`;
  const cuenta = () => ($("#cuenta").textContent = `${$$("input[name=p]:checked").length} de ${lista.length} presentes`);
  cuenta(); $("#f-lista").onchange = cuenta;
  $("#todos").onclick = () => { $$("input[name=p]").forEach((c) => (c.checked = true)); cuenta(); };
  $("#nadie").onclick = () => { $$("input[name=p]").forEach((c) => (c.checked = false)); cuenta(); };
  const bc = $("#b-cod");
  if (bc) bc.onclick = async () => { const r = await api(`staff/actividades/${id}/codigo`, { method: "POST" });
    dialogo(`<h2>Código de asistencia</h2><p>Compártelo con quienes están en la sesión. Lo registran en su portal; vale una vez por cuenta y vence al cerrar la sesión.</p><div class="codigo-grande" aria-label="Código ${r.codigo.split("").join(" ")}">${esc(r.codigo)}</div>
      <p class="small muted">Vence: ${fFechaHora(r.vence)}${r.demo ? " · Modo demostración: el código no se activa." : ""}</p><div class="dlg-foot"><button class="btn sm" data-cerrar>Listo</button></div>`); };
  $("#f-lista").onsubmit = async (e) => {
    e.preventDefault();
    const presentes = $$("input[name=p]:checked").map((c) => +c.value);
    const r = await api(`staff/actividades/${id}/asistencia`, { method: "POST", body: { presentes } });
    $("#res").innerHTML = `<div class="alert ${r.demo ? "warn" : "ok"}">${esc(r.mensaje)} ${r.presentes} de ${r.total} presentes.</div>
      ${r.cambios.length ? `<h3>${r.cambios.length} ${r.cambios.length === 1 ? "cambio de estado" : "cambios de estado"}</h3>${r.cambios.map((c) => `<div class="cambio"><b>${esc(c.gamertag)}</b> ${chip(c.antes)} <span aria-label="pasa a">→</span> ${chip(c.despues)}
        ${c.despues === "inactivo" || c.despues === "desvinculado" ? `<span class="small">Entra a la bandeja de seguimiento</span>` : c.despues === "activo" && (c.antes === "inactivo" || c.antes === "desvinculado") ? `<span class="small">¡Volvió! Envíale el M6</span>` : ""}</div>`).join("")}`
        : `<p class="muted">Nadie cambió de estado con esta lista. Prueba desmarcando a alguien con una falta seguida o marcando a alguien inactivo.</p>`}
      <p style="margin-top:1rem"><a class="btn sm ghost" href="#/seguimiento">Ir a la bandeja de seguimiento</a></p>`;
    $("#live").textContent = `${r.cambios.length} cambios de estado`;
  };
}

async function vistaSeguimiento() {
  const main = layout("/seguimiento", cargando());
  const d = await api("staff/seguimiento" + qDiv());
  DIV = d.division.id;
  const pend = d.seguimientos.filter((s) => !s.contactado_at), hechos = d.seguimientos.filter((s) => s.contactado_at);
  const proxima = d.proxima ? fFechaHora(d.proxima.fecha) : "el próximo encuentro";
  const plantilla = (s) => d.plantilla.cuerpo.replace("{nombre}", s.nombre.split(" ")[0]).replace("{division}", d.division.nombre).replace("{proxima_sesion}", proxima);
  main.innerHTML = `<div class="panel-head"><div><h1 class="page-title">Seguimiento y reactivación</h1><p class="sub" style="margin:0">${esc(d.division.nombre)} · plazo de ${d.plazo_dias} días para el M5</p></div>${selectorDivision(d.divisiones, d.division.id)}</div>
    <section class="panel" style="margin-top:1rem"><h2>Por atender (${pend.length})</h2>
      ${pend.length ? `<ul class="lista">${pend.map((s) => `<li><span><b>${esc(s.gamertag)}</b> · ${esc(s.nombre)} ${chip(s.estado)}<br>
        <span class="small muted">Pasó a Inactivo el ${fFecha(s.detectado_at)} · ${s.dias_sin_asistir} días sin asistir</span><br>
        <span class="flag ${s.dias_restantes < 0 ? "bajo" : s.dias_restantes <= 2 ? "bajo" : "na"}">${s.dias_restantes < 0 ? `⚠ Plazo vencido hace ${-s.dias_restantes} días` : `Quedan ${s.dias_restantes} días para el M5`}</span></span>
        <button class="btn sm" data-m5="${s.id}">Registrar M5</button></li>`).join("")}</ul>` : `<p class="muted">¡Bandeja al día! Nadie espera contacto.</p>`}
    </section>
    <section class="panel"><h2>Contactados (${hechos.length})</h2>
      <div class="table-scroll"><table><thead><tr><th scope="col">Miembro</th><th scope="col">Contacto</th><th scope="col">Respuesta y motivo</th><th scope="col">¿Volvió?</th><th scope="col">Estado hoy</th></tr></thead><tbody>
      ${hechos.map((s) => `<tr><td><b>${esc(s.gamertag)}</b><br><span class="small">${esc(s.nombre)}</span></td><td>${fFecha(s.contactado_at)} por ${esc(s.canal)}<br>${s.a_tiempo ? '<span class="flag ok">✔ A tiempo</span>' : '<span class="flag bajo">⚠ Fuera de plazo</span>'}</td>
        <td>${esc(s.respuesta || "—")}<br><span class="small muted">${esc(s.motivo || "")}</span></td><td>${s.volvio === 1 ? `<span class="flag ok">✔ Volvió el ${fFecha(s.volvio_at)}</span>` : s.volvio === 0 ? "Aún no" : "—"}</td><td>${chip(s.estado)}</td></tr>`).join("")}
      </tbody></table></div></section>`;
  enlazarSelector();
  $$("[data-m5]").forEach((b) => (b.onclick = () => {
    const s = d.seguimientos.find((x) => x.id === +b.dataset.m5);
    const txt = plantilla(s);
    const wa = s.telefono && /\d/.test(s.telefono) ? `https://wa.me/${s.telefono.replace(/\D/g, "")}?text=${encodeURIComponent(txt)}` : null;
    const dl = dialogo(`<h2>M5 para ${esc(s.gamertag)}</h2><p class="small muted">Adapta el mensaje antes de enviarlo. Teléfono: ${esc(s.telefono || "—")}</p>
      <div class="plantilla" contenteditable="true" id="txt-m5" aria-label="Mensaje M5 editable">${esc(txt)}</div>
      <div class="toolbar" style="margin-top:.6rem"><button class="btn sm ghost" id="copiar">Copiar mensaje</button>${wa ? `<a class="btn sm ghost" href="${esc(wa)}" target="_blank" rel="noopener">Abrir en WhatsApp</a>` : ""}</div>
      <form id="f-m5"><div class="row2" style="display:grid;grid-template-columns:1fr 1fr;gap:0 1rem">
        <div class="field"><label for="canal">Canal</label><select id="canal" name="canal"><option>WhatsApp</option><option>Discord</option><option>Correo</option><option>En persona</option></select></div>
        <div class="field"><label for="resp">Respuesta</label><select id="resp" name="respuesta"><option>Respondió</option><option>Sin respuesta</option></select></div></div>
        <div class="field"><label for="mot">Motivo que dio</label><select id="mot" name="motivo"><option value="">Sin motivo</option><option>Carga académica</option><option>Cambio de horario</option><option>Trabajo</option><option>Perdió el interés en el juego</option><option>Problemas de conexión</option><option>Otro</option></select></div>
        <label class="check"><input type="checkbox" name="volvio"> Ya volvió a una sesión</label>
        <div class="field"><label for="notas">Notas</label><textarea id="notas" name="notas" rows="2"></textarea></div>
        <div class="dlg-foot"><button type="button" class="btn ghost sm" data-cerrar>Cancelar</button><button class="btn sm">Registrar contacto</button></div></form>`);
    $("#copiar").onclick = () => navigator.clipboard?.writeText($("#txt-m5").innerText).then(() => toast("Mensaje copiado."));
    $("#f-m5").onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target); const body = Object.fromEntries(f); body.volvio = f.get("volvio") ? true : null;
      const r = await api(`staff/seguimiento/${s.id}`, { method: "POST", body }); dl.close(); toast(r.mensaje); if (!r.demo) render(); };
  }));
}

async function vistaBienvenida() {
  const main = layout("/bienvenida", cargando());
  const d = await api("staff/resumen" + qDiv());
  DIV = d.division.id;
  main.innerHTML = `<div class="panel-head"><div><h1 class="page-title">Bienvenida e inducción</h1><p class="sub" style="margin:0">${esc(d.division.nombre)} · miembros que ingresaron este semestre</p></div>${selectorDivision(d.divisiones, d.division.id)}</div>
    <div class="cols" style="margin-top:1rem">${d.bienvenida.map((b) => `<section class="panel"><div class="panel-head"><h2 style="font-size:1.3rem">${esc(b.gamertag)}</h2>${b.completa ? '<span class="flag ok">✔ Inducción completa</span>' : `<span class="flag na">${b.avance} de 6</span>`}</div>
      <p class="small muted" style="margin-top:-.5rem">${esc(b.nombre)} · ingresó el ${fFecha(b.fecha_ingreso)}</p>
      <ul class="check-list">${b.items.map((i) => `<li>${i.ok ? '<span class="ico-ok" aria-hidden="true">✔</span>' : '<span class="ico-no" aria-hidden="true">○</span>'}<span>${esc(i.texto)}<span class="sr-only">: ${i.ok ? "hecho" : "pendiente"}</span></span></li>`).join("")}</ul>
      ${!b.items[0].ok ? `<button class="btn sm ghost" data-m1="${b.id}" style="margin-top:.6rem">Marcar M1 enviado</button>` : ""}</section>`).join("") || `<p class="muted">Nadie ingresó a esta división este semestre.</p>`}</div>`;
  enlazarSelector();
  $$("[data-m1]").forEach((x) => (x.onclick = async () => { const r = await api(`staff/bienvenida/${x.dataset.m1}`, { method: "POST", body: { campo: "m1" } }); toast(r.mensaje || "Listo."); if (!r.demo) render(); }));
}

async function vistaMensajes() {
  const main = layout("/mensajes", cargando());
  const ps = await api("staff/plantillas");
  main.innerHTML = `<h1 class="page-title">Mensajes base</h1><p class="sub">Plantillas M1 a M7 con redacción inclusiva. Adáptalas antes de enviar: reemplaza lo que está entre llaves.</p>
    ${ps.map((p) => `<section class="panel"><div class="panel-head"><h2><span class="tag" style="font-size:1rem;vertical-align:middle">${p.codigo}</span> ${esc(p.titulo)}</h2><button class="btn sm ghost" data-copiar="${p.codigo}">Copiar</button></div>
      <p class="small muted">Cuándo: ${esc(p.cuando)}</p><div class="plantilla">${esc(p.cuerpo)}</div></section>`).join("")}`;
  $$("[data-copiar]").forEach((b) => (b.onclick = () => navigator.clipboard?.writeText(ps.find((p) => p.codigo === b.dataset.copiar).cuerpo).then(() => toast("Plantilla copiada."))));
}

async function vistaConsultas() {
  const main = layout("/consultas", cargando());
  const r = await api("staff/resumen" + qDiv()); DIV = r.division.id;
  const cs = await api("staff/consultas" + qDiv());
  const resp = cs.filter((c) => c.horas != null);
  const med = resp.length ? resp.map((c) => c.horas).sort((a, b) => a - b)[Math.floor(resp.length / 2)] : null;
  main.innerHTML = `<div class="panel-head"><div><h1 class="page-title">Consultas</h1><p class="sub" style="margin:0">${esc(r.division.nombre)} · mediana de respuesta: <b>${num(med, " h")}</b> (meta ≤ 24 h)</p></div><div class="toolbar">${selectorDivision(r.divisiones, r.division.id)}<button class="btn sm" id="nueva-c">Registrar consulta</button></div></div>
    <section class="panel" style="margin-top:1rem"><div class="table-scroll"><table><thead><tr><th scope="col">Recibida</th><th scope="col">Asunto</th><th scope="col">Canal</th><th scope="col">Respuesta</th></tr></thead><tbody>
    ${cs.map((c) => `<tr><td>${fFechaHora(c.recibida_at)}<br><span class="small muted">${esc(c.gamertag || "")}</span></td><td>${esc(c.asunto)}</td><td>${esc(c.canal || "")}</td>
      <td>${c.respondida_at ? `<span class="flag ${c.horas <= 24 ? "ok" : "bajo"}">${c.horas <= 24 ? "✔" : "⚠"} ${num(c.horas, " h")}</span>` : `<button class="btn sm ghost" data-resp="${c.id}">Marcar respondida</button>`}</td></tr>`).join("")}
    </tbody></table></div></section>`;
  enlazarSelector();
  $$("[data-resp]").forEach((b) => (b.onclick = async () => { const x = await api("staff/consultas", { method: "POST", body: { id: +b.dataset.resp } }); toast(x.mensaje || "Listo."); if (!x.demo) render(); }));
  $("#nueva-c").onclick = () => { const dl = dialogo(`<h2>Registrar consulta</h2><form id="f-c"><div class="field"><label for="c-as">Asunto</label><input id="c-as" name="asunto" required></div><div class="field"><label for="c-ca">Canal</label><select id="c-ca" name="canal"><option>WhatsApp</option><option>Discord</option><option>Correo</option><option>En persona</option></select></div><div class="dlg-foot"><button type="button" class="btn ghost sm" data-cerrar>Cancelar</button><button class="btn sm">Registrar</button></div></form>`);
    $("#f-c").onsubmit = async (e) => { e.preventDefault(); if (!e.target.reportValidity()) return; const x = await api("staff/consultas", { method: "POST", body: { ...Object.fromEntries(new FormData(e.target)), division_id: DIV } }); dl.close(); toast(x.mensaje || "Consulta registrada."); if (!x.demo) render(); }; };
}

async function vistaMiembro(id) {
  const main = layout("/division", cargando());
  const m = await api(`staff/miembros/${id}`);
  const campos = [["Correo", m.email], ["CIF", m.cif], ["Carrera", m.carrera], ["Teléfono", m.telefono], ["Cédula", m.cedula], ["Edad", m.edad], ["Divisiones", m.divisiones.join(", ")], ["Categoría", m.categoria], ["Ingreso", fFecha(m.fecha_ingreso)], ["Motivo de baja", m.baja_motivo]];
  main.innerHTML = `<p><a href="#/division">← Miembros</a></p><h1 class="page-title">${esc(m.gamertag)}</h1><p class="sub">${esc(m.nombre)} · ${chip(m.estado)} · ${num(m.pct, "%")} de participación · ${esc(m.convalidacion.texto)}</p>
    <div class="cols"><section class="panel"><h2>Ficha</h2><dl>${campos.filter(([, v]) => v != null && v !== "").map(([k, v]) => `<dt class="small muted">${k}</dt><dd style="margin:0 0 .5rem;font-weight:600">${esc(v)}</dd>`).join("")}</dl>
      <p class="small muted">Ves solo los datos que tu cargo necesita. Esta consulta quedó en el registro de actividad.</p></section>
    <section class="panel"><h2>Seguimiento</h2>${m.seguimientos.length ? `<ul class="lista">${m.seguimientos.map((s) => `<li><span>Inactivo desde ${fFecha(s.detectado_at)}<br><span class="small muted">${s.contactado_at ? `M5 el ${fFecha(s.contactado_at)} por ${esc(s.canal)} · ${esc(s.motivo || "")}` : "Sin contactar"}</span></span>${s.volvio === 1 ? '<span class="flag ok">✔ Volvió</span>' : ""}</li>`).join("")}</ul>` : `<p class="muted">Sin seguimientos.</p>`}</section></div>
    <section class="panel"><h2>Historial reciente</h2><div class="table-scroll"><table><thead><tr><th scope="col">Fecha</th><th scope="col">Actividad</th><th scope="col">Asistencia</th><th scope="col">Puntos</th></tr></thead><tbody>
      ${m.historial.map((h) => `<tr><td>${fFecha(h.fecha)}</td><td>${esc(h.tipo_nombre)}</td><td>${h.asistio ? "✔ Asistió" : "✖ No asistió"}</td><td>${h.puntos}</td></tr>`).join("")}</tbody></table></div></section>`;
}

// ---------------- Directiva ----------------
async function vistaDashboard() {
  const main = layout("/dashboard", cargando());
  const d = await api("dir/dashboard");
  const g = d.general, e = g.estados, tot = Object.values(e).reduce((a, b) => a + b, 0) || 1;
  const bajo = g.indicadores.filter((i) => i.cumple === false);
  const maxT = Math.max(...d.tendencia.map((t) => t.presentes / t.sesiones), 1);
  main.innerHTML = `<span class="eyebrow">${esc(d.semestre.nombre)}</span><h1 class="page-title">Dashboard general</h1><p class="sub">Indicadores calculados con los registros del propio sitio.</p>
    <div class="kpis">
      <div class="kpi"><div class="lbl">Membresías activas</div><div class="val">${e.nuevo + e.activo}</div><div class="meta">de ${g.total} registradas</div></div>
      <div class="kpi"><div class="lbl">Participación promedio</div><div class="val">${num(g.participacion_promedio, "%")}</div></div>
      <div class="kpi"><div class="lbl">Miembros UAM en el ${d.meta}%</div><div class="val">${g.alcanzan_80}</div><div class="meta">de ${g.uam} miembros UAM</div></div>
      <div class="kpi ${bajo.length ? "bajo" : "ok"}"><div class="lbl">Indicadores bajo meta</div><div class="val">${bajo.length}</div><div class="meta">${bajo.length ? "Van a la reunión mensual de capitanes" : "Todo en meta"}</div></div>
    </div>
    ${bajo.length ? `<div class="alert err"><b>Bajo meta:</b> ${bajo.map((i) => esc(i.nombre)).join(", ")}. Estos temas entran en la reunión mensual de capitanes, donde se registra la acción acordada.</div>` : ""}
    <section class="panel"><h2>Estados de los miembros</h2>
      <div class="stack" role="img" aria-label="${Object.entries(e).map(([k, v]) => `${ESTADO_NOMBRE[k]} ${v}`).join(", ")}">${Object.entries(e).filter(([, v]) => v).map(([k, v]) => `<span style="width:${(v / tot) * 100}%;background:var(--st-${k})" title="${ESTADO_NOMBRE[k]}: ${v}"></span>`).join("")}</div>
      <div class="leyenda">${Object.entries(e).map(([k, v]) => `<span><i style="background:var(--st-${k})"></i>${ESTADO_NOMBRE[k]}: <b>${v}</b> (${Math.round((v / tot) * 100)}%)</span>`).join("")}</div>
    </section>
    <div class="cols">
      <section class="panel"><h2>Asistencia promedio por encuentro</h2><p class="small muted" style="margin-top:-.5rem">Personas por encuentro presencial, por semana del semestre</p>
        <div class="barras">${d.tendencia.map((t) => { const v = Math.round((t.presentes / t.sesiones) * 10) / 10; return `<div class="b" tabindex="0" style="height:${(v / maxT) * 100}%" aria-label="Semana ${t.semana}: ${num(v)} personas"><span class="tip">Semana ${t.semana}: ${num(v)} por encuentro</span></div>`; }).join("")}</div>
        <div class="ejes"><span>Semana 1</span><span>Semana ${d.tendencia.at(-1)?.semana ?? ""}</span></div></section>
      <section class="panel"><h2>Participación por división</h2><p class="small muted" style="margin-top:-.5rem">Promedio de cada división; la línea marca el ${d.meta}%</p>
        ${d.porDivision.map((x) => `<div class="hbar"><span>${esc(x.nombre)}</span><span class="t" role="img" aria-label="${esc(x.nombre)}: ${num(x.participacion_promedio)}%"><span class="f" style="width:${x.participacion_promedio || 0}%;display:block"></span><span class="m" style="left:${d.meta}%"></span></span><b>${num(x.participacion_promedio, "%")}</b></div>`).join("")}</section>
    </div>
    <section class="panel"><h2>Indicadores frente a sus metas</h2>${tablaIndicadores(g.indicadores)}
      <p class="small muted" style="margin-top:.8rem">Los indicadores de lectura semestral muestran un dato parcial hasta el cierre del semestre.</p></section>
    <section class="panel"><h2>Por división</h2><div class="table-scroll"><table><thead><tr><th scope="col">División</th><th scope="col">Miembros</th>${Object.keys(ESTADO_NOMBRE).map((k) => `<th scope="col">${ESTADO_NOMBRE[k]}</th>`).join("")}<th scope="col">Asistencia por encuentro</th><th scope="col">Cobertura de seguimiento</th><th scope="col">En el ${d.meta}%</th></tr></thead><tbody>
      ${d.porDivision.map((x) => `<tr><td><b>${esc(x.nombre)}</b></td><td>${x.total}</td>${Object.keys(ESTADO_NOMBRE).map((k) => `<td>${x.estados[k]}</td>`).join("")}<td>${num(x.asistencia)}</td><td>${num(x.cobertura, "%")}</td><td>${x.alcanzan_80} de ${x.uam}</td></tr>`).join("")}</tbody></table></div></section>
    <div class="cols">
      <section class="panel"><h2>Perfil de la comunidad</h2><p class="small muted" style="margin-top:-.5rem">Solo datos agrupados: la edad y el sexo no se muestran por persona.</p>
        ${["edad", "sexo"].map((k) => { const t = Object.values(d.perfil[k]).reduce((a, b) => a + b, 0) || 1; const nom = { F: "Femenino", M: "Masculino", O: "Otro", N: "No dice" };
          return `<h3 style="font-size:1.1rem">${k === "edad" ? "Edad" : "Sexo"}</h3>${Object.entries(d.perfil[k]).sort().map(([kk, v]) => `<div class="hbar"><span>${esc(nom[kk] || kk)}</span><span class="t"><span class="f" style="width:${(v / t) * 100}%;display:block"></span></span><b>${Math.round((v / t) * 100)}%</b></div>`).join("")}`; }).join("")}</section>
      <section class="panel"><h2>Acuerdos de la reunión de capitanes</h2><ul class="lista">${d.acuerdos.map((a) => `<li><span><b>${esc(g.indicadores.find((i) => i.clave === a.indicador)?.nombre || a.indicador)}</b><br>${esc(a.accion)}</span><span class="small muted">${fFecha(a.fecha)}</span></li>`).join("") || "<li class='muted'>Sin acuerdos registrados.</li>"}</ul>
        <form id="f-acuerdo" style="margin-top:1rem"><div class="field"><label for="ac-ind">Indicador</label><select id="ac-ind" name="indicador">${g.indicadores.map((i) => `<option value="${i.clave}"${i.cumple === false ? " selected" : ""}>${esc(i.nombre)}</option>`).join("")}</select></div>
          <div class="field"><label for="ac-acc">Acción acordada</label><textarea id="ac-acc" name="accion" rows="2" required></textarea></div><button class="btn sm">Registrar acuerdo</button></form></section>
    </div>`;
  $("#f-acuerdo").onsubmit = async (ev) => { ev.preventDefault(); if (!ev.target.reportValidity()) return; const r = await api("dir/acuerdos", { method: "POST", body: Object.fromEntries(new FormData(ev.target)) }); toast(r.mensaje || "Acuerdo registrado."); if (!r.demo) render(); };
}

async function vistaConvalidacion() {
  const main = layout("/convalidacion", cargando());
  const r = await api("dir/convalidacion");
  main.innerHTML = `<div class="toolbar no-print"><button class="btn sm" id="imprimir">Imprimir o guardar en PDF</button><a class="btn sm ghost" href="/api/dir/convalidacion.csv">Descargar CSV</a></div>
    <section class="panel">
      <div class="reporte-head"><img src="/img/logo-color-240.webp" alt="Jaguares E-Sports"><div><h1 style="font-size:2rem;margin:0">Reporte de convalidación</h1><p style="margin:0">${esc(r.semestre.nombre)} · Para Vida Estudiantil, Universidad Americana</p></div></div>
      <p>Miembros UAM que alcanzaron el <b>${r.meta}%</b> de participación: <b>${r.filas.length}</b> de ${r.total_uam}. El club informa; la convalidación de créditos y horas la decide la universidad.</p>
      <div class="table-scroll"><table><thead><tr><th scope="col">Nombre</th><th scope="col">CIF</th><th scope="col">Carrera</th><th scope="col">Correo institucional</th><th scope="col">Teléfono</th><th scope="col">División</th><th scope="col">Observaciones</th></tr></thead><tbody>
      ${r.filas.map((f) => `<tr><td>${esc(f.nombre)}</td><td>${esc(f.cif)}</td><td>${esc(f.carrera)}</td><td>${esc(f.email)}</td><td>${esc(f.telefono)}</td><td>${esc(f.division)}</td><td>${esc(f.observaciones || `${num(f.pct)}% de participación`)}</td></tr>`).join("")}</tbody></table></div>
      <p class="small muted" style="margin-top:1rem">Generado el ${fFechaHora(r.generado)} · Contiene datos personales: la consulta quedó en el registro de actividad.${ME.demo ? " · Datos ficticios de demostración." : ""}</p>
    </section>`;
  $("#imprimir").onclick = () => print();
}

async function vistaContenido() {
  const main = layout("/contenido", cargando());
  const d = await api("dir/contenido");
  const imgs = ["/img/foto-1", "/img/foto-2", "/img/foto-3", "/img/foto-4", "/img/foto-5", "/img/foto-6"];
  const selImg = `<select name="imagen">${imgs.map((i, k) => `<option value="${i}">Foto ${k + 1}</option>`).join("")}</select>`;
  main.innerHTML = `<h1 class="page-title">Eventos y noticias</h1><p class="sub">Lo que publiques aquí aparece en la portada pública. La preinscripción cierra 48 horas antes y la lista se publica en ese momento.</p>
    <div class="toolbar"><button class="btn sm" id="n-ev">Crear evento</button><button class="btn sm" id="n-no">Publicar noticia</button></div>
    <section class="panel"><h2>Eventos</h2><ul class="lista">${d.eventos.map((e) => `<li><span><b>${esc(e.titulo)}</b> ${e.division ? `<span class="tag">${esc(e.division)}</span>` : ""}<br><span class="small muted">${fFechaHora(e.fecha)} · ${e.preinscritos} preinscritos${e.cupo ? ` de ${e.cupo}` : ""}</span></span>
      <span class="toolbar" style="margin:0"><a class="btn sm ghost" href="/eventos/?e=${encodeURIComponent(e.slug)}" target="_blank" rel="noopener">Ver</a><button class="btn sm ghost" data-entrada="${e.id}">Lista de entrada</button></span></li>`).join("")}</ul></section>
    <section class="panel"><h2>Noticias</h2><ul class="lista">${d.noticias.map((n) => `<li><span><b>${esc(n.titulo)}</b><br><span class="small muted">${fFecha(n.fecha)} · ${esc(n.categoria || "")}</span></span><a class="btn sm ghost" href="/noticias/?n=${encodeURIComponent(n.slug)}" target="_blank" rel="noopener">Ver</a></li>`).join("")}</ul></section>`;
  $$("[data-entrada]").forEach((b) => (b.onclick = async () => { const l = await api(`dir/eventos/${b.dataset.entrada}/entrada`);
    dialogo(`<h2>Lista de entrada</h2><p class="small muted">Único lugar donde la directiva ve la cédula, solo para la entrada al evento. Esta consulta quedó registrada.</p><div class="table-scroll"><table><thead><tr><th>Nombre</th><th>Gamertag</th><th>Cédula</th></tr></thead><tbody>${l.map((x) => `<tr><td>${esc(x.nombre)}</td><td>${esc(x.gamertag)}</td><td>${esc(x.cedula)}</td></tr>`).join("") || "<tr><td colspan=3>Sin preinscritos.</td></tr>"}</tbody></table></div><div class="dlg-foot"><button class="btn sm" data-cerrar>Cerrar</button></div>`); }));
  $("#n-ev").onclick = () => { const dl = dialogo(`<h2>Crear evento</h2><form id="f-ev"><div class="field"><label for="e-t">Título</label><input id="e-t" name="titulo" required></div><div class="field"><label for="e-r">Resumen</label><input id="e-r" name="resumen" maxlength="200"></div>
      <div class="field"><label for="e-d">Descripción</label><textarea id="e-d" name="descripcion" rows="3"></textarea></div><div class="field"><label for="e-f">Fecha y hora</label><input id="e-f" name="fecha" type="datetime-local" required></div>
      <div class="field"><label for="e-l">Lugar</label><input id="e-l" name="lugar"></div><div class="field"><label for="e-dv">División</label><select id="e-dv" name="division_id"><option value="">Todo el club</option>${d.divisiones.map((x) => `<option value="${x.id}">${esc(x.nombre)}</option>`).join("")}</select></div>
      <div class="field"><label for="e-c">Cupo</label><input id="e-c" name="cupo" type="number" min="1"></div><div class="field"><label>Foto</label>${selImg}</div>
      <div class="dlg-foot"><button type="button" class="btn ghost sm" data-cerrar>Cancelar</button><button class="btn sm">Publicar</button></div></form>`);
    $("#f-ev").onsubmit = async (e) => { e.preventDefault(); if (!e.target.reportValidity()) return; const b = Object.fromEntries(new FormData(e.target)); b.fecha = new Date(b.fecha + "-06:00").toISOString(); const r = await api("dir/eventos", { method: "POST", body: b }); dl.close(); toast(r.mensaje); if (!r.demo) render(); }; };
  $("#n-no").onclick = () => { const dl = dialogo(`<h2>Publicar noticia</h2><form id="f-no"><div class="field"><label for="n-t">Título</label><input id="n-t" name="titulo" required></div><div class="field"><label for="n-c">Categoría</label><select id="n-c" name="categoria"><option>Club</option><option>Resultados</option><option>Eventos</option></select></div>
      <div class="field"><label for="n-r">Resumen</label><textarea id="n-r" name="resumen" rows="2" required></textarea></div><div class="field"><label for="n-b">Texto</label><textarea id="n-b" name="cuerpo" rows="5"></textarea></div>
      <div class="field"><label>Foto</label>${selImg}</div><div class="field"><label for="n-a">Descripción de la foto (para lectores de pantalla)</label><input id="n-a" name="imagen_alt"></div><p class="small muted">Publica fotos en que se reconoce a un miembro solo si autorizó sus fotos en la inscripción.</p>
      <div class="dlg-foot"><button type="button" class="btn ghost sm" data-cerrar>Cancelar</button><button class="btn sm">Publicar</button></div></form>`);
    $("#f-no").onsubmit = async (e) => { e.preventDefault(); if (!e.target.reportValidity()) return; const r = await api("dir/noticias", { method: "POST", body: Object.fromEntries(new FormData(e.target)) }); dl.close(); toast(r.mensaje); if (!r.demo) render(); }; };
}

async function vistaDirectorio() {
  const main = layout("/directorio", cargando());
  const l = await api("dir/directorio");
  main.innerHTML = `<h1 class="page-title">Directorio de cargos</h1><p class="sub">Los permisos se asignan al cargo, no a la persona. Logística reasigna los cargos al cambiar la directiva.</p>
    <section class="panel"><div class="table-scroll"><table><thead><tr><th scope="col">Cargo</th><th scope="col">División</th><th scope="col">Persona</th><th scope="col">Rol en el sitio</th></tr></thead><tbody>
    ${l.map((u) => `<tr><td><b>${esc(u.cargo || "")}</b></td><td>${esc(u.division || "Todo el club")}</td><td>${esc(u.nombre)} · ${esc(u.gamertag)}</td><td>${ROL_NOMBRE[u.rol]}</td></tr>`).join("")}</tbody></table></div></section>`;
}

// ---------------- Logística ----------------
async function vistaConfig() {
  const main = layout("/config", cargando());
  const { config: c, semestres } = await api("admin/config");
  const n = (name, v, label, step = 1) => `<div class="field"><label for="${name}">${label}</label><input id="${name}" name="${name}" type="number" step="${step}" value="${v}"></div>`;
  const metas = { induccion: "Tasa de inducción (%)", cobertura: "Cobertura de seguimiento (%)", respuesta_h: "Tiempo de respuesta (h)", reactivacion: "Reactivación (%)", desconexion: "Desconexión máx. (%)", nula: "Participación nula máx. (%)", claridad: "Claridad inicial (/5)", csat: "CSAT (/5)", nps: "NPS", reconocimiento: "Reconocimiento (/5)", trazabilidad: "No sabe dónde consultar máx. (%)" };
  main.innerHTML = `<h1 class="page-title">Configuración</h1><p class="sub">Umbrales, puntos y metas. Cada cambio queda en el registro de actividad.</p>
    <form id="f-cfg"><div class="cols">
      <section class="panel"><h2>Puntos por actividad</h2>${n("p_discord", c.puntos.discord, "Entrenamiento en Discord")}${n("p_presencial", c.puntos.presencial, "Práctica presencial")}${n("p_evento", c.puntos.evento, "Evento")}${n("p_torneo", c.puntos.torneo, "Torneo (opcional, suma como apoyo)")}</section>
      <section class="panel"><h2>Estados y convalidación</h2>${n("inactivo_encuentros", c.inactivo_encuentros, "Encuentros seguidos sin venir para Inactivo")}${n("desvinculado_dias", c.desvinculado_dias, "Días sin asistir para Desvinculado")}${n("nuevo_dias", c.nuevo_dias, "Días como Nuevo")}${n("plazo_m5_dias", c.plazo_m5_dias, "Plazo para el M5 (días)")}${n("meta_convalidacion", c.meta_convalidacion, "Meta de convalidación (%)")}</section>
      <section class="panel"><h2>Metas de los indicadores</h2>${Object.entries(metas).map(([k, l]) => n("m_" + k, c.metas[k], l, "0.01")).join("")}</section>
    </div><button class="btn">Guardar configuración</button></form>
    <section class="panel" style="margin-top:1.5rem"><h2>Semestre</h2><ul class="lista">${semestres.map((s) => `<li><span><b>${esc(s.nombre)}</b><br><span class="small muted">${fFecha(s.inicio)} – ${fFecha(s.fin)}</span></span>${s.abierto ? '<span class="flag ok">Abierto</span>' : '<span class="flag na">Cerrado</span>'}</li>`).join("")}</ul>
      <div class="toolbar" style="margin-top:1rem"><button class="btn sm ghost" id="cerrar-sem">Cerrar semestre</button><button class="btn sm ghost" id="conservar">Aplicar conservación de datos</button>${ME.demo ? `<button class="btn sm ghost" id="reset-demo">Regenerar datos de la demo</button>` : ""}</div>
      <p class="small muted">Conservación: los datos de quien se dio de baja hace más de un año se anonimizan; el historial queda solo para indicadores.</p></section>`;
  $("#f-cfg").onsubmit = async (e) => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const v = (k) => Number(f[k]);
    const body = { puntos: { discord: v("p_discord"), presencial: v("p_presencial"), evento: v("p_evento"), torneo: v("p_torneo") }, inactivo_encuentros: v("inactivo_encuentros"), desvinculado_dias: v("desvinculado_dias"), nuevo_dias: v("nuevo_dias"), plazo_m5_dias: v("plazo_m5_dias"), meta_convalidacion: v("meta_convalidacion"), metas: Object.fromEntries(Object.keys(metas).map((k) => [k, v("m_" + k)])) };
    const r = await api("admin/config", { method: "PUT", body }); toast(r.mensaje);
  };
  $("#cerrar-sem").onclick = async () => toast((await api("admin/semestre", { method: "POST", body: { accion: "cerrar" } })).mensaje);
  $("#conservar").onclick = async () => toast((await api("admin/conservacion", { method: "POST" })).mensaje);
  const rd = $("#reset-demo"); if (rd) rd.onclick = async () => { toast((await api("admin/demo/reset", { method: "POST" })).mensaje); ME = { autenticado: false, demo: true }; go("/demo"); };
}

async function vistaUsuarios() {
  const main = layout("/usuarios", cargando());
  const { usuarios, divisiones } = await api("admin/usuarios");
  let q = "";
  const pinta = () => { $("#tb-u").innerHTML = usuarios.filter((u) => !q || `${u.nombre} ${u.gamertag} ${u.email}`.toLowerCase().includes(q)).slice(0, 80).map((u) => `<tr><td><b>${esc(u.gamertag)}</b><br><span class="small">${esc(u.nombre)}</span></td><td class="small">${esc(u.email)}</td>
    <td>${ROL_NOMBRE[u.rol]}${u.cargo ? `<br><span class="small muted">${esc(u.cargo)}${u.division_id ? " · " + esc(divisiones.find((d) => d.id === u.division_id)?.nombre) : ""}</span>` : ""}</td><td>${u.rol === "miembro" ? "—" : u.totp ? '<span class="flag ok">✔ Activa</span>' : '<span class="flag bajo">Pendiente</span>'}</td><td><button class="btn sm ghost" data-u="${u.id}">Cambiar</button></td></tr>`).join("");
    $$("[data-u]").forEach((b) => (b.onclick = () => editar(usuarios.find((x) => x.id === +b.dataset.u)))); };
  const editar = (u) => { const dl = dialogo(`<h2>Rol de ${esc(u.gamertag)}</h2><form id="f-rol"><div class="field"><label for="r-rol">Rol</label><select id="r-rol" name="rol">${Object.entries(ROL_NOMBRE).map(([k, v]) => `<option value="${k}"${k === u.rol ? " selected" : ""}>${v}</option>`).join("")}</select></div>
      <div class="field"><label for="r-cargo">Cargo</label><input id="r-cargo" name="cargo" value="${esc(u.cargo || "")}" placeholder="Capitán, Co-capitán, Vicecapitán, Presidencia…"></div>
      <div class="field"><label for="r-div">División (solo capitanes)</label><select id="r-div" name="division_id"><option value="">—</option>${divisiones.map((d) => `<option value="${d.id}"${d.id === u.division_id ? " selected" : ""}>${esc(d.nombre)}</option>`).join("")}</select></div>
      <p class="small muted">Cuando alguien deja un cargo, retírale el rol el mismo día. El cambio cierra sus sesiones abiertas y queda registrado.</p>
      <div class="dlg-foot"><button type="button" class="btn ghost sm" data-cerrar>Cancelar</button><button class="btn sm">Guardar</button></div></form>`);
    $("#f-rol").onsubmit = async (e) => { e.preventDefault(); try { const r = await api(`admin/usuarios/${u.id}`, { method: "PUT", body: Object.fromEntries(new FormData(e.target)) }); dl.close(); toast(r.mensaje); if (!r.demo) render(); } catch (err) { toast(err.message); } }; };
  main.innerHTML = `<h1 class="page-title">Roles y cargos</h1><p class="sub">Capitanes, directiva y Logística necesitan verificación en dos pasos. Las cuentas con permisos se revisan en cada cambio de directiva.</p>
    <div class="toolbar"><label class="sr-only" for="buscar">Buscar</label><input id="buscar" type="search" placeholder="Buscar por nombre, gamertag o correo"></div>
    <section class="panel"><div class="table-scroll"><table><thead><tr><th scope="col">Persona</th><th scope="col">Correo</th><th scope="col">Rol</th><th scope="col">Dos pasos</th><th scope="col"><span class="sr-only">Acciones</span></th></tr></thead><tbody id="tb-u"></tbody></table></div></section>`;
  $("#buscar").oninput = (e) => { q = e.target.value.toLowerCase(); pinta(); };
  pinta();
}

async function vistaAuditoria() {
  const main = layout("/auditoria", cargando());
  const l = await api("admin/auditoria");
  main.innerHTML = `<h1 class="page-title">Registro de actividad</h1><p class="sub">Quién vio, cambió o exportó datos personales, y cuándo. Nadie puede editar ni borrar este registro.</p>
    <section class="panel"><div class="table-scroll"><table><thead><tr><th scope="col">Cuándo</th><th scope="col">Quién</th><th scope="col">Acción</th><th scope="col">Sobre</th><th scope="col">Detalle</th></tr></thead><tbody>
    ${l.map((a) => `<tr><td class="small">${fmt(a.at + (a.at.includes("Z") || a.at.includes("T") ? "" : "Z"), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</td><td>${esc(a.nombre || "Sistema")}<br><span class="small muted">${ROL_NOMBRE[a.rol] || ""}</span></td><td><span class="tag">${esc(a.accion)}</span></td><td class="small">${esc(a.entidad || "")} ${esc(a.entidad_id || "")}</td><td class="small">${esc(a.detalle || "")}</td></tr>`).join("") || `<tr><td colspan="5" class="muted">Sin actividad registrada todavía.</td></tr>`}</tbody></table></div></section>`;
}

function vistaExportar() {
  layout("/exportar", `<h1 class="page-title">Exportar datos</h1><p class="sub">Solo Logística exporta la base completa. Cada exportación queda registrada.</p>
    <div class="cols"><section class="panel"><h2>Exportación anonimizada</h2><p>Sin nombres, CIF, cédulas, correos ni teléfonos. Es la que se usa para análisis y para la tesis.</p><a class="btn" href="/api/admin/export.csv?anon=1">Descargar CSV anonimizado</a></section>
    <section class="panel"><h2>Base completa</h2><p>Incluye datos personales descifrados. Úsala solo para respaldos o migraciones, y guárdala cifrada.</p><a class="btn ghost" href="/api/admin/export.csv?anon=0">Descargar base completa</a></section></div>`);
}

// ---------------- Router ----------------
async function render() {
  const h = location.hash.replace(/^#/, "") || "/";
  try {
    pintarCabecera(); tourbar();
    if (h.startsWith("/paso/")) return irPaso(+h.split("/")[2]);
    if (h === "/demo") return ME.demo ? vistaDemo() : go("/");
    if (!ME.autenticado) return ME.demo && h === "/" ? vistaDemo() : vistaLogin();
    if (h === "/dos-pasos" || ME.totp_pendiente) return vistaDosPasos();
    const rol = ME.usuario.rol;
    const rutas = {
      "/portal": [0, vistaPortal], "/division": [1, vistaDivision], "/sesiones": [1, vistaSesiones], "/pasar-lista": [1, irAPasarLista], "/seguimiento": [1, vistaSeguimiento],
      "/bienvenida": [1, vistaBienvenida], "/mensajes": [1, vistaMensajes], "/consultas": [1, vistaConsultas],
      "/dashboard": [2, vistaDashboard], "/convalidacion": [2, vistaConvalidacion], "/contenido": [2, vistaContenido], "/directorio": [2, vistaDirectorio],
      "/config": [3, vistaConfig], "/usuarios": [3, vistaUsuarios], "/auditoria": [3, vistaAuditoria], "/exportar": [3, vistaExportar],
    };
    const m = h.match(/^\/(sesion|miembro)\/(\d+)$/);
    if (m && NIVEL[rol] >= 1) return m[1] === "sesion" ? vistaSesion(m[2]) : vistaMiembro(m[2]);
    const r = rutas[h];
    if (!r || NIVEL[rol] < r[0]) return go(inicioDe(rol));
    await r[1]();
    $("#main")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  } catch (err) {
    console.error(err);
    const main = $("#main");
    if (main) main.insertAdjacentHTML("afterbegin", `<div class="alert err">${esc(err.message)}</div>`);
  }
}

window.addEventListener("hashchange", render);
(async () => {
  try { ME = await api("auth/me"); } catch { ME = { autenticado: false }; }
  render();
})();

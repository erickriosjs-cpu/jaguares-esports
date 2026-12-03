// API de Jaguares E-Sports (Cloudflare Pages Functions + D1)
import {
  HttpError, json, esDemo, all, first, run, leerJSON, texto, DIA, sha256, tokenAleatorio,
  hashPassword, verificarPassword, cifrar, descifrar, secretoTOTP, verificarTOTP, verificarTurnstile, auditar,
} from "../_lib/util.js";
import { sesionActual, exigir, crearSesion, cookieSesion, COOKIE, divisionesPermitidas, registrarIntento, ROLES_STAFF, NIVEL } from "../_lib/auth.js";
import { cargarTodo, cargarExtras, cargarConfig, semestreActual } from "../_lib/datos.js";
import { estadoDe, participacion, convalidacion, historial, bienvenidaDe, indicadores, indexar, ESTADOS, TIPOS, CATEGORIAS, CONFIG_BASE } from "../_lib/logica.js";
import { generarDemo, TABLAS_DEMO, PERFILES_DEMO } from "../_lib/demo.js";
import { enviarCorreo } from "../_lib/correo.js";
import { ESQUEMA } from "../_lib/esquema.js";

const rutas = [];
const ruta = (metodo, patron, fn) => {
  const keys = [];
  const re = new RegExp("^" + patron.replace(/:(\w+)/g, (_, k) => (keys.push(k), "([^/]+)")) + "$");
  rutas.push({ metodo, re, keys, fn });
};

const NO_GUARDA = (extra = {}) => json({ ok: true, demo: true, mensaje: "Modo demostración: los cambios no se guardan.", ...extra });
const H48 = 48 * 3600000;
const csv = (filas) => filas.map((f) => f.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");

// ======================= Público =======================
ruta("GET", "public/config", async ({ env }) =>
  json({ demo: esDemo(env), turnstile_sitekey: env.TURNSTILE_SITEKEY || null, google: !!env.GOOGLE_CLIENT_ID }));

function eventoPublico(e, ahora = Date.now()) {
  const f = new Date(e.fecha).getTime();
  return {
    slug: e.slug, titulo: e.titulo, resumen: e.resumen, descripcion: e.descripcion, fecha: e.fecha, lugar: e.lugar,
    division: e.division, imagen: e.imagen, imagen_alt: e.imagen_alt, cupo: e.cupo, resultados: e.resultados,
    cierre: new Date(f - H48).toISOString(),
    preinscripcion_abierta: ahora < f - H48, lista_publicada: ahora >= f - H48, pasado: ahora > f + 6 * 3600000,
  };
}

ruta("GET", "public/home", async ({ env }) => {
  const ahora = Date.now();
  const [eventos, noticias, divisiones] = await Promise.all([
    all(env.DB, "SELECT e.*, d.nombre AS division FROM eventos e LEFT JOIN divisiones d ON d.id = e.division_id WHERE e.publicado = 1 ORDER BY e.fecha"),
    all(env.DB, "SELECT slug, titulo, categoria, fecha, resumen, imagen, imagen_alt FROM noticias WHERE publicado = 1 ORDER BY fecha DESC LIMIT 60"),
    all(env.DB, "SELECT id, slug, nombre, tipo, descripcion FROM divisiones WHERE activa = 1 ORDER BY orden"),
  ]);
  const ev = eventos.map((e) => eventoPublico(e, ahora));
  return json({
    eventos: ev.filter((e) => !e.pasado),
    eventos_pasados: ev.filter((e) => e.pasado).reverse(),
    noticias, divisiones,
  }, 200, { "cache-control": "public, max-age=60" });
});

ruta("GET", "public/eventos/:slug", async ({ env, p }) => {
  const e = await first(env.DB, "SELECT e.*, d.nombre AS division FROM eventos e LEFT JOIN divisiones d ON d.id = e.division_id WHERE e.slug = ? AND e.publicado = 1", p.slug);
  if (!e) throw new HttpError(404, "Evento no encontrado.");
  const out = eventoPublico(e);
  // La lista cerrada se publica 48 horas antes (solo gamertags)
  out.participantes = out.lista_publicada ? (await all(env.DB, "SELECT gamertag FROM preinscripciones WHERE evento_id = ? ORDER BY creada_at, id", e.id)).map((r) => r.gamertag) : [];
  return json(out);
});

ruta("POST", "public/eventos/:slug/preinscripcion", async ({ env, p, request, ip }) => {
  const b = await leerJSON(request);
  if (b.website) return json({ ok: true, mensaje: "Listo." }); // campo trampa
  const e = await first(env.DB, "SELECT * FROM eventos WHERE slug = ? AND publicado = 1", p.slug);
  if (!e) throw new HttpError(404, "Evento no encontrado.");
  if (Date.now() >= new Date(e.fecha).getTime() - H48) throw new HttpError(409, "La preinscripción ya cerró: cierra 48 horas antes del evento.");
  const nombre = texto(b.nombre, 120), gamertag = texto(b.gamertag, 40), email = texto(b.email, 160).toLowerCase();
  if (!nombre || !gamertag || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, "Completa tu nombre, gamertag y un correo válido.");
  if (!(await verificarTurnstile(env, b.turnstile, ip))) throw new HttpError(400, "No pudimos verificar que eres una persona. Intenta de nuevo.");
  if (e.cupo) {
    const n = (await first(env.DB, "SELECT COUNT(*) n FROM preinscripciones WHERE evento_id = ?", e.id)).n;
    if (n >= e.cupo) throw new HttpError(409, "El cupo de este evento ya está lleno.");
  }
  if (esDemo(env)) return json({ ok: true, demo: true, mensaje: `¡Listo, ${gamertag}! (Modo demostración: la preinscripción no se guardó.)` });
  const m = await first(env.DB, "SELECT id FROM miembros WHERE email = ?", email);
  try {
    await run(env.DB, "INSERT INTO preinscripciones (evento_id, miembro_id, nombre, gamertag, email) VALUES (?,?,?,?,?)", e.id, m?.id ?? null, nombre, gamertag, email);
  } catch { throw new HttpError(409, "Este correo ya está preinscrito en el evento."); }
  return json({ ok: true, mensaje: `¡Listo, ${gamertag}! Quedaste preinscrito. La lista se publica 48 horas antes del evento.` });
});

ruta("GET", "public/noticias/:slug", async ({ env, p }) => {
  const n = await first(env.DB, "SELECT * FROM noticias WHERE slug = ? AND publicado = 1", p.slug);
  if (!n) throw new HttpError(404, "Noticia no encontrada.");
  return json(n);
});

// Firma simple con HMAC para la cookie de cuenta Google verificada
async function firmar(env, valor) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.SESSION_SECRET || "solo-demo"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(valor)));
  return btoa(String.fromCharCode(...sig)).replace(/[+/=]/g, "");
}

ruta("POST", "public/inscripcion", async ({ env, request, ip }) => {
  const b = await leerJSON(request);
  if (b.website) return json({ ok: true, mensaje: "Recibimos tu inscripción." });
  if (!(await verificarTurnstile(env, b.turnstile, ip))) throw new HttpError(400, "No pudimos verificar que eres una persona. Intenta de nuevo.");
  const tipo = b.tipo === "externo" ? "externo" : "uam";
  const d = {
    nombre: texto(b.nombre, 120), gamertag: texto(b.gamertag, 40), email: texto(b.email, 160).toLowerCase(),
    telefono: texto(b.telefono, 30), cif: texto(b.cif, 12), carrera: texto(b.carrera, 120), cedula: texto(b.cedula, 20).toUpperCase(),
    edad: parseInt(b.edad, 10), sexo: ["F", "M", "O", "N"].includes(b.sexo) ? b.sexo : null,
    nivel: ["casual", "amateur", "tier2"].includes(b.nivel) ? b.nivel : "casual", discord: texto(b.discord, 40) || null,
    divisiones: Array.isArray(b.divisiones) ? b.divisiones.map(Number).filter(Number.isInteger).slice(0, 6) : [],
  };
  const err = [];
  if (!b.consentimiento) err.push("Necesitamos tu consentimiento al aviso de privacidad.");
  if (!d.nombre || !d.gamertag) err.push("Completa tu nombre y tu gamertag.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) err.push("Escribe un correo válido.");
  if (tipo === "uam" && !d.email.endsWith("@uamv.edu.ni")) err.push("Los miembros UAM se inscriben con su correo @uamv.edu.ni.");
  if (tipo === "uam" && (!/^\d{6,12}$/.test(d.cif) || !d.carrera)) err.push("Escribe tu CIF (solo números) y tu carrera.");
  if (tipo === "externo" && !d.cedula) err.push("Los miembros externos necesitan su cédula.");
  if (tipo === "externo" && String(b.password || "").length < 10) err.push("La contraseña debe tener al menos 10 caracteres.");
  if (!d.telefono) err.push("Escribe tu teléfono.");
  if (!(d.edad >= 14 && d.edad <= 80) || !d.sexo) err.push("Completa tu edad y sexo.");
  if (!d.divisiones.length) err.push("Elige al menos una división.");
  if (err.length) throw new HttpError(400, err.join(" "));

  if (esDemo(env)) return json({ ok: true, demo: true, mensaje: "Modo demostración: validamos tu inscripción, pero no se guardó. En el sitio real, tu capitán te escribe en menos de 48 horas." });

  // UAM: el correo debe venir verificado por Google, si está configurado
  if (tipo === "uam" && env.GOOGLE_CLIENT_ID) {
    const c = (request.headers.get("cookie") || "").match(/jg_g=([^;]+)/)?.[1];
    const [em, sig] = decodeURIComponent(c || "").split("|");
    if (em !== d.email || sig !== (await firmar(env, em))) throw new HttpError(400, "Verifica tu cuenta institucional de Google antes de enviar.");
  }
  const existe = await first(env.DB, "SELECT id FROM miembros WHERE email = ? OR (cif IS NOT NULL AND cif = ?)", d.email, d.cif || "-");
  if (existe) throw new HttpError(409, "Ya existe una inscripción con ese correo o CIF. Entra a tu portal o escribe a la directiva.");
  const ahora = new Date().toISOString();
  const r = await run(env.DB, `INSERT INTO miembros (tipo, nombre, gamertag, cif, cedula_cif, email, telefono_cif, carrera, edad, sexo, categoria, discord, fecha_ingreso, fotos_autorizadas, consentimiento_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, tipo, d.nombre, d.gamertag, tipo === "uam" ? d.cif : null, await cifrar(env, d.cedula), d.email,
    await cifrar(env, d.telefono), tipo === "uam" ? d.carrera : null, d.edad, d.sexo, d.nivel, d.discord, ahora, b.fotos ? 1 : 0, ahora);
  const mid = r.meta.last_row_id;
  const divs = await all(env.DB, `SELECT id FROM divisiones WHERE activa = 1 AND id IN (${d.divisiones.map(() => "?").join(",")})`, ...d.divisiones);
  await env.DB.batch(divs.map((x) => env.DB.prepare("INSERT INTO miembro_division (miembro_id, division_id, desde) VALUES (?,?,?)").bind(mid, x.id, ahora)));
  await run(env.DB, "INSERT INTO bienvenida (miembro_id) VALUES (?)", mid);
  const u = await run(env.DB, "INSERT INTO usuarios (miembro_id, email, pass_hash, rol, email_verificado) VALUES (?,?,?,?,?)",
    mid, d.email, tipo === "externo" ? await hashPassword(String(b.password)) : null, "miembro", tipo === "uam" ? 1 : 0);
  await auditar(env, { ip }, "crear", "miembro", mid, "Inscripción desde el formulario público");
  if (tipo === "externo") {
    const tok = tokenAleatorio(24);
    await run(env.DB, "INSERT INTO verificaciones (token, usuario_id, vence) VALUES (?,?,?)", await sha256(tok), u.meta.last_row_id, new Date(Date.now() + 3 * DIA).toISOString());
    const url = new URL(request.url); url.pathname = "/api/auth/verificar"; url.search = `?t=${tok}`;
    await enviarCorreo(env, { para: d.email, asunto: "Verifica tu correo · Jaguares E-Sports", texto: `Hola, ${d.nombre}. Para activar tu cuenta abre este enlace: ${url}\n\nEl enlace vence en 3 días.` });
  }
  return json({ ok: true, mensaje: tipo === "externo"
    ? "Recibimos tu inscripción. Te enviamos un correo para verificar tu cuenta. Tu capitán te escribirá en menos de 48 horas."
    : "Recibimos tu inscripción. Ya puedes entrar al portal con tu cuenta institucional. Tu capitán te escribirá en menos de 48 horas." });
});

// ======================= Acceso =======================
async function datosSesion(env, auth) {
  if (!auth || auth.expirada) return { autenticado: false, expirada: !!auth?.expirada, demo: esDemo(env) };
  const u = auth.usuario;
  const m = u.miembro_id ? await first(env.DB, "SELECT nombre, gamertag, tipo FROM miembros WHERE id = ?", u.miembro_id) : null;
  const div = u.division_id ? await first(env.DB, "SELECT nombre FROM divisiones WHERE id = ?", u.division_id) : null;
  return { autenticado: true, demo: esDemo(env), totp_pendiente: auth.totpPendiente, totp_configurado: !!auth.sesion.totp_secreto,
    usuario: { rol: u.rol, cargo: u.cargo, division_id: u.division_id, division: div?.nombre, nombre: m?.nombre, gamertag: m?.gamertag, tipo: m?.tipo } };
}

ruta("GET", "auth/me", async ({ env, auth }) => json(await datosSesion(env, auth)));

ruta("GET", "auth/demo/perfiles", async ({ env }) => {
  if (!esDemo(env)) throw new HttpError(404, "No disponible.");
  return json(PERFILES_DEMO);
});

ruta("POST", "auth/demo", async ({ env, request }) => {
  if (!esDemo(env)) throw new HttpError(404, "El modo demostración no está activo en este sitio.");
  const b = await leerJSON(request);
  const perfil = PERFILES_DEMO[b.perfil];
  if (!perfil) throw new HttpError(400, "Perfil de demostración desconocido.");
  const token = await crearSesion(env, perfil.usuario_id, { totpOk: true, demo: true });
  return json({ ok: true }, 200, { "set-cookie": cookieSesion(token) });
});

ruta("POST", "auth/login", async ({ env, request, ip }) => {
  const b = await leerJSON(request);
  const email = texto(b.email, 160).toLowerCase();
  const u = await first(env.DB, "SELECT * FROM usuarios WHERE email = ? AND activo = 1", email);
  const generico = new HttpError(401, "Correo o contraseña incorrectos.");
  if (!u || !u.pass_hash) { await verificarPassword("x", "pbkdf2$1$AAAA$AAAA"); throw generico; }
  if (u.bloqueado_hasta && new Date(u.bloqueado_hasta).getTime() > Date.now())
    throw new HttpError(429, "Tu cuenta está bloqueada por 15 minutos después de cinco intentos fallidos.");
  const ok = await verificarPassword(String(b.password || ""), u.pass_hash);
  await registrarIntento(env, u, ok);
  await auditar(env, { usuario: u, ip }, "login", "usuario", u.id, ok ? "Acceso correcto" : "Contraseña incorrecta");
  if (!ok) throw generico;
  if (!u.email_verificado) throw new HttpError(403, "Verifica tu correo antes de entrar. Revisa tu bandeja de entrada.");
  const token = await crearSesion(env, u.id);
  return json({ ok: true, totp: ROLES_STAFF.includes(u.rol) }, 200, { "set-cookie": cookieSesion(token) });
});

ruta("GET", "auth/verificar", async ({ env, url }) => {
  const h = await sha256(url.searchParams.get("t") || "");
  const v = await first(env.DB, "SELECT * FROM verificaciones WHERE token = ?", h);
  if (!v || new Date(v.vence).getTime() < Date.now()) return Response.redirect(new URL("/app/?verificacion=vencida", url), 302);
  await run(env.DB, "UPDATE usuarios SET email_verificado = 1 WHERE id = ?", v.usuario_id);
  await run(env.DB, "DELETE FROM verificaciones WHERE token = ?", h);
  return Response.redirect(new URL("/app/?verificacion=ok", url), 302);
});

ruta("POST", "auth/logout", async ({ env, auth }) => {
  if (auth?.hash) await run(env.DB, "DELETE FROM sesiones WHERE token = ?", auth.hash);
  return json({ ok: true }, 200, { "set-cookie": `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
});

// Verificación en dos pasos (obligatoria para capitanes, directiva y Logística)
ruta("POST", "auth/totp", async ({ env, auth, request, ip }) => {
  if (!auth || auth.expirada) throw new HttpError(401, "Inicia sesión para continuar.");
  const b = await leerJSON(request);
  const s = auth.sesion;
  if (!s.totp_secreto) {
    if (!b.codigo) {
      const secreto = s.totp_pendiente || secretoTOTP();
      await run(env.DB, "UPDATE sesiones SET totp_pendiente = ? WHERE token = ?", secreto, auth.hash);
      return json({ configurar: true, secreto, uri: `otpauth://totp/Jaguares%20E-Sports:${encodeURIComponent(s.email)}?secret=${secreto}&issuer=Jaguares%20E-Sports` });
    }
    if (!s.totp_pendiente || !(await verificarTOTP(s.totp_pendiente, b.codigo))) throw new HttpError(400, "El código no es correcto. Revisa la hora de tu teléfono e intenta de nuevo.");
    await run(env.DB, "UPDATE usuarios SET totp_secreto = ? WHERE id = ?", s.totp_pendiente, auth.usuario.id);
  } else if (!(await verificarTOTP(s.totp_secreto, b.codigo))) {
    await auditar(env, { usuario: auth.usuario, ip }, "login", "usuario", auth.usuario.id, "Código de dos pasos incorrecto");
    throw new HttpError(400, "El código no es correcto.");
  }
  await run(env.DB, "UPDATE sesiones SET totp_ok = 1, totp_pendiente = NULL WHERE token = ?", auth.hash);
  return json({ ok: true });
});

// Google (cuenta institucional @uamv.edu.ni)
ruta("GET", "auth/google", async ({ env, url }) => {
  if (!env.GOOGLE_CLIENT_ID) return Response.redirect(new URL("/app/?google=no-configurado", url), 302);
  const state = tokenAleatorio(16);
  const next = url.searchParams.get("next") === "/inscripcion/" ? "/inscripcion/" : "/app/";
  const g = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  g.search = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: `${url.origin}/api/auth/google/callback`, response_type: "code", scope: "openid email profile", hd: "uamv.edu.ni", state, prompt: "select_account" });
  return new Response(null, { status: 302, headers: { location: g.toString(), "set-cookie": `jg_st=${state}|${next}; Path=/api/auth; HttpOnly; Secure; SameSite=Lax; Max-Age=600` } });
});

ruta("GET", "auth/google/callback", async ({ env, url, request, ip }) => {
  const [st, next] = decodeURIComponent((request.headers.get("cookie") || "").match(/jg_st=([^;]+)/)?.[1] || "").split("|");
  if (!st || st !== url.searchParams.get("state")) return Response.redirect(new URL("/app/?google=error", url), 302);
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code: url.searchParams.get("code") || "", client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: `${url.origin}/api/auth/google/callback`, grant_type: "authorization_code" }) });
  const tk = await r.json();
  if (!tk.id_token) return Response.redirect(new URL("/app/?google=error", url), 302);
  const payload = JSON.parse(atob(tk.id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  const email = String(payload.email || "").toLowerCase();
  if (!payload.email_verified || payload.hd !== "uamv.edu.ni" || !email.endsWith("@uamv.edu.ni"))
    return Response.redirect(new URL("/app/?google=dominio", url), 302);
  const u = await first(env.DB, "SELECT * FROM usuarios WHERE email = ? AND activo = 1", email);
  const verificada = `jg_g=${encodeURIComponent(email + "|" + (await firmar(env, email)))}; Path=/api/public; HttpOnly; Secure; SameSite=Lax; Max-Age=1800`;
  if (!u) {
    const dest = new URL("/inscripcion/", url); dest.search = new URLSearchParams({ email, nombre: payload.name || "" });
    return new Response(null, { status: 302, headers: { location: dest.toString(), "set-cookie": verificada } });
  }
  const token = await crearSesion(env, u.id);
  await auditar(env, { usuario: u, ip }, "login", "usuario", u.id, "Acceso con Google");
  const h = new Headers({ location: new URL(next === "/inscripcion/" ? "/app/" : next, url).toString() });
  h.append("set-cookie", cookieSesion(token));
  return new Response(null, { status: 302, headers: h });
});

// ======================= Portal del miembro =======================
ruta("GET", "me/portal", async ({ env, auth }) => {
  const u = exigir({ auth });
  if (!u.miembro_id) throw new HttpError(404, "Tu cuenta no tiene una ficha de miembro.");
  const ix = await cargarTodo(env);
  const m = ix.miembros.find((x) => x.id === u.miembro_id);
  const ahora = Date.now();
  const divs = (ix.divsDe.get(m.id) || []).map((r) => ix.divisiones.find((d) => d.id === r.division_id)).filter(Boolean);
  const part = participacion(ix, m, ahora);
  const capitanes = await all(env.DB, `SELECT u.cargo, u.division_id, m.nombre, m.gamertag, m.discord FROM usuarios u JOIN miembros m ON m.id = u.miembro_id
    WHERE u.rol = 'capitan' AND u.activo = 1 AND u.division_id IN (${divs.map(() => "?").join(",") || "0"})`, ...divs.map((d) => d.id));
  const proximas = ix.actividades.filter((a) => divs.some((d) => d.id === a.division_id) && new Date(a.fecha).getTime() > ahora)
    .sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 6);
  const eventos = (await all(env.DB, "SELECT e.*, d.nombre AS division FROM eventos e LEFT JOIN divisiones d ON d.id = e.division_id WHERE e.publicado = 1 AND e.fecha > ? ORDER BY e.fecha", new Date().toISOString()))
    .filter((e) => !e.division_id || divs.some((d) => d.id === e.division_id)).map((e) => eventoPublico(e));
  const encuestas = await all(env.DB, "SELECT e.id, e.titulo, e.tipo FROM encuesta_pendiente p JOIN encuestas e ON e.id = p.encuesta_id WHERE p.miembro_id = ? AND p.respondida = 0", m.id);
  const ficha = await first(env.DB, "SELECT cedula_cif, telefono_cif, edad, sexo, fotos_autorizadas FROM miembros WHERE id = ?", m.id);
  return json({
    perfil: { nombre: m.nombre, gamertag: m.gamertag, tipo: m.tipo, email: m.email, cif: m.cif, carrera: m.carrera, discord: m.discord,
      categoria: CATEGORIAS[m.categoria], fecha_ingreso: m.fecha_ingreso, telefono: await descifrar(env, ficha.telefono_cif), cedula: await descifrar(env, ficha.cedula_cif),
      edad: ficha.edad, sexo: ficha.sexo, fotos_autorizadas: !!ficha.fotos_autorizadas },
    divisiones: divs.map((d) => ({ id: d.id, nombre: d.nombre, tipo: d.tipo, discord_url: d.discord_url, participacion: participacion(ix, m, ahora, d.id) })),
    estado: { ...estadoDe(ix, m, ahora), nombre: ESTADOS[estadoDe(ix, m, ahora).estado] },
    participacion: part, meta: ix.config.meta_convalidacion, convalidacion: convalidacion(ix, m, part),
    puntos: ix.config.puntos, semestre: ix.semestre,
    historial: historial(ix, m, ahora).map((h) => ({ ...h, tipo_nombre: TIPOS[h.tipo], division: ix.divisiones.find((d) => d.id === h.division_id)?.nombre })),
    proximas: proximas.map((a) => ({ ...a, tipo_nombre: TIPOS[a.tipo], division: ix.divisiones.find((d) => d.id === a.division_id)?.nombre, codigo: undefined })),
    eventos, capitanes: capitanes.map((c) => ({ ...c, division: ix.divisiones.find((d) => d.id === c.division_id)?.nombre })), encuestas,
  });
});

ruta("POST", "me/codigo", async ({ env, auth, request }) => {
  const u = exigir({ auth });
  const b = await leerJSON(request);
  const codigo = texto(b.codigo, 10).toUpperCase();
  const a = await first(env.DB, "SELECT * FROM actividades WHERE codigo = ? AND cerrada = 0", codigo);
  if (!a || (a.codigo_vence && new Date(a.codigo_vence).getTime() < Date.now())) throw new HttpError(400, "El código no es válido o ya venció. Los códigos vencen al cerrar la sesión.");
  const es = await first(env.DB, "SELECT 1 FROM miembro_division WHERE miembro_id = ? AND division_id = ?", u.miembro_id, a.division_id);
  if (!es) throw new HttpError(403, "Esta sesión es de una división a la que no perteneces.");
  const ya = await first(env.DB, "SELECT 1 FROM asistencia WHERE actividad_id = ? AND miembro_id = ?", a.id, u.miembro_id);
  if (ya) throw new HttpError(409, "Ya registraste tu asistencia en esta sesión. El código vale una vez por cuenta.");
  if (esDemo(env)) return NO_GUARDA({ mensaje: `Asistencia registrada en «${a.titulo}» (modo demostración: no se guardó).` });
  await run(env.DB, "INSERT INTO asistencia (actividad_id, miembro_id, via) VALUES (?,?, 'codigo')", a.id, u.miembro_id);
  return json({ ok: true, mensaje: `Asistencia registrada en «${a.titulo}».` });
});

ruta("POST", "me/datos", async ({ env, auth, request, ip }) => {
  const u = exigir({ auth });
  const b = await leerJSON(request);
  if (esDemo(env)) return NO_GUARDA();
  await run(env.DB, "UPDATE miembros SET gamertag = COALESCE(?, gamertag), discord = ?, carrera = COALESCE(?, carrera), telefono_cif = COALESCE(?, telefono_cif) WHERE id = ?",
    texto(b.gamertag, 40) || null, texto(b.discord, 40) || null, texto(b.carrera, 120) || null, b.telefono ? await cifrar(env, texto(b.telefono, 30)) : null, u.miembro_id);
  await auditar(env, { usuario: u, ip }, "cambiar", "miembro", u.miembro_id, "Corrección de datos propios");
  return json({ ok: true, mensaje: "Guardamos tus cambios." });
});

ruta("POST", "me/baja", async ({ env, auth, request, ip }) => {
  const u = exigir({ auth });
  const b = await leerJSON(request);
  const motivo = texto(b.motivo, 300);
  if (!motivo) throw new HttpError(400, "Cuéntanos el motivo de tu baja.");
  if (esDemo(env)) return NO_GUARDA();
  await run(env.DB, "UPDATE miembros SET baja_fecha = ?, baja_motivo = ? WHERE id = ?", new Date().toISOString(), motivo, u.miembro_id);
  await auditar(env, { usuario: u, ip }, "cambiar", "miembro", u.miembro_id, "Baja voluntaria");
  return json({ ok: true, mensaje: "Registramos tu baja. Gracias por el tiempo que compartiste con Jaguares." });
});

ruta("GET", "me/encuestas/:id", async ({ env, auth, p }) => {
  const u = exigir({ auth });
  const e = await first(env.DB, "SELECT e.* FROM encuestas e JOIN encuesta_pendiente p ON p.encuesta_id = e.id WHERE e.id = ? AND p.miembro_id = ? AND p.respondida = 0", p.id, u.miembro_id);
  if (!e) throw new HttpError(404, "No tienes esta encuesta pendiente.");
  return json({ ...e, preguntas: JSON.parse(e.preguntas) });
});

ruta("POST", "me/encuestas/:id", async ({ env, auth, p, request }) => {
  const u = exigir({ auth });
  const b = await leerJSON(request);
  const pend = await first(env.DB, "SELECT * FROM encuesta_pendiente WHERE encuesta_id = ? AND miembro_id = ? AND respondida = 0", p.id, u.miembro_id);
  if (!pend) throw new HttpError(404, "No tienes esta encuesta pendiente.");
  if (esDemo(env)) return NO_GUARDA({ mensaje: "¡Gracias! (Modo demostración: tus respuestas no se guardaron.)" });
  const div = await first(env.DB, "SELECT division_id FROM miembro_division WHERE miembro_id = ? LIMIT 1", u.miembro_id);
  // La respuesta se guarda SIN el id del miembro: nadie con cargo puede ver quién respondió qué
  await env.DB.batch([
    env.DB.prepare("INSERT INTO encuesta_respuestas (encuesta_id, division_id, respuestas, creada_at) VALUES (?,?,?,?)").bind(p.id, div?.division_id ?? null, JSON.stringify(b.respuestas || {}), new Date().toISOString().slice(0, 10)),
    env.DB.prepare("UPDATE encuesta_pendiente SET respondida = 1 WHERE encuesta_id = ? AND miembro_id = ?").bind(p.id, u.miembro_id),
  ]);
  return json({ ok: true, mensaje: "¡Gracias por responder! Tus respuestas son anónimas." });
});

// ======================= Capitanes (y directiva) =======================
function filaMiembro(ix, m, ahora, rol, divisionId) {
  const e = estadoDe(ix, m, ahora);
  const p = participacion(ix, m, ahora, divisionId);
  const base = { id: m.id, nombre: m.nombre, gamertag: m.gamertag, tipo: m.tipo, categoria: CATEGORIAS[m.categoria], estado: e.estado, estado_nombre: ESTADOS[e.estado],
    faltas_seguidas: e.faltas_seguidas, dias_sin_asistir: e.dias_sin_asistir, ultima: e.ultima, asistidas: e.asistidas, pct: p.pct, fecha_ingreso: m.fecha_ingreso, baja_motivo: m.baja_motivo };
  if (NIVEL[rol] >= NIVEL.directiva) Object.assign(base, { cif: m.cif, email: m.email, carrera: m.carrera });
  return base;
}

function divisionDe(ix, u, pedida) {
  const permitidas = divisionesPermitidas(u, ix.divisiones);
  const id = pedida ? Number(pedida) : permitidas[0];
  if (!permitidas.includes(id)) throw new HttpError(403, "No tienes acceso a esa división.");
  return ix.divisiones.find((d) => d.id === id);
}

ruta("GET", "staff/resumen", async ({ env, auth, url }) => {
  const u = exigir({ auth }, "capitan");
  const [ix, extra] = await Promise.all([cargarTodo(env), cargarExtras(env)]);
  const div = divisionDe(ix, u, url.searchParams.get("division"));
  const ahora = Date.now();
  const miembros = ix.miembros.filter((m) => (ix.divsDe.get(m.id) || []).some((r) => r.division_id === div.id) && !m.anonimizado);
  const filas = miembros.map((m) => filaMiembro(ix, m, ahora, u.rol, div.id)).sort((a, b) => a.nombre.localeCompare(b.nombre));
  const acts = (ix.actsDiv.get(div.id) || []).map((a) => ({ id: a.id, tipo: a.tipo, tipo_nombre: TIPOS[a.tipo], titulo: a.titulo, fecha: a.fecha, lugar: a.lugar, cerrada: a.cerrada,
    presentes: ix.asistencia.filter((x) => x.actividad_id === a.id).length })).reverse();
  const bmap = new Map(extra.bienvenida.map((b) => [b.miembro_id, b]));
  const nuevos = miembros.filter((m) => new Date(m.fecha_ingreso).getTime() >= new Date(ix.semestre.inicio).getTime() && !m.baja_fecha)
    .map((m) => ({ id: m.id, nombre: m.nombre, gamertag: m.gamertag, fecha_ingreso: m.fecha_ingreso, ...bienvenidaDe(ix, m, bmap.get(m.id), ahora) }))
    .sort((a, b) => b.fecha_ingreso.localeCompare(a.fecha_ingreso));
  const pendientesSeg = extra.seguimientos.filter((s) => s.division_id === div.id && !s.contactado_at).length;
  return json({
    division: div, divisiones: ix.divisiones.filter((d) => divisionesPermitidas(u, ix.divisiones).includes(d.id)).map((d) => ({ id: d.id, nombre: d.nombre })),
    miembros: filas, actividades: acts, bienvenida: nuevos, seguimiento_pendientes: pendientesSeg,
    indicadores: indicadores(ix, extra, ahora, div.id), semestre: ix.semestre, tipos: TIPOS, puntos: ix.config.puntos,
  });
});

ruta("GET", "staff/actividades/:id", async ({ env, auth, p }) => {
  const u = exigir({ auth }, "capitan");
  const ix = await cargarTodo(env);
  const a = ix.actividades.find((x) => x.id === Number(p.id));
  if (!a) throw new HttpError(404, "Sesión no encontrada.");
  divisionDe(ix, u, a.division_id);
  const ahora = Math.max(Date.now(), new Date(a.fecha).getTime() + 1);
  const presentes = new Set(ix.asistencia.filter((x) => x.actividad_id === a.id).map((x) => x.miembro_id));
  const lista = ix.miembros.filter((m) => !m.baja_fecha && !m.anonimizado && (ix.divsDe.get(m.id) || []).some((r) => r.division_id === a.division_id))
    .map((m) => { const e = estadoDe(ix, m, ahora); return { id: m.id, nombre: m.nombre, gamertag: m.gamertag, presente: presentes.has(m.id), estado: e.estado, estado_nombre: ESTADOS[e.estado], faltas_seguidas: e.faltas_seguidas }; })
    .sort((x, y) => x.nombre.localeCompare(y.nombre));
  return json({ actividad: { ...a, tipo_nombre: TIPOS[a.tipo], division: ix.divisiones.find((d) => d.id === a.division_id)?.nombre, codigo_vigente: a.codigo && !a.cerrada ? a.codigo : null }, lista });
});

ruta("POST", "staff/actividades", async ({ env, auth, request, ip }) => {
  const u = exigir({ auth }, "capitan");
  const b = await leerJSON(request);
  const ix = await cargarTodo(env);
  const div = divisionDe(ix, u, b.division_id);
  if (!TIPOS[b.tipo]) throw new HttpError(400, "Elige el tipo de actividad.");
  const fecha = new Date(b.fecha);
  if (isNaN(fecha)) throw new HttpError(400, "Escribe la fecha y la hora.");
  if (esDemo(env)) return NO_GUARDA();
  const r = await run(env.DB, "INSERT INTO actividades (division_id, semestre_id, tipo, titulo, fecha, lugar, creada_por) VALUES (?,?,?,?,?,?,?)",
    div.id, ix.semestre.id, b.tipo, texto(b.titulo, 120) || TIPOS[b.tipo], fecha.toISOString(), texto(b.lugar, 120) || null, u.id);
  await auditar(env, { usuario: u, ip }, "crear", "actividad", r.meta.last_row_id, `${TIPOS[b.tipo]} en ${div.nombre}`);
  return json({ ok: true, id: r.meta.last_row_id });
});

ruta("POST", "staff/actividades/:id/asistencia", async ({ env, auth, p, request, ip }) => {
  const u = exigir({ auth }, "capitan");
  const b = await leerJSON(request);
  const ix = await cargarTodo(env);
  const a = ix.actividades.find((x) => x.id === Number(p.id));
  if (!a) throw new HttpError(404, "Sesión no encontrada.");
  divisionDe(ix, u, a.division_id);
  const miembrosDiv = ix.miembros.filter((m) => !m.baja_fecha && (ix.divsDe.get(m.id) || []).some((r) => r.division_id === a.division_id));
  const validos = new Set(miembrosDiv.map((m) => m.id));
  const presentes = (Array.isArray(b.presentes) ? b.presentes : []).map(Number).filter((id) => validos.has(id));
  const ahora = Math.max(Date.now(), new Date(a.fecha).getTime() + 1);

  // Estados antes y después de pasar lista
  const antes = new Map(miembrosDiv.map((m) => [m.id, estadoDe(ix, m, ahora).estado]));
  const nuevaAsis = ix.asistencia.filter((x) => x.actividad_id !== a.id).concat(presentes.map((id) => ({ actividad_id: a.id, miembro_id: id, via: "lista" })));
  const ix2 = indexar({ ...ix, actividades: ix.actividades.map((x) => (x.id === a.id ? { ...x, cerrada: 1 } : x)), asistencia: nuevaAsis });
  const cambios = miembrosDiv.map((m) => ({ id: m.id, nombre: m.nombre, gamertag: m.gamertag, antes: antes.get(m.id), despues: estadoDe(ix2, m, ahora).estado }))
    .filter((c) => c.antes !== c.despues).map((c) => ({ ...c, antes_nombre: ESTADOS[c.antes], despues_nombre: ESTADOS[c.despues] }));

  if (!esDemo(env)) {
    const viaCodigo = new Set(ix.asistencia.filter((x) => x.actividad_id === a.id && x.via === "codigo").map((x) => x.miembro_id));
    await env.DB.batch([
      env.DB.prepare("DELETE FROM asistencia WHERE actividad_id = ? AND via = 'lista'").bind(a.id),
      ...presentes.filter((id) => !viaCodigo.has(id)).map((id) => env.DB.prepare("INSERT OR IGNORE INTO asistencia (actividad_id, miembro_id, via) VALUES (?,?, 'lista')").bind(a.id, id)),
      env.DB.prepare("UPDATE actividades SET cerrada = 1, codigo = NULL, codigo_vence = NULL WHERE id = ?").bind(a.id),
    ]);
    // Los que pasan a Inactivo entran a la bandeja de seguimiento; los que vuelven, se marcan
    for (const c of cambios) {
      if (c.despues === "inactivo" || (c.despues === "desvinculado" && c.antes !== "inactivo")) {
        const ya = await first(env.DB, "SELECT id FROM seguimientos WHERE miembro_id = ? AND division_id = ? AND volvio IS NOT 1 ORDER BY id DESC LIMIT 1", c.id, a.division_id);
        if (!ya) await run(env.DB, "INSERT INTO seguimientos (miembro_id, division_id, detectado_at) VALUES (?,?,?)", c.id, a.division_id, new Date().toISOString());
      }
      if ((c.antes === "inactivo" || c.antes === "desvinculado") && c.despues === "activo") {
        await run(env.DB, "UPDATE seguimientos SET volvio = 1, volvio_at = ? WHERE miembro_id = ? AND division_id = ? AND volvio IS NOT 1", new Date().toISOString(), c.id, a.division_id);
      }
    }
    await auditar(env, { usuario: u, ip }, "cambiar", "asistencia", a.id, `${presentes.length} presentes`);
  }
  return json({ ok: true, demo: esDemo(env), presentes: presentes.length, total: miembrosDiv.length, cambios,
    mensaje: esDemo(env) ? "Modo demostración: calculamos los estados con esta lista, pero no se guardó." : "Asistencia guardada y estados actualizados." });
});

ruta("POST", "staff/actividades/:id/codigo", async ({ env, auth, p }) => {
  const u = exigir({ auth }, "capitan");
  const ix = await cargarTodo(env);
  const a = ix.actividades.find((x) => x.id === Number(p.id));
  if (!a) throw new HttpError(404, "Sesión no encontrada.");
  divisionDe(ix, u, a.division_id);
  if (a.cerrada) throw new HttpError(409, "La sesión ya está cerrada.");
  const alfa = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const codigo = [...crypto.getRandomValues(new Uint8Array(6))].map((x) => alfa[x % alfa.length]).join("");
  const vence = new Date(Math.max(Date.now(), new Date(a.fecha).getTime()) + 3 * 3600000).toISOString();
  if (!esDemo(env)) await run(env.DB, "UPDATE actividades SET codigo = ?, codigo_vence = ? WHERE id = ?", codigo, vence, a.id);
  return json({ ok: true, codigo, vence, demo: esDemo(env) });
});

ruta("GET", "staff/seguimiento", async ({ env, auth, url }) => {
  const u = exigir({ auth }, "capitan");
  const [ix, extra] = await Promise.all([cargarTodo(env), cargarExtras(env)]);
  const div = divisionDe(ix, u, url.searchParams.get("division"));
  const ahora = Date.now(), plazo = ix.config.plazo_m5_dias * DIA;
  const segs = await Promise.all(extra.seguimientos.filter((s) => s.division_id === div.id).map(async (s) => {
    const m = ix.miembros.find((x) => x.id === s.miembro_id);
    if (!m || m.anonimizado) return null;
    const e = estadoDe(ix, m, ahora);
    const vence = new Date(s.detectado_at).getTime() + plazo;
    const tel = await first(env.DB, "SELECT telefono_cif FROM miembros WHERE id = ?", m.id);
    return { ...s, nombre: m.nombre, gamertag: m.gamertag, telefono: await descifrar(env, tel.telefono_cif), estado: e.estado, estado_nombre: ESTADOS[e.estado],
      dias_sin_asistir: e.dias_sin_asistir, vence: new Date(vence).toISOString(), dias_restantes: Math.ceil((vence - ahora) / DIA),
      a_tiempo: s.contactado_at ? new Date(s.contactado_at).getTime() <= vence : null };
  }));
  const lista = segs.filter(Boolean).sort((a, b) => (!!a.contactado_at - !!b.contactado_at) || a.vence.localeCompare(b.vence));
  if (lista.length) await auditar(env, { usuario: u, ip: null }, "ver", "seguimiento", div.id, "Teléfonos de la bandeja de seguimiento");
  const plantilla = await first(env.DB, "SELECT * FROM plantillas WHERE codigo = 'M5'");
  const proxima = (ix.actsDiv.get(div.id) || []).find((a) => new Date(a.fecha).getTime() > ahora && ix.config.encuentros.includes(a.tipo));
  return json({ division: div, seguimientos: lista, plantilla, proxima, plazo_dias: ix.config.plazo_m5_dias,
    divisiones: ix.divisiones.filter((d) => divisionesPermitidas(u, ix.divisiones).includes(d.id)).map((d) => ({ id: d.id, nombre: d.nombre })),
    capitan: auth.usuario });
});

ruta("POST", "staff/seguimiento/:id", async ({ env, auth, p, request, ip }) => {
  const u = exigir({ auth }, "capitan");
  const b = await leerJSON(request);
  const s = await first(env.DB, "SELECT * FROM seguimientos WHERE id = ?", p.id);
  if (!s) throw new HttpError(404, "Seguimiento no encontrado.");
  const ix = await cargarTodo(env);
  divisionDe(ix, u, s.division_id);
  if (esDemo(env)) return NO_GUARDA({ mensaje: "Modo demostración: el registro del M5 no se guardó." });
  await run(env.DB, `UPDATE seguimientos SET contactado_at = COALESCE(contactado_at, ?), canal = ?, respuesta = ?, motivo = ?, volvio = ?, notas = ?, registrado_por = ? WHERE id = ?`,
    new Date().toISOString(), texto(b.canal, 40) || "WhatsApp", texto(b.respuesta, 60) || null, texto(b.motivo, 160) || null,
    b.volvio === true ? 1 : b.volvio === false ? 0 : null, texto(b.notas, 500) || null, u.id, s.id);
  await auditar(env, { usuario: u, ip }, "cambiar", "seguimiento", s.id, "Registro de M5");
  return json({ ok: true, mensaje: "Seguimiento registrado." });
});

ruta("GET", "staff/plantillas", async ({ env, auth }) => {
  exigir({ auth }, "capitan");
  return json(await all(env.DB, "SELECT * FROM plantillas ORDER BY codigo"));
});

ruta("POST", "staff/bienvenida/:id", async ({ env, auth, p, request }) => {
  const u = exigir({ auth }, "capitan");
  const b = await leerJSON(request);
  const ix = await cargarTodo(env);
  const md = (ix.divsDe.get(Number(p.id)) || [])[0];
  if (!md) throw new HttpError(404, "Miembro no encontrado.");
  if (!(ix.divsDe.get(Number(p.id)) || []).some((r) => divisionesPermitidas(u, ix.divisiones).includes(r.division_id))) throw new HttpError(403, "No es de tu división.");
  if (esDemo(env)) return NO_GUARDA();
  if (b.campo === "m1") await run(env.DB, "UPDATE bienvenida SET m1_at = ? WHERE miembro_id = ?", new Date().toISOString(), p.id);
  else if (b.campo === "presentacion") await run(env.DB, "UPDATE bienvenida SET presentacion = ? WHERE miembro_id = ?", b.valor ? 1 : 0, p.id);
  else if (b.campo === "companero") await run(env.DB, "UPDATE bienvenida SET companero_id = ? WHERE miembro_id = ?", Number(b.valor) || null, p.id);
  else throw new HttpError(400, "Campo desconocido.");
  return json({ ok: true });
});

ruta("GET", "staff/consultas", async ({ env, auth, url }) => {
  const u = exigir({ auth }, "capitan");
  const ix = await cargarTodo(env);
  const div = divisionDe(ix, u, url.searchParams.get("division"));
  const filas = await all(env.DB, `SELECT c.*, m.gamertag FROM consultas c LEFT JOIN miembros m ON m.id = c.miembro_id WHERE c.division_id = ? ORDER BY c.recibida_at DESC LIMIT 50`, div.id);
  return json(filas.map((c) => ({ ...c, horas: c.respondida_at ? Math.round((new Date(c.respondida_at) - new Date(c.recibida_at)) / 360000) / 10 : null })));
});

ruta("POST", "staff/consultas", async ({ env, auth, request }) => {
  const u = exigir({ auth }, "capitan");
  const b = await leerJSON(request);
  if (esDemo(env)) return NO_GUARDA();
  if (b.id) await run(env.DB, "UPDATE consultas SET respondida_at = ?, atendida_por = ? WHERE id = ?", new Date().toISOString(), u.id, b.id);
  else await run(env.DB, "INSERT INTO consultas (division_id, asunto, canal, recibida_at, atendida_por) VALUES (?,?,?,?,?)", Number(b.division_id), texto(b.asunto, 160), texto(b.canal, 40), new Date().toISOString(), u.id);
  return json({ ok: true });
});

// Ficha del miembro (los campos dependen del rol, sección 8)
ruta("GET", "staff/miembros/:id", async ({ env, auth, p, ip }) => {
  const u = exigir({ auth }, "capitan");
  const ix = await cargarTodo(env);
  const m = ix.miembros.find((x) => x.id === Number(p.id));
  if (!m || m.anonimizado) throw new HttpError(404, "Miembro no encontrado.");
  const permit = divisionesPermitidas(u, ix.divisiones);
  if (!(ix.divsDe.get(m.id) || []).some((r) => permit.includes(r.division_id))) throw new HttpError(403, "Este miembro no es de tu división.");
  const ahora = Date.now();
  const ficha = filaMiembro(ix, m, ahora, u.rol, null);
  ficha.telefono = await descifrar(env, m.telefono_cif);
  if (u.rol === "logistica") Object.assign(ficha, { cedula: await descifrar(env, m.cedula_cif), edad: m.edad, sexo: m.sexo });
  ficha.divisiones = (ix.divsDe.get(m.id) || []).map((r) => ix.divisiones.find((d) => d.id === r.division_id)?.nombre);
  ficha.historial = historial(ix, m, ahora).slice(0, 30).map((h) => ({ ...h, tipo_nombre: TIPOS[h.tipo] }));
  ficha.convalidacion = convalidacion(ix, m, participacion(ix, m, ahora));
  ficha.seguimientos = await all(env.DB, "SELECT detectado_at, contactado_at, canal, respuesta, motivo, volvio FROM seguimientos WHERE miembro_id = ? ORDER BY detectado_at DESC", m.id);
  await auditar(env, { usuario: u, ip }, "ver", "miembro", m.id, "Ficha del miembro");
  return json(ficha);
});

// ======================= Directiva =======================
ruta("GET", "dir/dashboard", async ({ env, auth, url }) => {
  exigir({ auth }, "directiva");
  const [ix, extra] = await Promise.all([cargarTodo(env), cargarExtras(env)]);
  const ahora = Date.now();
  const general = indicadores(ix, extra, ahora);
  const porDivision = ix.divisiones.map((d) => {
    const i = indicadores(ix, extra, ahora, d.id);
    return { id: d.id, nombre: d.nombre, tipo: d.tipo, total: i.total, estados: i.estados, participacion_promedio: i.participacion_promedio, alcanzan_80: i.alcanzan_80, uam: i.uam,
      asistencia: i.indicadores.find((x) => x.clave === "asistencia").valor, cobertura: i.indicadores.find((x) => x.clave === "cobertura").valor };
  });
  // Perfil de la comunidad: solo agrupado
  const activos = ix.miembros.filter((m) => !m.baja_fecha && !m.anonimizado);
  const perfil = { sexo: {}, edad: {} };
  for (const m of activos) {
    perfil.sexo[m.sexo || "N"] = (perfil.sexo[m.sexo || "N"] || 0) + 1;
    const r = m.edad < 18 ? "<18" : m.edad <= 20 ? "18-20" : m.edad <= 23 ? "21-23" : "24+";
    perfil.edad[r] = (perfil.edad[r] || 0) + 1;
  }
  // Tendencia semanal de asistencia a encuentros
  const semanas = new Map();
  for (const a of ix.actividades.filter((a) => ix.config.encuentros.includes(a.tipo) && new Date(a.fecha).getTime() <= ahora)) {
    const k = Math.floor((new Date(a.fecha) - new Date(ix.semestre.inicio)) / (7 * DIA)) + 1;
    const v = semanas.get(k) || { semana: k, presentes: 0, sesiones: 0 };
    v.presentes += ix.asistencia.filter((x) => x.actividad_id === a.id).length; v.sesiones++;
    semanas.set(k, v);
  }
  const acuerdos = await all(env.DB, "SELECT * FROM acuerdos ORDER BY fecha DESC LIMIT 20");
  return json({ semestre: ix.semestre, general, porDivision, perfil, tendencia: [...semanas.values()].sort((a, b) => a.semana - b.semana), acuerdos, meta: ix.config.meta_convalidacion });
});

async function reporteConvalidacion(env) {
  const ix = await cargarTodo(env);
  const ahora = Date.now();
  const filas = [];
  for (const m of ix.miembros.filter((m) => m.tipo === "uam" && !m.anonimizado)) {
    const p = participacion(ix, m, ahora);
    if (p.pct < ix.config.meta_convalidacion) continue;
    const divs = (ix.divsDe.get(m.id) || []).map((r) => ix.divisiones.find((d) => d.id === r.division_id)?.nombre).join(", ");
    filas.push({ nombre: m.nombre, cif: m.cif, carrera: m.carrera, email: m.email, telefono: await descifrar(env, m.telefono_cif), division: divs, pct: p.pct,
      observaciones: m.baja_fecha ? "Se dio de baja durante el semestre" : "" });
  }
  return { semestre: ix.semestre, meta: ix.config.meta_convalidacion, filas: filas.sort((a, b) => a.nombre.localeCompare(b.nombre)), generado: new Date().toISOString(),
    total_uam: ix.miembros.filter((m) => m.tipo === "uam" && !m.anonimizado && !m.baja_fecha).length };
}

ruta("GET", "dir/convalidacion", async ({ env, auth, ip }) => {
  const u = exigir({ auth }, "directiva");
  const r = await reporteConvalidacion(env);
  await auditar(env, { usuario: u, ip }, "ver", "reporte", "convalidacion", `${r.filas.length} miembros en el reporte`);
  return json(r);
});

ruta("GET", "dir/convalidacion.csv", async ({ env, auth, ip }) => {
  const u = exigir({ auth }, "directiva");
  const r = await reporteConvalidacion(env);
  await auditar(env, { usuario: u, ip }, "exportar", "reporte", "convalidacion", `CSV con ${r.filas.length} filas`);
  const body = "﻿" + csv([["Nombre", "CIF", "Carrera", "Correo institucional", "Teléfono", "División", "Participación (%)", "Observaciones"],
    ...r.filas.map((f) => [f.nombre, f.cif, f.carrera, f.email, f.telefono, f.division, f.pct, f.observaciones])]);
  return new Response(body, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="convalidacion-${r.semestre.nombre.replace(/\s+/g, "-")}.csv"`, "cache-control": "no-store" } });
});

ruta("GET", "dir/contenido", async ({ env, auth }) => {
  exigir({ auth }, "directiva");
  const [eventos, noticias, divisiones] = await Promise.all([
    all(env.DB, "SELECT e.*, d.nombre AS division, (SELECT COUNT(*) FROM preinscripciones p WHERE p.evento_id = e.id) AS preinscritos FROM eventos e LEFT JOIN divisiones d ON d.id = e.division_id ORDER BY e.fecha DESC"),
    all(env.DB, "SELECT * FROM noticias ORDER BY fecha DESC"),
    all(env.DB, "SELECT id, nombre FROM divisiones WHERE activa = 1 ORDER BY orden"),
  ]);
  return json({ eventos, noticias, divisiones });
});

const slugify = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const IMAGENES = ["/img/foto-1", "/img/foto-2", "/img/foto-3", "/img/foto-4", "/img/foto-5", "/img/foto-6"];

ruta("POST", "dir/eventos", async ({ env, auth, request, ip }) => {
  const u = exigir({ auth }, "directiva");
  const b = await leerJSON(request);
  const titulo = texto(b.titulo, 120), fecha = new Date(b.fecha);
  if (!titulo || isNaN(fecha)) throw new HttpError(400, "Escribe el título, la fecha y la hora.");
  if (esDemo(env)) return NO_GUARDA({ mensaje: "Modo demostración: el evento no se publicó." });
  const r = await run(env.DB, "INSERT INTO eventos (slug, titulo, resumen, descripcion, fecha, lugar, division_id, imagen, imagen_alt, cupo) VALUES (?,?,?,?,?,?,?,?,?,?)",
    `${slugify(titulo)}-${Date.now().toString(36)}`, titulo, texto(b.resumen, 200), texto(b.descripcion, 4000), fecha.toISOString(), texto(b.lugar, 120),
    Number(b.division_id) || null, IMAGENES.includes(b.imagen) ? b.imagen : null, texto(b.imagen_alt, 200) || null, Number(b.cupo) || null);
  await auditar(env, { usuario: u, ip }, "crear", "evento", r.meta.last_row_id, titulo);
  // Aviso a los miembros de la división
  if (b.division_id) {
    const dest = await all(env.DB, "SELECT m.email, m.nombre FROM miembros m JOIN miembro_division md ON md.miembro_id = m.id WHERE md.division_id = ? AND m.baja_fecha IS NULL", Number(b.division_id));
    for (const d of dest.slice(0, 200)) await enviarCorreo(env, { para: d.email, asunto: `Nuevo evento: ${titulo}`, texto: `Hola, ${d.nombre}. Hay un nuevo evento en tu división: ${titulo}, el ${fecha.toLocaleString("es-NI", { timeZone: "America/Managua" })}. Preinscríbete en el sitio del club.` });
  }
  return json({ ok: true, mensaje: "Evento publicado." });
});

ruta("POST", "dir/noticias", async ({ env, auth, request, ip }) => {
  const u = exigir({ auth }, "directiva");
  const b = await leerJSON(request);
  const titulo = texto(b.titulo, 140), resumen = texto(b.resumen, 300);
  if (!titulo || !resumen) throw new HttpError(400, "Escribe el título y el resumen.");
  if (esDemo(env)) return NO_GUARDA({ mensaje: "Modo demostración: la noticia no se publicó." });
  const r = await run(env.DB, "INSERT INTO noticias (slug, titulo, categoria, fecha, resumen, cuerpo, imagen, imagen_alt) VALUES (?,?,?,?,?,?,?,?)",
    `${slugify(titulo)}-${Date.now().toString(36)}`, titulo, texto(b.categoria, 40) || "Club", new Date().toISOString(), resumen, texto(b.cuerpo, 8000),
    IMAGENES.includes(b.imagen) ? b.imagen : "/img/foto-2", texto(b.imagen_alt, 200) || null);
  await auditar(env, { usuario: u, ip }, "crear", "noticia", r.meta.last_row_id, titulo);
  return json({ ok: true, mensaje: "Noticia publicada." });
});

// Lista de entrada a un evento: único lugar donde la directiva ve la cédula
ruta("GET", "dir/eventos/:id/entrada", async ({ env, auth, p, ip }) => {
  const u = exigir({ auth }, "directiva");
  const filas = await all(env.DB, "SELECT p.nombre, p.gamertag, p.email, m.cedula_cif FROM preinscripciones p LEFT JOIN miembros m ON m.id = p.miembro_id WHERE p.evento_id = ? ORDER BY p.nombre", p.id);
  await auditar(env, { usuario: u, ip }, "ver", "evento", p.id, "Lista de entrada con cédulas");
  return json(await Promise.all(filas.map(async (f) => ({ nombre: f.nombre, gamertag: f.gamertag, cedula: f.cedula_cif ? await descifrar(env, f.cedula_cif) : "Pedir en la entrada" }))));
});

ruta("POST", "dir/acuerdos", async ({ env, auth, request }) => {
  exigir({ auth }, "directiva");
  const b = await leerJSON(request);
  if (!texto(b.accion)) throw new HttpError(400, "Escribe la acción acordada.");
  if (esDemo(env)) return NO_GUARDA();
  await run(env.DB, "INSERT INTO acuerdos (indicador, fecha, accion) VALUES (?,?,?)", texto(b.indicador, 40), new Date().toISOString(), texto(b.accion, 500));
  return json({ ok: true });
});

ruta("GET", "dir/directorio", async ({ env, auth }) => {
  exigir({ auth }, "directiva");
  return json(await all(env.DB, `SELECT u.id, u.rol, u.cargo, d.nombre AS division, m.nombre, m.gamertag FROM usuarios u LEFT JOIN miembros m ON m.id = u.miembro_id
    LEFT JOIN divisiones d ON d.id = u.division_id WHERE u.rol != 'miembro' AND u.activo = 1 ORDER BY u.rol DESC, d.orden`));
});

// ======================= Logística =======================
ruta("GET", "admin/config", async ({ env, auth }) => {
  exigir({ auth }, "logistica");
  const [config, semestres] = await Promise.all([cargarConfig(env.DB), all(env.DB, "SELECT * FROM semestres ORDER BY inicio DESC")]);
  return json({ config, semestres, base: CONFIG_BASE });
});

ruta("PUT", "admin/config", async ({ env, auth, request, ip }) => {
  const u = exigir({ auth }, "logistica");
  const b = await leerJSON(request);
  const permitidas = ["puntos", "inactivo_encuentros", "desvinculado_dias", "nuevo_dias", "meta_convalidacion", "plazo_m5_dias", "metas"];
  const cambios = Object.entries(b).filter(([k]) => permitidas.includes(k));
  if (!cambios.length) throw new HttpError(400, "No hay cambios.");
  if (esDemo(env)) return NO_GUARDA();
  await env.DB.batch(cambios.map(([k, v]) => env.DB.prepare("INSERT INTO configuracion (clave, valor) VALUES (?,?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor").bind(k, JSON.stringify(v))));
  await auditar(env, { usuario: u, ip }, "cambiar", "configuracion", null, cambios.map(([k]) => k).join(", "));
  return json({ ok: true, mensaje: "Configuración guardada." });
});

ruta("GET", "admin/usuarios", async ({ env, auth }) => {
  exigir({ auth }, "logistica");
  const [usuarios, divisiones] = await Promise.all([
    all(env.DB, `SELECT u.id, u.email, u.rol, u.cargo, u.division_id, u.activo, u.totp_secreto IS NOT NULL AS totp, m.nombre, m.gamertag FROM usuarios u LEFT JOIN miembros m ON m.id = u.miembro_id
      WHERE m.anonimizado IS NOT 1 ORDER BY CASE u.rol WHEN 'logistica' THEN 0 WHEN 'directiva' THEN 1 WHEN 'capitan' THEN 2 ELSE 3 END, m.nombre`),
    all(env.DB, "SELECT id, nombre FROM divisiones ORDER BY orden"),
  ]);
  return json({ usuarios, divisiones });
});

ruta("PUT", "admin/usuarios/:id", async ({ env, auth, p, request, ip }) => {
  const u = exigir({ auth }, "logistica");
  const b = await leerJSON(request);
  if (!NIVEL.hasOwnProperty(b.rol)) throw new HttpError(400, "Rol desconocido.");
  if (b.rol === "capitan" && !b.division_id) throw new HttpError(400, "Un capitán necesita una división.");
  if (Number(p.id) === u.id && b.rol !== "logistica") throw new HttpError(400, "No puedes quitarte tu propio rol de Logística: pídeselo a otra persona de Logística, así queda registrado.");
  if (esDemo(env)) return NO_GUARDA();
  const antes = await first(env.DB, "SELECT rol, cargo, division_id FROM usuarios WHERE id = ?", p.id);
  await run(env.DB, "UPDATE usuarios SET rol = ?, cargo = ?, division_id = ?, totp_secreto = CASE WHEN ? = 'miembro' THEN NULL ELSE totp_secreto END WHERE id = ?",
    b.rol, texto(b.cargo, 60) || null, b.rol === "capitan" ? Number(b.division_id) : null, b.rol, p.id);
  await run(env.DB, "DELETE FROM sesiones WHERE usuario_id = ?", p.id); // el cambio aplica de inmediato
  await auditar(env, { usuario: u, ip }, "rol", "usuario", p.id, `${antes?.rol} → ${b.rol}${b.cargo ? " (" + b.cargo + ")" : ""}`);
  return json({ ok: true, mensaje: "Rol actualizado. La persona debe volver a entrar." });
});

ruta("GET", "admin/auditoria", async ({ env, auth }) => {
  exigir({ auth }, "logistica");
  return json(await all(env.DB, `SELECT a.*, m.nombre FROM auditoria a LEFT JOIN usuarios u ON u.id = a.usuario_id LEFT JOIN miembros m ON m.id = u.miembro_id ORDER BY a.id DESC LIMIT 300`));
});

ruta("GET", "admin/export.csv", async ({ env, auth, url, ip }) => {
  const u = exigir({ auth }, "logistica");
  const anon = url.searchParams.get("anon") !== "0";
  const ix = await cargarTodo(env);
  const ahora = Date.now();
  let filas;
  if (anon) {
    filas = [["id_anonimo", "tipo", "categoria", "divisiones", "edad_rango", "sexo", "estado", "participacion_pct", "sesiones_asistidas", "discord_vinculado", "mes_ingreso"],
      ...await Promise.all(ix.miembros.map(async (m) => { const e = estadoDe(ix, m, ahora); return [(await sha256("jg" + m.id + (env.SESSION_SECRET || ""))).slice(0, 10), m.tipo, m.categoria,
        (ix.divsDe.get(m.id) || []).map((r) => ix.divisiones.find((d) => d.id === r.division_id)?.nombre).join("|"), m.edad < 21 ? "18-20" : m.edad < 24 ? "21-23" : "24+", m.sexo,
        e.estado, participacion(ix, m, ahora).pct, e.asistidas, m.discord ? 1 : 0, m.fecha_ingreso.slice(0, 7)]; }))];
  } else {
    filas = [["id", "tipo", "nombre", "gamertag", "cif", "cedula", "email", "telefono", "carrera", "edad", "sexo", "categoria", "divisiones", "estado", "participacion_pct", "fecha_ingreso", "baja_fecha", "baja_motivo"],
      ...await Promise.all(ix.miembros.filter((m) => !m.anonimizado).map(async (m) => [m.id, m.tipo, m.nombre, m.gamertag, m.cif, await descifrar(env, m.cedula_cif), m.email, await descifrar(env, m.telefono_cif),
        m.carrera, m.edad, m.sexo, m.categoria, (ix.divsDe.get(m.id) || []).map((r) => ix.divisiones.find((d) => d.id === r.division_id)?.nombre).join("|"),
        estadoDe(ix, m, ahora).estado, participacion(ix, m, ahora).pct, m.fecha_ingreso, m.baja_fecha, m.baja_motivo]))];
  }
  await auditar(env, { usuario: u, ip }, "exportar", "base", null, anon ? "Exportación anonimizada" : "Exportación completa");
  return new Response("﻿" + csv(filas), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="jaguares-${anon ? "anonimizada" : "completa"}.csv"`, "cache-control": "no-store" } });
});

ruta("POST", "admin/semestre", async ({ env, auth, request, ip }) => {
  const u = exigir({ auth }, "logistica");
  const b = await leerJSON(request);
  if (esDemo(env)) return NO_GUARDA();
  if (b.accion === "cerrar") {
    await run(env.DB, "UPDATE semestres SET abierto = 0 WHERE abierto = 1");
    await auditar(env, { usuario: u, ip }, "cambiar", "semestre", null, "Cierre de semestre");
    return json({ ok: true, mensaje: "Semestre cerrado." });
  }
  if (b.accion === "abrir") {
    if (!texto(b.nombre) || !b.inicio || !b.fin) throw new HttpError(400, "Escribe nombre, inicio y fin.");
    await run(env.DB, "UPDATE semestres SET abierto = 0");
    await run(env.DB, "INSERT INTO semestres (nombre, inicio, fin, abierto) VALUES (?,?,?,1)", texto(b.nombre, 60), b.inicio, b.fin);
    await auditar(env, { usuario: u, ip }, "crear", "semestre", null, texto(b.nombre, 60));
    return json({ ok: true, mensaje: "Semestre abierto." });
  }
  throw new HttpError(400, "Acción desconocida.");
});

// Conservación: los datos de quien se dio de baja se anonimizan al año
ruta("POST", "admin/conservacion", async ({ env, auth, ip }) => {
  const u = exigir({ auth }, "logistica");
  const limite = new Date(Date.now() - 365 * DIA).toISOString();
  const pend = await all(env.DB, "SELECT id FROM miembros WHERE baja_fecha IS NOT NULL AND baja_fecha < ? AND anonimizado = 0", limite);
  if (esDemo(env)) return NO_GUARDA({ mensaje: `Modo demostración: se anonimizarían ${pend.length} fichas.` });
  for (const m of pend) {
    await run(env.DB, `UPDATE miembros SET nombre = 'Anonimizado', gamertag = 'anon-' || id, cif = NULL, cedula_cif = NULL, email = 'anon-' || id || '@anonimizado.invalid',
      telefono_cif = NULL, carrera = NULL, discord = NULL, anonimizado = 1 WHERE id = ?`, m.id);
    await run(env.DB, "UPDATE usuarios SET activo = 0, email = 'anon-' || id || '@anonimizado.invalid', pass_hash = NULL, totp_secreto = NULL WHERE miembro_id = ?", m.id);
  }
  await auditar(env, { usuario: u, ip }, "cambiar", "conservacion", null, `${pend.length} fichas anonimizadas`);
  return json({ ok: true, mensaje: `${pend.length} fichas anonimizadas.` });
});

// Recarga los datos ficticios de la demo (solo en modo demostración)
ruta("POST", "admin/demo/reset", async ({ env, auth, request }) => {
  if (!esDemo(env)) throw new HttpError(404, "Solo disponible en modo demostración.");
  const clave = request.headers.get("x-demo-key");
  if (!(env.DEMO_RESET_KEY && clave === env.DEMO_RESET_KEY)) exigir({ auth }, "logistica");
  const stmts = [...TABLAS_DEMO.map((t) => `DELETE FROM ${t};`), ...generarDemo(new Date())];
  for (let i = 0; i < stmts.length; i += 40) await env.DB.batch(stmts.slice(i, i + 40).map((s) => env.DB.prepare(s)));
  return json({ ok: true, mensaje: "Datos de demostración regenerados con fechas de hoy." }, 200, { "set-cookie": `${COOKIE}=; Path=/; Max-Age=0` });
});

// ======================= Avisos automáticos (llamado por el Worker con cron) =======================
ruta("POST", "cron/avisos", async ({ env, request }) => {
  if (!env.CRON_KEY || request.headers.get("x-cron-key") !== env.CRON_KEY) throw new HttpError(401, "No autorizado.");
  if (esDemo(env)) return json({ ok: true, demo: true, enviados: 0 });
  const [ix, extra] = await Promise.all([cargarTodo(env), cargarExtras(env)]);
  const ahora = Date.now();
  const yaEnviado = async (clave) => !!(await first(env.DB, "SELECT 1 FROM avisos_enviados WHERE clave = ?", clave));
  const marcar = (clave) => run(env.DB, "INSERT OR IGNORE INTO avisos_enviados (clave, enviado_at) VALUES (?,?)", clave, new Date().toISOString());
  const capitanes = await all(env.DB, "SELECT u.division_id, u.email, m.nombre FROM usuarios u LEFT JOIN miembros m ON m.id = u.miembro_id WHERE u.rol = 'capitan' AND u.activo = 1");
  let enviados = 0;
  // 1) Al capitán: miembro que pasó a Inactivo, y plazo del M5 por vencer
  for (const s of extra.seguimientos.filter((s) => !s.contactado_at)) {
    const m = ix.miembros.find((x) => x.id === s.miembro_id); if (!m) continue;
    const vence = new Date(s.detectado_at).getTime() + ix.config.plazo_m5_dias * DIA;
    for (const c of capitanes.filter((c) => c.division_id === s.division_id)) {
      const k1 = `inactivo:${s.id}:${c.email}`;
      if (!(await yaEnviado(k1))) { await enviarCorreo(env, { para: c.email, asunto: `${m.gamertag} pasó a Inactivo`, texto: `Hola, ${c.nombre}. ${m.nombre} (${m.gamertag}) pasó a Inactivo. Tienes hasta el ${new Date(vence).toLocaleDateString("es-NI")} para enviarle el M5. Revisa tu bandeja de seguimiento.` }); await marcar(k1); enviados++; }
      const k2 = `plazo:${s.id}:${c.email}`;
      if (vence - ahora < 2 * DIA && vence > ahora && !(await yaEnviado(k2))) { await enviarCorreo(env, { para: c.email, asunto: `Plazo del M5 por vencer: ${m.gamertag}`, texto: `Quedan menos de 2 días para contactar a ${m.nombre}.` }); await marcar(k2); enviados++; }
    }
  }
  // 2) Al miembro: encuesta pendiente
  const pend = await all(env.DB, "SELECT p.encuesta_id, m.email, m.nombre FROM encuesta_pendiente p JOIN miembros m ON m.id = p.miembro_id WHERE p.respondida = 0 AND m.baja_fecha IS NULL");
  for (const p of pend) {
    const k = `encuesta:${p.encuesta_id}:${p.email}`;
    if (!(await yaEnviado(k))) { await enviarCorreo(env, { para: p.email, asunto: "Tienes una encuesta pendiente", texto: `Hola, ${p.nombre}. Tienes una encuesta breve y anónima en tu portal del club.` }); await marcar(k); enviados++; }
  }
  // 3) Encuesta a los 30 días: se asigna automáticamente
  const e30 = await first(env.DB, "SELECT id FROM encuestas WHERE tipo = '30dias' ORDER BY id DESC LIMIT 1");
  if (e30) for (const m of ix.miembros.filter((m) => !m.baja_fecha && ahora - new Date(m.fecha_ingreso).getTime() >= 30 * DIA && ahora - new Date(m.fecha_ingreso).getTime() < 37 * DIA))
    await run(env.DB, "INSERT OR IGNORE INTO encuesta_pendiente (encuesta_id, miembro_id) VALUES (?,?)", e30.id, m.id);
  return json({ ok: true, enviados });
});

// Instalación automática: en modo demostración, si la base D1 está vacía se crean las tablas y los datos ficticios
let instalada = false;
async function instalarSiHaceFalta(env) {
  if (instalada || !esDemo(env)) return;
  const t = await first(env.DB, "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'configuracion'");
  if (!t) {
    // Separa las sentencias (los triggers llevan ; dentro de BEGIN … END)
    const stmts = ESQUEMA.replace(/--.*$/gm, "").split(/;\s*(?=CREATE|$)/).map((x) => x.trim()).filter(Boolean).map((x) => (x.endsWith("END") ? x + ";" : x));
    for (const s of stmts) await env.DB.prepare(s).run();
  }
  const n = await first(env.DB, "SELECT COUNT(*) AS n FROM configuracion");
  if (!n.n) {
    const datos = generarDemo(new Date());
    for (let i = 0; i < datos.length; i += 40) await env.DB.batch(datos.slice(i, i + 40).map((s) => env.DB.prepare(s)));
  }
  instalada = true;
}

// ======================= Despachador =======================
export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, "").replace(/\/$/, "");
  const ip = request.headers.get("cf-connecting-ip");
  try {
    if (!env.DB) throw new HttpError(500, "Falta la base de datos D1 (binding DB).");
    await instalarSiHaceFalta(env).catch((e) => console.error("instalación", e));
    // Protección CSRF básica: las escrituras deben venir del mismo sitio
    if (request.method !== "GET" && request.method !== "HEAD") {
      const origin = request.headers.get("origin");
      if (origin && new URL(origin).host !== url.host) throw new HttpError(403, "Origen no permitido.");
    }
    for (const r of rutas) {
      if (r.metodo !== request.method) continue;
      const m = path.match(r.re);
      if (!m) continue;
      const p = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
      const auth = path.startsWith("public/") ? null : await sesionActual(env, request);
      return await r.fn({ env, request, url, p, auth, ip });
    }
    throw new HttpError(404, "Ruta no encontrada.");
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message, ...e.extra }, e.status);
    console.error(e);
    return json({ error: "Ocurrió un error inesperado. Intenta de nuevo." }, 500);
  }
}

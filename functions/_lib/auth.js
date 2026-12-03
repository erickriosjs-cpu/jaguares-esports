// Sesiones, roles y acceso
import { HttpError, first, run, sha256, tokenAleatorio, esDemo } from "./util.js";

export const COOKIE = "jg_s";
export const INACTIVIDAD_MS = 30 * 60 * 1000;
export const ROLES_STAFF = ["capitan", "directiva", "logistica"];
export const NIVEL = { miembro: 0, capitan: 1, directiva: 2, logistica: 3 };

const leerCookie = (request, name) => {
  const c = request.headers.get("cookie") || "";
  const m = c.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
};

export function cookieSesion(token, maxAge = 60 * 60 * 12) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export async function crearSesion(env, usuarioId, { totpOk = false, demo = false } = {}) {
  const token = tokenAleatorio();
  const now = new Date().toISOString();
  await run(env.DB, "INSERT INTO sesiones (token, usuario_id, creada_at, ultima_actividad, totp_ok, demo) VALUES (?,?,?,?,?,?)",
    await sha256(token), usuarioId, now, now, totpOk ? 1 : 0, demo ? 1 : 0);
  return token;
}

/** Devuelve { usuario, sesion } o null. Aplica el cierre por 30 minutos sin actividad. */
export async function sesionActual(env, request) {
  const token = leerCookie(request, COOKIE);
  if (!token) return null;
  const h = await sha256(token);
  const s = await first(env.DB, `SELECT s.*, u.id AS uid, u.rol, u.cargo, u.division_id, u.miembro_id, u.email, u.activo, u.totp_secreto
    FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id WHERE s.token = ?`, h);
  if (!s || !s.activo) return null;
  if (Date.now() - new Date(s.ultima_actividad).getTime() > INACTIVIDAD_MS) {
    await run(env.DB, "DELETE FROM sesiones WHERE token = ?", h);
    return { expirada: true };
  }
  await run(env.DB, "UPDATE sesiones SET ultima_actividad = ? WHERE token = ?", new Date().toISOString(), h);
  return {
    hash: h,
    sesion: s,
    usuario: { id: s.uid, rol: s.rol, cargo: s.cargo, division_id: s.division_id, miembro_id: s.miembro_id, email: s.email, demo: !!s.demo },
    totpPendiente: ROLES_STAFF.includes(s.rol) && !s.totp_ok && !(s.demo && esDemo(env)),
  };
}

/** Exige sesión y rol mínimo. Los roles de staff exigen la verificación en dos pasos. */
export function exigir(ctx, rolMinimo = "miembro") {
  if (!ctx.auth) throw new HttpError(401, "Inicia sesión para continuar.");
  if (ctx.auth.expirada) throw new HttpError(401, "Tu sesión se cerró por 30 minutos sin actividad. Vuelve a entrar.");
  if (ctx.auth.totpPendiente) throw new HttpError(403, "Completa la verificación en dos pasos.", { totp: true });
  if (NIVEL[ctx.auth.usuario.rol] < NIVEL[rolMinimo]) throw new HttpError(403, "Tu cargo no tiene acceso a esta sección.");
  return ctx.auth.usuario;
}

/** Divisiones que puede ver este usuario (capitán: solo la suya). */
export function divisionesPermitidas(usuario, todas) {
  if (usuario.rol === "capitan") return todas.filter((d) => d.id === usuario.division_id).map((d) => d.id);
  if (NIVEL[usuario.rol] >= NIVEL.directiva) return todas.map((d) => d.id);
  return [];
}

export async function registrarIntento(env, usuario, ok) {
  if (ok) return run(env.DB, "UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = ?", usuario.id);
  const n = (usuario.intentos_fallidos || 0) + 1;
  const bloqueo = n >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
  return run(env.DB, "UPDATE usuarios SET intentos_fallidos = ?, bloqueado_hasta = ? WHERE id = ?", bloqueo ? 0 : n, bloqueo, usuario.id);
}

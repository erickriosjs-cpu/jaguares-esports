// Utilidades compartidas de las Pages Functions
export class HttpError extends Error {
  constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; }
}
export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

export const esDemo = (env) => String(env.DEMO_MODE ?? "true") === "true";

export const all = async (db, sql, ...p) => (await db.prepare(sql).bind(...p).all()).results;
export const first = (db, sql, ...p) => db.prepare(sql).bind(...p).first();
export const run = (db, sql, ...p) => db.prepare(sql).bind(...p).run();

export const ahoraISO = () => new Date().toISOString();
export const DIA = 86400000;

export async function leerJSON(request) {
  try { return await request.json(); } catch { throw new HttpError(400, "La solicitud no tiene un formato válido."); }
}

export const texto = (v, max = 200) => String(v ?? "").trim().slice(0, max);

// ---------- Criptografía ----------
const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function sha256(s) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function tokenAleatorio(bytes = 32) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Contraseñas: PBKDF2-SHA256, 100 000 iteraciones (máximo que admite Workers)
export async function hashPassword(pass, saltB64) {
  const salt = saltB64 ? unb64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256);
  return `pbkdf2$100000$${b64(salt)}$${b64(bits)}`;
}
export async function verificarPassword(pass, stored) {
  if (!stored?.startsWith("pbkdf2$")) return false;
  const [, , salt, hash] = stored.split("$");
  const calc = (await hashPassword(pass, salt)).split("$")[3];
  if (calc.length !== hash.length) return false;
  let diff = 0;
  for (let i = 0; i < calc.length; i++) diff |= calc.charCodeAt(i) ^ hash.charCodeAt(i);
  return diff === 0;
}

// Cédula y teléfono cifrados con AES-GCM (clave ENC_KEY, 32 bytes en base64)
async function claveCifrado(env) {
  if (!env.ENC_KEY) return null;
  return crypto.subtle.importKey("raw", unb64(env.ENC_KEY), "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function cifrar(env, valor) {
  if (valor == null || valor === "") return null;
  const key = await claveCifrado(env);
  if (!key) {
    if (esDemo(env)) return "plain:" + valor; // solo datos ficticios de la demo
    throw new HttpError(500, "Falta configurar la clave de cifrado (ENC_KEY).");
  }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(valor));
  return `gcm:${b64(iv)}:${b64(ct)}`;
}
export async function descifrar(env, valor) {
  if (!valor) return null;
  if (valor.startsWith("plain:")) return valor.slice(6);
  const key = await claveCifrado(env);
  if (!key) return "••••";
  const [, iv, ct] = valor.split(":");
  try {
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, key, unb64(ct)));
  } catch { return "••••"; }
}

// ---------- TOTP (RFC 6238) para la verificación en dos pasos ----------
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function secretoTOTP() {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  let bits = "", out = "";
  for (const b of bytes) bits += b.toString(2).padStart(8, "0");
  for (let i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}
function b32decode(s) {
  let bits = "";
  for (const c of s.replace(/=+$/, "").toUpperCase()) bits += B32.indexOf(c).toString(2).padStart(5, "0");
  const out = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return new Uint8Array(out);
}
async function hotp(secret, counter) {
  const key = await crypto.subtle.importKey("raw", b32decode(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const buf = new ArrayBuffer(8);
  new DataView(buf).setUint32(4, counter);
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", key, buf));
  const o = h[19] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1e6).padStart(6, "0");
}
export async function verificarTOTP(secret, code) {
  const c = String(code || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(c)) return false;
  const t = Math.floor(Date.now() / 30000);
  for (const d of [-1, 0, 1]) if ((await hotp(secret, t + d)) === c) return true;
  return false;
}

// ---------- Protección contra envíos automáticos ----------
export async function verificarTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return true; // sin configurar: solo el campo trampa
  const body = new FormData();
  body.append("secret", env.TURNSTILE_SECRET);
  body.append("response", token || "");
  if (ip) body.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const j = await r.json();
  return !!j.success;
}

export async function auditar(env, ctx, accion, entidad, entidadId, detalle) {
  try {
    await run(env.DB,
      "INSERT INTO auditoria (usuario_id, rol, accion, entidad, entidad_id, detalle, ip) VALUES (?,?,?,?,?,?,?)",
      ctx?.usuario?.id ?? null, ctx?.usuario?.rol ?? null, accion, entidad ?? null,
      entidadId == null ? null : String(entidadId), detalle ?? null, ctx?.ip ?? null);
  } catch (e) { console.error("auditoría", e); }
}

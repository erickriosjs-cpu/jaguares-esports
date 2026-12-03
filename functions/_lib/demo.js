// Datos FICTICIOS para el modo demostración. Ninguna persona de esta lista existe.
// Las fechas se generan alrededor del día en que se cargan, para que la demo siempre esté "al día".
import { CONFIG_BASE } from "./logica.js";

const DIA = 86400000;
function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const q = (v) => (v == null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const ins = (tabla, filas) => {
  if (!filas.length) return [];
  const cols = Object.keys(filas[0]);
  const out = [];
  for (let i = 0; i < filas.length; i += 50) {
    out.push(`INSERT INTO ${tabla} (${cols.join(",")}) VALUES ${filas.slice(i, i + 50).map((f) => `(${cols.map((c) => q(f[c])).join(",")})`).join(",")};`);
  }
  return out;
};

// Hora local de Managua (UTC-6) → ISO UTC
const enHora = (dia, h, min = 0) => { const d = new Date(dia); d.setUTCHours(h + 6, min, 0, 0); return d.toISOString(); };
const soloFecha = (d) => new Date(d).toISOString().slice(0, 10);

const NOMBRES_F = ["Ana Lucía", "Valeria", "Camila", "Daniela", "María José", "Fernanda", "Gabriela", "Isabella", "Mariana", "Andrea", "Sofía", "Paola", "Ximena", "Nicole", "Alejandra"];
const NOMBRES_M = ["Diego", "José Luis", "Carlos", "Andrés", "Kevin", "Bryan", "Javier", "Luis Ángel", "Ernesto", "Gabriel", "Mateo", "Samuel", "Fernando", "Ricardo", "Josué", "Alejandro", "Emilio", "Óscar", "Erick", "Rodrigo", "Marcos", "Julio César", "Adrián", "Harold"];
const APELLIDOS = ["Pérez", "Martínez", "Castillo", "Rivera", "López", "Gutiérrez", "Morales", "Chamorro", "Sandino", "Obando", "Lacayo", "Cruz", "Rocha", "Espinoza", "Bermúdez", "Mendoza", "Aguilar", "Reyes", "Téllez", "Zelaya", "Arana", "Pallais", "Somarriba", "Úbeda"];
const TAGS = ["Kira", "Zeta", "Nova", "Byte", "Raptor", "Pixel", "Onyx", "Vex", "Mango", "Tidal", "Ember", "Sable", "Glitch", "Orbit", "Nacho", "Toro", "Lynx", "Pulse", "Rift", "Cobalt", "Volt", "Frost", "Nimbus", "Quartz", "Ronin", "Echo", "Flux", "Jinx", "Koda", "Lumen", "Mist", "Neon", "Pyro", "Rook", "Sly", "Talon", "Umbra", "Vortex", "Wisp", "Yeti", "Zephyr", "Ace", "Blaze", "Cyra", "Dusk", "Fable", "Grit", "Halo", "Iris", "Jolt", "Kai", "Loki", "Moxie", "Nyx", "Opal", "Prism", "Quill", "Rush", "Shade", "Trix", "Uno", "Vibe", "Wren", "Xeno", "Yara", "Zola", "Bolt", "Clutch", "Drift", "Fang", "Gale", "Hex", "Ivy", "Jade", "Karma", "Lux", "Maze", "Nero", "Omen", "Puma", "Quake", "Rex", "Spark", "Tank", "Vale", "Warp", "Zinc", "Atlas", "Bruma", "Cielo"];
const CARRERAS = ["Ingeniería en Sistemas de Información", "Ingeniería Industrial", "Administración de Empresas", "Marketing y Publicidad", "Diseño Gráfico", "Derecho", "Medicina", "Psicología", "Relaciones Internacionales", "Finanzas", "Ingeniería Civil", "Comunicación y Relaciones Públicas"];

export const DIVISIONES_DEMO = [
  { id: 1, slug: "valorant", nombre: "Valorant", tipo: "competitiva", descripcion: "Shooter táctico 5 contra 5. Entrenamos estrategia, comunicación y roles para torneos universitarios.", orden: 1, discord: 2, presencial: 4 },
  { id: 2, slug: "league-of-legends", nombre: "League of Legends", tipo: "competitiva", descripcion: "MOBA por equipos. Revisamos partidas, practicamos composiciones y competimos en ligas.", orden: 2, discord: 1, presencial: 3 },
  { id: 3, slug: "rocket-league", nombre: "Rocket League", tipo: "competitiva", descripcion: "Fútbol con autos en equipos de tres. Mecánicas, rotaciones y scrims semanales.", orden: 3, discord: 3, presencial: 5 },
  { id: 4, slug: "fc-26", nombre: "FC 26", tipo: "grupo", descripcion: "Grupo de juego de fútbol. Noches de partidos y torneos internos para pasarla bien.", orden: 4, discord: null, presencial: 5 },
  { id: 5, slug: "marvel-rivals", nombre: "Marvel Rivals", tipo: "grupo", descripcion: "Grupo de juego de héroes 6 contra 6. Partidas en equipo y buena onda.", orden: 5, discord: 3, presencial: 6 },
];

export const PERFILES_DEMO = {
  miembro: { usuario_id: 1, etiqueta: "Miembro UAM", nombre: "Ana Lucía Pérez", detalle: "Valorant · ve su historial y su avance hacia el 80%" },
  capitan: { usuario_id: 2, etiqueta: "Capitán", nombre: "Diego Martínez", detalle: "Capitán de Valorant · pasa lista y atiende la bandeja de inactivos" },
  directiva: { usuario_id: 3, etiqueta: "Directiva", nombre: "Sofía Castillo", detalle: "Presidencia · dashboard general y reporte de convalidación" },
  logistica: { usuario_id: 4, etiqueta: "Logística", nombre: "Marcos Rivera", detalle: "Administrador · configuración, cargos y registro de actividad" },
};

export const PLANTILLAS = [
  { codigo: "M1", titulo: "Bienvenida", cuando: "En las primeras 48 horas después de la inscripción", cuerpo: "¡Hola, {nombre}! Te damos la bienvenida a Jaguares E-Sports y a la división de {division}. Soy {capitan}, tu capitán o capitana. Nuestro próximo encuentro es {proxima_sesion}. Te presento a {companero}, que te acompañará en tus primeras sesiones. Cualquier duda, escríbeme por aquí." },
  { codigo: "M2", titulo: "Recordatorio de la primera sesión", cuando: "Un día antes de su primera sesión", cuerpo: "Hola, {nombre}. Te recuerdo que mañana es tu primera sesión con {division}: {proxima_sesion}. No necesitas experiencia previa; venimos a aprender y a jugar en equipo. ¡Te esperamos!" },
  { codigo: "M3", titulo: "Después de la primera sesión", cuando: "Al día siguiente de su primera sesión", cuerpo: "¡Gracias por venir, {nombre}! ¿Qué te pareció la sesión? Si algo no quedó claro o quieres proponer algo, cuéntame. La próxima es {proxima_sesion}." },
  { codigo: "M4", titulo: "Inducción completa", cuando: "Al completar su cuarta sesión", cuerpo: "{nombre}, completaste tu inducción en Jaguares. 🎉 Ya puedes consultar tu historial y tu avance en el portal del miembro: jaguares-esports.pages.dev/app. ¡Gracias por ser parte de la manada!" },
  { codigo: "M5", titulo: "Te extrañamos", cuando: "Dentro de los 7 días después de pasar a Inactivo", cuerpo: "Hola, {nombre}. Notamos que no has podido venir a los últimos encuentros de {division} y queríamos saber cómo estás. Si algo cambió en tu horario o en lo que buscas del club, nos ayuda saberlo. Tu lugar sigue aquí: el próximo encuentro es {proxima_sesion}." },
  { codigo: "M6", titulo: "Qué bueno que volviste", cuando: "Cuando alguien que estuvo inactivo vuelve a una sesión", cuerpo: "¡Qué gusto verte de nuevo, {nombre}! Gracias por volver a {division}. Si hay algo que podamos ajustar para que te quede más fácil participar, dímelo." },
  { codigo: "M7", titulo: "Despedida", cuando: "Cuando alguien se da de baja", cuerpo: "Gracias por el tiempo que compartiste con Jaguares, {nombre}. Si quieres contarnos el motivo de tu baja, nos ayuda a mejorar. Las puertas del club siguen abiertas cuando quieras volver." },
];

export function generarDemo(hoyDate = new Date()) {
  const r = rng(20261217);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const hoy = new Date(Date.UTC(hoyDate.getUTCFullYear(), hoyDate.getUTCMonth(), hoyDate.getUTCDate()));
  const ahora = hoyDate.getTime();
  const dias = (n) => new Date(hoy.getTime() + n * DIA);

  // Semestre: 17 semanas hacia atrás y 2 hacia adelante, empezando en lunes
  let inicio = dias(-7 * 17);
  inicio = new Date(inicio.getTime() - ((inicio.getUTCDay() + 6) % 7) * DIA);
  const fin = dias(15);
  const mes = hoy.getUTCMonth();
  const nombreSem = `${mes >= 6 ? "II" : "I"} semestre ${hoy.getUTCFullYear()}`;

  const S = [];
  const config = Object.entries({ ...CONFIG_BASE, demo: true }).map(([clave, v]) => ({ clave, valor: JSON.stringify(v) }));
  S.push(...ins("configuracion", config));
  S.push(...ins("semestres", [{ id: 1, nombre: nombreSem, inicio: soloFecha(inicio), fin: soloFecha(fin), abierto: 1 }]));
  S.push(...ins("divisiones", DIVISIONES_DEMO.map(({ id, slug, nombre, tipo, descripcion, orden }) => ({ id, slug, nombre, tipo, descripcion, orden, discord_url: "https://discord.gg/ejemplo", whatsapp_url: null, activa: 1 }))));
  S.push(...ins("plantillas", PLANTILLAS));

  // ---------- Actividades ----------
  const actividades = [];
  let aid = 1;
  for (const d of DIVISIONES_DEMO) {
    for (let w = 0; w < 19; w++) {
      const lunes = new Date(inicio.getTime() + w * 7 * DIA);
      if (d.discord != null) {
        const f = enHora(new Date(lunes.getTime() + (d.discord - 1) * DIA), 19, 30);
        actividades.push({ id: aid++, division_id: d.id, semestre_id: 1, tipo: "discord", titulo: "Entrenamiento en Discord", fecha: f, lugar: "Discord", cerrada: 0 });
      }
      if (d.presencial != null) {
        const f = enHora(new Date(lunes.getTime() + (d.presencial - 1) * DIA), d.tipo === "grupo" ? 17 : 15, 0);
        const evento = w === 8 && d.tipo === "competitiva";
        actividades.push({ id: aid++, division_id: d.id, semestre_id: 1, tipo: evento ? "evento" : "presencial", titulo: evento ? "Encuentro del club: Keiser Mini Olympics" : "Práctica presencial", fecha: f, lugar: "Sala de juego, UAM", cerrada: 0 });
      }
      if (d.tipo === "competitiva" && (w === 6 || w === 13)) {
        const f = enHora(new Date(lunes.getTime() + 5 * DIA), 10, 0);
        actividades.push({ id: aid++, division_id: d.id, semestre_id: 1, tipo: "torneo", titulo: w === 6 ? "Torneo universitario, fase de grupos" : "Torneo universitario, eliminatorias", fecha: f, lugar: "En línea", cerrada: 0 });
      }
    }
  }
  // Sesión de hoy para Valorant, abierta para que el capitán pase lista en la demo
  const sesionHoy = { id: aid++, division_id: 1, semestre_id: 1, tipo: "presencial", titulo: "Práctica presencial (demo: pasar lista)", fecha: new Date(Math.min(hoy.getTime() + 21 * 3600000, Math.max(hoy.getTime() + 6 * 3600000, Math.floor((ahora - 3600000) / 3600000) * 3600000))).toISOString(), lugar: "Sala de juego, UAM", cerrada: 0 };
  actividades.push(sesionHoy);
  const pasadas = actividades.filter((a) => new Date(a.fecha).getTime() < ahora && a.id !== sesionHoy.id);
  for (const a of pasadas) a.cerrada = 1;

  // ---------- Miembros ----------
  const miembros = [], md = [], usuarios = [], asistencia = [], seguimientos = [], bienvenida = [];
  const usados = new Set();
  let tagI = 0;
  const persona = (sexo) => {
    let n;
    do { n = `${pick(sexo === "F" ? NOMBRES_F : NOMBRES_M)} ${pick(APELLIDOS)} ${pick(APELLIDOS)}`; } while (usados.has(n));
    usados.add(n); return n;
  };
  const slugEmail = (n) => n.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(" ").filter(Boolean);

  // Perfiles: probabilidad de asistir y cuándo dejó de venir (días antes de hoy)
  const perfiles = {
    constante: { p: 0.93 }, regular: { p: 0.8 }, irregular: { p: 0.6 },
    inactivo: { p: 0.8, deja: () => 16 + Math.floor(r() * 9) },
    desvinculado: { p: 0.75, deja: () => 34 + Math.floor(r() * 30) },
    volvio: { p: 0.8, pausa: true },
    nuevo: { p: 0.9, nuevo: true },
    baja: { p: 0.6, baja: true },
  };
  const plan = [
    // [divisiones, perfil, cuantos]
    [[1], "constante", 6], [[1], "regular", 5], [[1], "irregular", 2], [[1], "inactivo", 3], [[1], "desvinculado", 2], [[1], "volvio", 1], [[1], "nuevo", 2], [[1], "baja", 1],
    [[2], "constante", 4], [[2], "regular", 4], [[2], "irregular", 2], [[2], "inactivo", 2], [[2], "desvinculado", 1], [[2], "volvio", 1], [[2], "nuevo", 1],
    [[3], "constante", 3], [[3], "regular", 3], [[3], "inactivo", 1], [[3], "desvinculado", 1], [[3], "nuevo", 1],
    [[4], "regular", 4], [[4], "irregular", 3], [[4], "inactivo", 1], [[4], "desvinculado", 2], [[4], "nuevo", 1], [[4], "baja", 1],
    [[5], "regular", 3], [[5], "irregular", 2], [[5], "inactivo", 1], [[5], "nuevo", 1],
    [[1, 4], "regular", 2], [[2, 5], "constante", 1], [[3, 4], "irregular", 1],
  ];

  const fijos = [
    { id: 1, nombre: "Ana Lucía Pérez Rocha", gamertag: "Kira", sexo: "F", divs: [1], perfil: "constante", rol: "miembro", tipo: "uam", categoria: "tier2" },
    { id: 2, nombre: "Diego Martínez Obando", gamertag: "Zeta", sexo: "M", divs: [1], perfil: "constante", rol: "capitan", cargo: "Capitán", division_id: 1, tipo: "uam", categoria: "tier1" },
    { id: 3, nombre: "Sofía Castillo Lacayo", gamertag: "Nova", sexo: "F", divs: [2], perfil: "constante", rol: "directiva", cargo: "Presidencia", tipo: "uam", categoria: "tier2" },
    { id: 4, nombre: "Marcos Rivera Zelaya", gamertag: "Byte", sexo: "M", divs: [3], perfil: "regular", rol: "logistica", cargo: "Logística", tipo: "uam", categoria: "amateur" },
    { id: 5, nombre: "Valeria Gutiérrez Cruz", gamertag: "Ember", sexo: "F", divs: [2], perfil: "constante", rol: "capitan", cargo: "Capitana", division_id: 2, tipo: "uam", categoria: "tier2" },
    { id: 6, nombre: "Kevin Morales Téllez", gamertag: "Raptor", sexo: "M", divs: [3], perfil: "constante", rol: "capitan", cargo: "Capitán", division_id: 3, tipo: "uam", categoria: "tier2" },
    { id: 7, nombre: "Gabriel Sandino Arana", gamertag: "Toro", sexo: "M", divs: [4], perfil: "regular", rol: "capitan", cargo: "Capitán", division_id: 4, tipo: "externo", categoria: "casual" },
    { id: 8, nombre: "Daniela Espinoza Reyes", gamertag: "Lynx", sexo: "F", divs: [5], perfil: "regular", rol: "capitan", cargo: "Capitana", division_id: 5, tipo: "uam", categoria: "amateur" },
    { id: 9, nombre: "Luis Ángel Bermúdez Mendoza", gamertag: "Pixel", sexo: "M", divs: [1], perfil: "regular", rol: "capitan", cargo: "Co-capitán", division_id: 1, tipo: "uam", categoria: "tier2" },
  ];
  for (const f of fijos) { usados.add(f.nombre); }
  const lista = [...fijos];
  let mid = 10;
  for (const [divs, perfil, n] of plan) for (let i = 0; i < n; i++) {
    const sexo = r() < 0.3 ? "F" : "M";
    lista.push({ id: mid++, nombre: persona(sexo), sexo, divs, perfil, tipo: r() < 0.8 ? "uam" : "externo", categoria: pick(["casual", "amateur", "amateur", "tier2"]) });
  }
  const usadosTag = new Set(fijos.map((f) => f.gamertag));
  const emails = new Set();

  // Para la demo de "pasar lista": dos miembros regulares de Valorant faltaron al último encuentro
  const ultimaPresencialValorant = pasadas.filter((a) => a.division_id === 1 && a.tipo !== "discord" && a.tipo !== "torneo").at(-1)?.id;
  lista.filter((p) => p.perfil === "regular" && p.divs.length === 1 && p.divs[0] === 1 && !p.rol).slice(0, 2).forEach((p) => (p.faltaUltima = true));
  for (const p of lista) {
    const per = perfiles[p.perfil];
    if (!p.gamertag) { do { p.gamertag = TAGS[tagI % TAGS.length] + (tagI >= TAGS.length ? tagI : ""); tagI++; } while (usadosTag.has(p.gamertag)); usadosTag.add(p.gamertag); }
    const partes = slugEmail(p.nombre);
    const ingreso = per.nuevo ? dias(-(4 + Math.floor(r() * 18))) : r() < 0.25 ? dias(-(60 + Math.floor(r() * 40))) : dias(-(150 + Math.floor(r() * 400)));
    p.ingreso = ingreso;
    const cif = p.tipo === "uam" ? String(21000000 + p.id * 7919 % 999999).padStart(8, "0") : null;
    let email = p.tipo === "uam" ? `${partes[0]}.${partes[partes.length - 2]}@uamv.edu.ni`.replace(/[^a-z0-9.@]/g, "") : `${partes[0]}${partes[partes.length - 2]}${p.id}@ejemplo.com`.replace(/[^a-z0-9.@]/g, "");
    if (emails.has(email)) email = email.replace("@", `${p.id}@`);
    emails.add(email);
    const baja = per.baja ? dias(-(10 + Math.floor(r() * 30))) : null;
    miembros.push({
      id: p.id, tipo: p.tipo, nombre: p.nombre, gamertag: p.gamertag, cif,
      cedula_cif: `plain:001-${String(100000 + p.id * 3571 % 899999).slice(0, 6)}-${String(1000 + p.id).slice(-4)}X`,
      email, telefono_cif: `plain:+505 8${String(1000000 + p.id * 48271 % 8999999).slice(0, 3)} ${String(1000 + p.id * 17 % 8999).padStart(4, "0")}`,
      carrera: p.tipo === "uam" ? pick(CARRERAS) : null, edad: 18 + Math.floor(r() * 8), sexo: p.sexo,
      categoria: p.categoria, discord: r() < 0.72 || p.rol ? `${p.gamertag.toLowerCase()}_${p.id}` : null,
      fecha_ingreso: ingreso.toISOString(), baja_fecha: baja?.toISOString() ?? null,
      baja_motivo: baja ? pick(["Cambio de horario de clases", "Prácticas profesionales", "Prefiere jugar por su cuenta"]) : null,
      fotos_autorizadas: r() < 0.7 ? 1 : 0, consentimiento_at: ingreso.toISOString(), anonimizado: 0,
    });
    for (const d of p.divs) md.push({ miembro_id: p.id, division_id: d, desde: ingreso.toISOString() });
    usuarios.push({ id: p.id, miembro_id: p.id, email, pass_hash: null, rol: p.rol || "miembro", cargo: p.cargo || null, division_id: p.division_id || null, email_verificado: 1, activo: 1 });

    // Asistencia
    const deja = per.deja ? dias(-per.deja()).getTime() : null;
    const pausaIni = per.pausa ? dias(-40).getTime() : null, pausaFin = per.pausa ? dias(-12).getTime() : null;
    const finBaja = baja ? baja.getTime() - 10 * DIA : null;
    let ultima = null;
    for (const a of pasadas) {
      if (!p.divs.includes(a.division_id)) continue;
      const ta = new Date(a.fecha).getTime();
      if (ta < ingreso.getTime() || ta < inicio.getTime()) continue;
      if (deja && ta > deja) continue;
      if (pausaIni && ta > pausaIni && ta < pausaFin) continue;
      if (finBaja && ta > finBaja) continue;
      if (p.faltaUltima && a.id === ultimaPresencialValorant) continue;
      let prob = per.p * (a.tipo === "torneo" ? 0.55 : a.tipo === "discord" ? 0.92 : 1);
      if (p.id === 1 && a.tipo !== "torneo") prob = 0.95;
      if (r() < prob) { asistencia.push({ actividad_id: a.id, miembro_id: p.id, via: r() < 0.3 ? "codigo" : "lista", registrada_at: a.fecha }); ultima = ta; }
    }

    // Seguimiento de inactivos y de quien volvió
    const capitan = { 1: 2, 2: 5, 3: 6, 4: 7, 5: 8 }[p.divs[0]];
    if (p.perfil === "inactivo" || p.perfil === "desvinculado") {
      const det = new Date((ultima ?? ingreso.getTime()) + 14 * DIA);
      if (det.getTime() < ahora) {
        const contactado = p.perfil === "desvinculado" ? r() < 0.75 : r() < 0.5;
        const ca = contactado ? new Date(det.getTime() + (1 + Math.floor(r() * (p.perfil === "desvinculado" ? 9 : 5))) * DIA) : null;
        const valido = ca && ca.getTime() < ahora;
        seguimientos.push({
          miembro_id: p.id, division_id: p.divs[0], detectado_at: det.toISOString(),
          contactado_at: valido ? ca.toISOString() : null, canal: valido ? "WhatsApp" : null,
          respuesta: valido ? pick(["Respondió", "Respondió", "Sin respuesta"]) : null,
          motivo: valido ? pick(["Carga académica", "Cambio de horario", "Trabajo", "Perdió el interés en el juego", "Problemas de conexión"]) : null,
          volvio: valido ? 0 : null, volvio_at: null, notas: null, registrado_por: valido ? capitan : null,
        });
      }
    }
    if (p.perfil === "volvio") {
      const det = new Date(pausaIni + 14 * DIA);
      seguimientos.push({
        miembro_id: p.id, division_id: p.divs[0], detectado_at: det.toISOString(), contactado_at: new Date(det.getTime() + 2 * DIA).toISOString(),
        canal: "WhatsApp", respuesta: "Respondió", motivo: "Exámenes parciales", volvio: 1, volvio_at: new Date(pausaFin + 2 * DIA).toISOString(),
        notas: "Se le envió el M5 y el M6 al volver.", registrado_por: capitan,
      });
    }

    // Bienvenida: miembros que ingresaron este semestre
    if (ingreso.getTime() >= inicio.getTime()) {
      const tarde = r() < 0.15;
      bienvenida.push({
        miembro_id: p.id, m1_at: new Date(ingreso.getTime() + (tarde ? 3 : 1) * DIA).toISOString(),
        presentacion: r() < 0.9 ? 1 : 0, companero_id: r() < 0.85 ? (p.divs[0] === 1 ? 1 : 3) : null,
        primera_sesion: 0, segunda_sesion: 0, induccion_completa: 0,
      });
    }
  }
  // Ana Lucía: miembro con cuenta y encuesta pendiente
  S.push(...ins("miembros", miembros));
  S.push(...ins("miembro_division", md));
  S.push(...ins("usuarios", usuarios));
  S.push(...ins("actividades", actividades.map((a) => ({ ...a, creada_por: 2 }))));
  S.push(...ins("asistencia", asistencia));
  S.push(...ins("seguimientos", seguimientos.map((s, i) => ({ id: i + 1, ...s }))));
  S.push(...ins("bienvenida", bienvenida));

  // ---------- Consultas ----------
  const consultas = [];
  const asuntos = ["¿Cómo veo mi porcentaje?", "Horario de la práctica presencial", "Cambio de división", "¿Puedo llevar a un amigo externo?", "Problema con el código de asistencia", "Requisitos para la convalidación", "¿Cuándo es el próximo torneo?", "Corrección de mi CIF"];
  for (let i = 0; i < 28; i++) {
    const rec = new Date(ahora - Math.floor(r() * 100) * DIA - Math.floor(r() * 12) * 3600000);
    const h = r() < 0.85 ? 1 + r() * 20 : 26 + r() * 30;
    const resp = new Date(rec.getTime() + h * 3600000);
    const div = 1 + Math.floor(r() * 5);
    consultas.push({ id: i + 1, miembro_id: 10 + Math.floor(r() * 60), division_id: div, asunto: pick(asuntos), canal: pick(["WhatsApp", "Discord", "Correo"]), recibida_at: rec.toISOString(), atendida_por: { 1: 2, 2: 5, 3: 6, 4: 7, 5: 8 }[div], respondida_at: resp.getTime() < ahora ? resp.toISOString() : null });
  }
  S.push(...ins("consultas", consultas));

  // ---------- Encuestas (respuestas sin identificar a la persona) ----------
  S.push(...ins("encuestas", [
    { id: 1, tipo: "30dias", titulo: "Encuesta a los 30 días", semestre_id: 1, preguntas: JSON.stringify([
      { clave: "claridad", texto: "Al entrar al club, ¿qué tan claro te quedó cómo participar y a quién acudir?", escala: 5 },
      { clave: "acogida", texto: "¿Qué tan bien recibido te sentiste en tu división?", escala: 5 },
      { clave: "comentario", texto: "¿Qué mejorarías de tu primer mes?", abierta: true }]) },
    { id: 2, tipo: "semestral", titulo: `Encuesta semestral · ${nombreSem}`, semestre_id: 1, preguntas: JSON.stringify([
      { clave: "csat", texto: "En general, ¿qué tan satisfecho estás con el club este semestre?", escala: 5 },
      { clave: "nps", texto: "Del 0 al 10, ¿qué tan probable es que recomiendes Jaguares a un amigo?", escala: 10, desde: 0 },
      { clave: "reconocimiento", texto: "¿Sientes que el club reconoce tu participación?", escala: 5 },
      { clave: "sabe_donde_consultar", texto: "¿Sabes dónde consultar tu porcentaje de participación?", sino: true },
      { clave: "comentario", texto: "¿Qué le dirías a la directiva?", abierta: true }]) },
  ]));
  const r30 = [], rs = [];
  for (let i = 0; i < 14; i++) r30.push({ encuesta_id: 1, division_id: 1 + Math.floor(r() * 5), respuestas: JSON.stringify({ claridad: pick([3, 4, 4, 4, 5, 5]), acogida: pick([4, 4, 5, 5, 5]) }), creada_at: dias(-Math.floor(r() * 80)).toISOString() });
  for (let i = 0; i < 31; i++) rs.push({ encuesta_id: 2, division_id: 1 + Math.floor(r() * 5), respuestas: JSON.stringify({ csat: pick([3, 4, 4, 4, 5, 5]), nps: pick([6, 7, 8, 8, 9, 9, 9, 10, 10, 10]), reconocimiento: pick([2, 3, 3, 4, 4, 4, 5]), sabe_donde_consultar: r() < 0.83 }), creada_at: dias(-Math.floor(r() * 10)).toISOString() });
  S.push(...ins("encuesta_respuestas", [...r30, ...rs]));
  S.push(...ins("encuesta_pendiente", [{ encuesta_id: 2, miembro_id: 1, respondida: 0 }]));

  // ---------- Eventos y noticias públicas (de ejemplo) ----------
  const ev = (o) => ({ resultados: null, cupo: null, imagen_alt: null, publicado: 1, ...o });
  const eventos = [
    ev({ id: 1, slug: "noche-fc-26", titulo: "Noche de FC 26", resumen: "Torneo relámpago de FC 26 abierto a toda la comunidad UAM.", descripcion: "Una noche para jugar, conocer al club y llevarse el título de campeón de la noche.\n\nFormato de eliminación directa, partidos de 6 minutos. Trae tu control si tienes; el club pone las consolas.", fecha: enHora(dias(1), 17), lugar: "Sala de juego, UAM", division_id: 4, imagen: "/img/foto-3", imagen_alt: "Miembros del club en la sala de juego", cupo: 32 }),
    ev({ id: 2, slug: "scrim-abierto-valorant", titulo: "Scrim abierto de Valorant", resumen: "Juega una partida con el equipo competitivo y conoce cómo entrenamos.", descripcion: "Si te interesa entrar a la división de Valorant, esta es tu oportunidad de jugar junto al equipo.\n\nArmaremos equipos mixtos de todos los niveles. Al final, el capitán explica cómo funcionan las pruebas para el equipo Elite.", fecha: enHora(dias(6), 15), lugar: "Sala de juego, UAM", division_id: 1, imagen: "/img/foto-5", imagen_alt: "Un jugador compite frente a un teclado iluminado", cupo: 20 }),
    ev({ id: 3, slug: "torneo-rocket-league-2v2", titulo: "Torneo interno de Rocket League 2v2", resumen: "Inscribe a tu dupla y compite por el primer trofeo de la temporada.", descripcion: "Torneo interno en parejas, con fase de grupos y eliminatoria. Las parejas pueden ser mixtas entre miembros y externos.\n\nLa lista de participantes se publica 48 horas antes.", fecha: enHora(dias(11), 10), lugar: "Sala de juego, UAM", division_id: 3, imagen: "/img/foto-4", imagen_alt: "Dos jugadores concentrados en su partida", cupo: 24 }),
    ev({ id: 4, slug: "cierre-de-semestre", titulo: "Cierre de semestre y reconocimientos", resumen: "Celebramos el semestre y reconocemos a quienes alcanzaron el 80% de participación.", descripcion: "Encuentro de todo el club para cerrar el semestre. Habrá reconocimientos por división, fotos del club y partidas libres.", fecha: enHora(dias(14), 16), lugar: "Auditorio, UAM", division_id: null, imagen: "/img/foto-1", imagen_alt: "El equipo frente al edificio de la UAM" }),
    ev({ id: 5, slug: "keiser-mini-olympics", titulo: "Keiser Mini Olympics", resumen: "El club participó en las Keiser Mini Olympics.", descripcion: "Jaguares participó con sus divisiones competitivas en las Keiser Mini Olympics.", fecha: enHora(dias(-60), 9), lugar: "Keiser University", division_id: null, imagen: "/img/foto-3", imagen_alt: "Seis miembros del club posan abrazados", resultados: "Reemplazar con los resultados reales del club." }),
    ev({ id: 6, slug: "torneo-universitario", titulo: "Torneo universitario de e-sports", resumen: "Competencia entre universidades.", descripcion: "Jaguares compitió en el torneo universitario.", fecha: enHora(dias(-30), 18), lugar: "Managua", division_id: 1, imagen: "/img/foto-2", imagen_alt: "Jugadores con un trofeo en una cancha", resultados: "Reemplazar con los resultados reales del club." }),
  ];
  S.push(...ins("eventos", eventos));
  const pre = [];
  for (let i = 0; i < 18; i++) pre.push({ evento_id: 1, miembro_id: 10 + i, nombre: lista[9 + i].nombre, gamertag: lista[9 + i].gamertag, email: miembros[9 + i].email, asistio: 0 });
  for (let i = 0; i < 9; i++) pre.push({ evento_id: 2, miembro_id: 20 + i, nombre: lista[19 + i].nombre, gamertag: lista[19 + i].gamertag, email: miembros[19 + i].email, asistio: 0 });
  S.push(...ins("preinscripciones", pre));

  S.push(...ins("noticias", [
    { id: 1, slug: "nueva-camiseta", titulo: "Estrenamos sesión de fotos con la camiseta del club", categoria: "Club", fecha: dias(-9).toISOString(), resumen: "El equipo posó frente a la UAM con la camiseta turquesa que nos identifica.", cuerpo: "Texto de ejemplo: la directiva puede editar esta noticia desde su panel.\n\nLa sesión de fotos reunió a jugadores de todas las divisiones frente al edificio de la UAM.", imagen: "/img/foto-1", imagen_alt: "El equipo de Jaguares frente al letrero de la UAM", publicado: 1 },
    { id: 2, slug: "keiser-mini-olympics", titulo: "Jaguares en las Keiser Mini Olympics", categoria: "Resultados", fecha: dias(-58).toISOString(), resumen: "Nuestras divisiones competitivas representaron a la UAM en las Keiser Mini Olympics.", cuerpo: "Texto de ejemplo: reemplazar con la crónica y los resultados reales.\n\nFue una jornada de competencia y convivencia con otros clubes universitarios.", imagen: "/img/foto-3", imagen_alt: "Miembros del club posan en la sala de juego", publicado: 1 },
    { id: 3, slug: "premiacion-torneo", titulo: "Trofeo para la manada", categoria: "Resultados", fecha: dias(-29).toISOString(), resumen: "El equipo subió a recibir su trofeo en la premiación del torneo.", cuerpo: "Texto de ejemplo: reemplazar con el nombre del torneo, la posición y los jugadores.\n\nLa premiación cerró una jornada larga de partidas.", imagen: "/img/foto-2", imagen_alt: "Jugadores de Jaguares con un trofeo en una cancha de noche", publicado: 1 },
    { id: 4, slug: "portal-del-miembro", titulo: "Ahora consultas tu avance en el portal", categoria: "Club", fecha: dias(-3).toISOString(), resumen: "Cada miembro puede ver su historial de asistencia y su porcentaje de participación sin pedírselo al capitán.", cuerpo: "El nuevo sitio del club reemplaza al Máster de Asistencia. Entra con tu cuenta institucional de Google si eres de la UAM, o con tu correo si eres externo.\n\nEn tu portal verás cada sesión a la que fuiste, los puntos que sumaste y cómo vas hacia el 80%.", imagen: "/img/foto-6", imagen_alt: "Un jugador levanta el pulgar en la sala de juego", publicado: 1 },
  ]));

  S.push(...ins("acuerdos", [
    { id: 1, indicador: "cobertura", fecha: dias(-20).toISOString(), accion: "Cada capitán revisa la bandeja de inactivos los lunes y registra el M5 el mismo día." },
  ]));
  return S;
}

export const TABLAS_DEMO = ["avisos_enviados", "verificaciones", "acuerdos", "noticias", "preinscripciones", "eventos", "encuesta_respuestas", "encuesta_pendiente", "encuestas", "consultas", "plantillas", "bienvenida", "seguimientos", "asistencia", "actividades", "sesiones", "usuarios", "miembro_division", "miembros", "divisiones", "semestres", "configuracion"];

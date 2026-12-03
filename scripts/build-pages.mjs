// Arma las páginas públicas a partir de src/pages/*.html con encabezado y pie compartidos.
// Uso: node scripts/build-pages.mjs   (la salida va a public/, que es lo que publica Cloudflare Pages)
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src", "pages");

const nav = [
  ["/", "Inicio", "inicio"],
  ["/eventos/", "Eventos", "eventos"],
  ["/noticias/", "Noticias", "noticias"],
  ["/#divisiones", "Divisiones", "divisiones"],
];

const head = ({ title, desc, path }) => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="#0B1A2A">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="/img/og.jpg">
<meta property="og:locale" content="es_NI">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow:ital,wght@0,400;0,600;0,700;1,400&family=Saira+Condensed:wght@600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/base.css">
<link rel="stylesheet" href="/css/site.css">
</head>
<body>
<a class="skip" href="#contenido">Saltar al contenido</a>`;

const header = (active) => `
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="/" aria-label="Jaguares E-Sports, inicio">
      <img src="/img/logo-color-240.webp" width="240" height="181" alt="" style="width:auto">
      <span>Jaguares<small>E-Sports · UAM</small></span>
    </a>
    <button class="nav-toggle" aria-expanded="false" aria-controls="menu" aria-label="Abrir menú">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
    </button>
    <nav class="nav" id="menu" aria-label="Principal">
${nav.map(([h, t, k]) => `      <a href="${h}"${k === active ? ' aria-current="page"' : ""}>${t}</a>`).join("\n")}
      <a href="/app/">Mi cuenta</a>
      <a class="btn sm" href="/inscripcion/">Únete</a>
    </nav>
  </div>
</header>
<main id="contenido">`;

const footer = `
</main>
<footer class="site-footer">
  <div class="wrap">
    <div>
      <img src="/img/logo-blanco-240.webp" width="240" height="181" alt="Jaguares E-Sports">
      <p>Club de deportes electrónicos de la Universidad Americana (UAM), Managua.</p>
    </div>
    <div>
      <h3>El club</h3>
      <ul>
        <li><a href="/eventos/">Próximos eventos</a></li>
        <li><a href="/noticias/">Noticias y resultados</a></li>
        <li><a href="/inscripcion/">Inscribirme</a></li>
        <li><a href="/app/">Portal del miembro</a></li>
      </ul>
    </div>
    <div>
      <h3>Información</h3>
      <ul>
        <li><a href="/privacidad/">Aviso de privacidad</a></li>
        <li><a href="/app/#/demo">Recorrido de demostración</a></li>
      </ul>
    </div>
    <div class="legal">
      <span>© <span data-year>2026</span> Jaguares E-Sports · UAM</span>
      <span>Hecho por el equipo de desarrollo estudiantil de Logística</span>
    </div>
  </div>
</footer>
<script src="/js/site.js" defer></script>
</body>
</html>
`;

for (const file of readdirSync(src)) {
  if (!file.endsWith(".html")) continue;
  let html = readFileSync(join(src, file), "utf8");
  const meta = JSON.parse(html.match(/<!--meta(.*?)-->/s)[1]);
  html = html.replace(/<!--meta.*?-->\s*/s, "");
  const out = head(meta) + header(meta.active) + "\n" + html.trim() + "\n" + footer;
  const dest = meta.out ? join(root, "public", meta.out) : join(root, "public", file);
  writeFileSync(dest, out);
  console.log("→", dest.replace(root + "/", ""));
}

// El esquema de la base también se empaqueta para la instalación automática de la demo
const esquema = readFileSync(join(root, "migrations", "0001_esquema.sql"), "utf8");
writeFileSync(join(root, "functions", "_lib", "esquema.js"), `// Generado por scripts/build-pages.mjs a partir de migrations/0001_esquema.sql\nexport const ESQUEMA = ${JSON.stringify(esquema)};\n`);
console.log("→ functions/_lib/esquema.js");

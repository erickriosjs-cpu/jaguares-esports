# Sitio web — Hoja de vida de Bayardo Espinoza

Sitio estático (HTML + CSS + JS, sin compilación) listo para **Cloudflare Pages**.

```
index.html        Página única con todas las secciones del CV
css/estilos.css   Estilos (responsive + estilos de impresión)
js/main.js        Visor de títulos, animaciones y menú activo
img/              Foto y títulos/certificados en WebP (extraídos del PDF)
favicon.svg, _headers, robots.txt
```

## Publicar en Cloudflare Pages

### Opción A — Subida directa (sin Git, la más rápida)
1. Entra a https://dash.cloudflare.com → **Workers & Pages** → **Create** → pestaña **Pages** → **Upload assets**.
2. Nombre del proyecto: `bayardo-espinoza` (quedará en `https://bayardo-espinoza.pages.dev`).
3. Arrastra **la carpeta completa** `cv-bayardo-espinoza/` (o su .zip) y pulsa **Deploy site**.

### Opción B — Con Wrangler (línea de comandos)
```bash
npx wrangler login
npx wrangler pages deploy . --project-name bayardo-espinoza
```
(ejecutar dentro de esta carpeta)

### Opción C — Desde GitHub
Sube esta carpeta a un repositorio y en Pages elige **Connect to Git**.
Build command: *(vacío)* · Build output directory: `/`

### Dominio propio (opcional)
En el proyecto de Pages → **Custom domains** → **Set up a custom domain** (p. ej. `bayardoespinoza.com`).
Si el dominio está en Cloudflare, el DNS se configura solo.

## Editar contenido
Todo el texto está en `index.html`. Para cambiar la foto, reemplaza `img/bayardo-320.webp` y `img/bayardo-640.webp` (cuadradas).

## Privacidad
Incluye el número de cédula (tal como en el CV). El sitio lleva `noindex` y robots.txt bloquea buscadores, para que solo lo vea quien tenga el enlace.

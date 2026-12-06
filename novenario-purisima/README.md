# Novenario a La Purísima

Sitio estático (sin build) para Cloudflare Pages. Firmado por Cognitiva Nicaragua.

- `index.html`: página única. Secciones por hash: `#cantos`, `#acordes`, `#novena`, `#novena-3`, `#canto-<id>`, `#acorde-<id>`.
- `js/datos.js`: textos de la novena (del folleto PDF) y los 17 cantos. Los acordes están copiados textualmente de AcordesWeb, con el enlace de cada fuente en `acordes.url`.
- `js/app.js`: buscador (sin tildes ni mayúsculas), vistas y tamaño de letra.

Cantos sin acordes (no se encontró fuente): Por eso el cristianismo, Sagrada Reina del Cielo, Toda hermosa, Virgencita incomparable, Eres tú Pastora. No inventar acordes: solo agregar los que vengan de una fuente real, citándola.

Despliegue: Cloudflare Pages, carpeta raíz = esta carpeta, sin comando de build.

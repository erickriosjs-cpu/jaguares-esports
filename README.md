# Jaguares E-Sports · sitio web y sistema de gestión de miembros

Sitio del club y CRM que reemplaza al Máster de Asistencia, según el esquema v3 de Reymundo Lara.
Todo corre en **Cloudflare Pages**: páginas estáticas en `public/`, API en `functions/` (Pages Functions) y base de datos **D1**.

## Qué incluye

**Sitio público** (`/`, `/eventos/`, `/noticias/`, `/inscripcion/`, `/privacidad/`)
- Portada con fotos reales, próximos eventos, noticias, divisiones y galería.
- Eventos con preinscripción que cierra 48 h antes y lista de participantes publicada en ese momento (solo gamertags).
- Inscripción con camino UAM (cuenta @uamv.edu.ni con Google) y camino externo (correo + contraseña de 10+ caracteres), aviso de privacidad, consentimiento, autorización de fotos, campo trampa y Turnstile opcional.

**Sistema de gestión** (`/app/`, fuera de buscadores)
| Rol | Secciones |
|---|---|
| Miembro | Portal: participación frente al 80 %, convalidación (solo UAM), historial sesión por sesión con puntos, próximas sesiones y eventos, capitán, encuestas anónimas, código de asistencia, corregir datos, darse de baja |
| Capitán | Miembros y estados, sesiones y pasar lista (o código temporal), bandeja de seguimiento con plazo de 7 días para el M5, bienvenida e inducción, mensajes M1–M7, consultas, indicadores de su división |
| Directiva | Todo lo del capitán en todas las divisiones, dashboard general y por división, reporte de convalidación (imprimible y CSV), eventos y noticias, lista de entrada con cédula, acuerdos de la reunión de capitanes |
| Logística | Puntos, umbrales y metas; roles y cargos; abrir/cerrar semestre; conservación de datos (anonimiza bajas de más de un año); registro de actividad; exportación anonimizada o completa |

**Reglas** (`functions/_lib/logica.js`)
- Estados: Nuevo (primeros 30 días y menos de 4 sesiones), Activo, Inactivo (2 encuentros presenciales seguidos sin venir, ~14 días), Desvinculado (más de 30 días), Baja.
- Participación = puntos obtenidos / puntos posibles en sus divisiones desde su ingreso. Discord 1, presencial 3, evento 3, torneo 2 (opcional: suma pero no se exige). Todo configurable por Logística.
- Una sesión cuenta cuando el capitán pasa lista (o al día siguiente si lo olvidó).

**Seguridad**: permisos por rol en el servidor (sección 8), verificación en dos pasos (TOTP) obligatoria para capitanes/directiva/Logística, bloqueo de 15 min tras 5 intentos, cierre tras 30 min sin actividad, cédula y teléfono cifrados con AES-GCM, registro de actividad que la base no deja editar ni borrar, encuestas guardadas sin id del miembro, cabeceras de seguridad y CSP en `public/_headers`.

**Modo demostración** (`DEMO_MODE = "true"`): selector de perfiles, recorrido de 5 pasos de la sección 12, datos ficticios con fechas alrededor del día en que se cargan, y nada se guarda.

## Publicar en Cloudflare Pages (conectado a GitHub)

1. En Cloudflare: **Storage & Databases → D1 → Create database**, con el nombre `jaguares-demo`.
2. **Workers & Pages → Create → Pages → Connect to Git**, y elige el repositorio `jaguares-esports`.
   - Framework preset: *None* · Build command: *(vacío)* · Build output directory: `public`
3. En el proyecto de Pages → **Settings → Bindings → Add → D1 database**: nombre de variable `DB`, base `jaguares-demo`.
4. En **Settings → Variables and Secrets** agrega `DEMO_MODE` = `true` y un secreto `SESSION_SECRET` (cualquier texto largo y aleatorio).
5. **Deployments → Retry deployment** para que tome la base. La primera visita crea las tablas y carga los datos ficticios sola.

Cada `git push` a `main` se publica automáticamente. **Antes del 17 de diciembre**, entra como Logística en la demo y usa «Regenerar datos de la demo» para que las fechas queden al día. El QR del jurado debe apuntar a `https://<tu-proyecto>.pages.dev/app/#/demo`.

`wrangler.example.toml` es solo para desarrollo local (cópialo como `wrangler.toml`); en producción los bindings se configuran en el panel.

### Sitio real (después de la demo)
1. `npx wrangler d1 create jaguares-prod` y un segundo proyecto de Pages (o un entorno de producción) con `DEMO_MODE = "false"` y esa base.
2. Secretos: `ENC_KEY`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` (OAuth de Google Workspace, redirect `https://<dominio>/api/auth/google/callback`), `TURNSTILE_SITEKEY`/`TURNSTILE_SECRET`, `RESEND_API_KEY` + `CORREO_REMITENTE`, `CRON_KEY`.
3. Crea la primera cuenta de Logística con SQL (`UPDATE usuarios SET rol='logistica' WHERE email='...'`); desde ahí se asignan los demás cargos.
4. Despliega `avisos-worker/` (`cd avisos-worker && npx wrangler deploy`) para los avisos diarios por correo.
5. Copias de seguridad: D1 tiene Time Travel (30 días) incorporado; la prueba de restauración semestral se hace con `wrangler d1 time-travel restore` sobre una copia.

## Desarrollo local
```bash
cp wrangler.example.toml wrangler.toml && npm install && npm run db:migrar:local && npm run db:demo:local && npm run dev   # http://localhost:8788
```
Las páginas públicas se editan en `src/pages/` y se arman con `npm run build` (encabezado y pie compartidos).

## Pendiente de confirmar con el club
- Las divisiones de la demo (Valorant, LoL, Rocket League, FC 26, Marvel Rivals), los eventos y las noticias son **de ejemplo**: reemplázalos por los reales.
- Las noticias y los resultados de la Keiser Mini Olympics y de la premiación dicen «Reemplazar con los resultados reales».
- Importación de los datos del Máster (fase 2): falta un script de importación desde la hoja de cálculo.


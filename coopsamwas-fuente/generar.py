#!/usr/bin/env python3
"""Genera las páginas estáticas del sitio COOPSAMWAS, R.L.
Uso: python3 generar.py <carpeta_destino>
Todo el texto sale del dossier institucional (dic. 2026). No inventar datos.
"""
import sys, os, html

DEST = sys.argv[1]
SITIO = "https://coopsamwas.pages.dev"
V = "1"  # subir al cambiar CSS/JS
TEL = "+505 7847 1711"
WA = "50578471711"
CORREO = "coopsamwasrl@gmail.com"
# Mientras la cooperativa no confirme autorización para nombrar a su cliente,
# se usa esta forma genérica (el dossier lo exige).
CLIENTE = "la empresa minera contratante"

NAV = [
    ("", "Inicio"),
    ("nosotros/", "Quiénes somos"),
    ("servicios/", "Servicios"),
    ("proyectos/", "Proyectos"),
    ("fauna-territorio/", "Fauna y territorio"),
]

# ---------- íconos (SVG de trazo) ----------
def ico(cuerpo):
    return ('<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
            + cuerpo + '</svg>')

I = {
    "agua": ico('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M9 15a3 3 0 0 0 3 3"/>'),
    "residuos": ico('<path d="M7 19 3.5 13l3-5"/><path d="M5 9.5 6.5 8 8 9.5"/><path d="M10 4h4l3.5 6"/><path d="M16 9l1.5 1 .5-2"/><path d="M20.5 13 17 19h-6"/><path d="M12 17.5 11 19l1.5 1"/>'),
    "aceite": ico('<path d="M4 18h16"/><path d="M6 18V9h12v9"/><path d="M9 9V6h6v3"/><path d="M12 11.5s2 2.2 2 3.5a2 2 0 0 1-4 0c0-1.3 2-3.5 2-3.5z"/>'),
    "sanitario": ico('<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 8h12"/><path d="M10 13h.01"/><path d="M9 5.5h6"/>'),
    "fauna": ico('<circle cx="7" cy="9" r="1.7"/><circle cx="11" cy="5.8" r="1.7"/><circle cx="15.5" cy="6.5" r="1.7"/><circle cx="18" cy="10.5" r="1.7"/><path d="M8.5 17c0-2.5 2-5 4.5-5s4 2.3 4 4.2c0 2.4-2.6 2.6-4.2 2.3-1.7-.3-4.3 1.2-4.3-1.5z"/>'),
    "hoja": ico('<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19 13 11"/>'),
    "educacion": ico('<path d="M3 8l9-4 9 4-9 4-9-4z"/><path d="M7 10v5c0 1.5 2.5 3 5 3s5-1.5 5-3v-5"/><path d="M21 8v6"/>'),
    "camion": ico('<path d="M3 6h11v10H3z"/><path d="M14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'),
    "tel": ico('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
    "correo": ico('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
    "ubicacion": ico('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    "whatsapp": ico('<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z"/>'),
    "check": ico('<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'),
    "reloj": ico('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    "escudo": ico('<path d="M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>'),
    "menu": ico('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    "flecha": ico('<path d="M5 12h14M13 6l6 6-6 6"/>'),
}

def e(t):
    return html.escape(t, quote=True)

def img(nombre, alt, clase="", tamanos="(max-width: 700px) 100vw, 540px", ancho=1080, alto=None, eager=False):
    """Foto con versiones 640 y 1080."""
    a = f' class="{clase}"' if clase else ""
    carga = 'fetchpriority="high"' if eager else 'loading="lazy"'
    dims = f' width="{ancho}" height="{alto}"' if alto else ""
    return (f'<img{a} src="/img/{nombre}-640.webp" srcset="/img/{nombre}-640.webp 640w, /img/{nombre}-1080.webp 1080w" '
            f'sizes="{tamanos}" alt="{e(alt)}"{dims} {carga} decoding="async">')

# alto de cada foto a 1080 px de ancho (para reservar espacio)
ALTO = {"sendero-fauna": 1193, "caja-residuos": 1089, "paseo-fauna": 1173, "trampa-aguas": 1143,
        "vivero-2026": 1253, "educacion-ambiental": 1173, "jurgen-sinclair": 1024, "maycol-rios": 1004}

# ---------- contenido ----------
SERVICIOS = [
    ("aguas", "agua", "Tratamiento y saneamiento de aguas",
     "Operación y mantenimiento de sistemas sépticos, biodigestores y sistemas de tratamiento de aguas residuales.",
     "Empresas e instituciones que requieren reducir riesgos sanitarios y ambientales.",
     "Contribuye al saneamiento."),
    ("residuos", "residuos", "Gestión integral de residuos",
     "Recolección, traslado, clasificación, manejo y disposición de residuos peligrosos y no peligrosos, incluyendo reciclaje.",
     "Empresas, instituciones y generadores de residuos.",
     "Favorece la gestión responsable y la recuperación de materiales."),
    ("aguas-oleosas", "aceite", "Manejo de aguas oleosas",
     "Limpieza y mantenimiento de trampas de grasa y sistemas de aguas oleosas.",
     "Establecimientos comerciales e industriales con acumulación de aceites y grasas.",
     "Favorece el funcionamiento adecuado de los sistemas."),
    ("sanitarios", "sanitario", "Servicios sanitarios",
     "Limpieza, mantenimiento y gestión de baños portátiles.",
     "Empresas, proyectos e instituciones.",
     "Favorece la higiene y el saneamiento."),
    ("fauna", "fauna", "Manejo y conservación de fauna",
     "Rescate, atención, traslado y reubicación de fauna silvestre.",
     "Empresas, instituciones y organizaciones que requieren intervención o resguardo temporal.",
     "Contribuye a la protección de la biodiversidad."),
    ("recuperacion", "hoja", "Gestión y recuperación ambiental",
     "Jardinería, viveros, compost y abonos.",
     "Organizaciones interesadas en recuperar y mantener espacios.",
     "Favorece el aprovechamiento de materiales orgánicos."),
    ("educacion", "educacion", "Educación y sensibilización ambiental",
     "Capacitaciones y actividades educativas.",
     "Empresas, instituciones, colaboradores y comunidades.",
     "Promueve prácticas responsables de manejo de recursos y residuos."),
    ("personal", "camion", "Apoyo operativo y suministro de personal",
     "Provisión de conductores profesionales y personal de apoyo.",
     "Operaciones mineras, industriales y logísticas.",
     "Servicio que la cooperativa presta actualmente."),
]

# atajos de la franja azul (textos de la propuesta web del dossier)
ATAJOS = [
    ("aguas", "Tratamiento de aguas residuales"),
    ("aguas-oleosas", "Sistemas sépticos"),
    ("residuos", "Gestión de residuos"),
    ("fauna", "Rescate y manejo de fauna"),
    ("recuperacion", "Servicios ambientales especializados"),
]

FUTUROS = [
    ("Ampliación del tratamiento de aguas residuales",
     "Instalación de un sistema prefabricado de polietileno tipo fosa y FAFA, con capacidad de 10 m³ diarios, para ampliar la atención a la comunidad, empresas e instituciones, incluyendo limpieza de sumideros y baños portátiles."),
    ("Alquiler de baños portátiles",
     "Renta de unidades plásticas para eventos y proyectos de empresas y comunidad."),
    ("Centro de acopio de reciclables",
     "Compraventa y almacenamiento de residuos reciclables para su posterior venta o exportación."),
    ("Planta potabilizadora",
     "Instalación para la comercialización de agua embotellada en diferentes presentaciones."),
    ("Equipos de serigrafía",
     "Adquisición de equipos para proveer rótulos en diferentes presentaciones a empresas privadas, públicas y comunidad."),
]

# (archivo, título, subtítulo, estado, área, servicio ancla)
PROYECTOS = [
    ("paseo-fauna", "Paseo de Fauna Silvestre", "", "Proyecto vigente", "Manejo y conservación de fauna", "fauna"),
    ("sendero-fauna", "Sendero de Fauna", "", "Proyecto vigente", "Manejo y conservación de fauna", "fauna"),
    ("caja-residuos", "Complejo Caja de Residuos", "Inicio: 19 de febrero de 2019", "Proyecto sigue vigente", "Gestión integral de residuos", "residuos"),
    ("trampa-aguas", "Trampa de Aguas Residuales", "", "Proyecto vigente", "Tratamiento y saneamiento de aguas", "aguas"),
    ("vivero-2026", "Vivero", "", "2026", "Gestión y recuperación ambiental", "recuperacion"),
    ("educacion-ambiental", "Educación Ambiental", "Colegios y comunidades", "Proyecto vigente", "Educación y sensibilización ambiental", "educacion"),
]

CIFRAS = [
    ("70", "conductores profesionales", "Operación de la flota de vehículos livianos."),
    ("30", "ayudantes generales", "Apoyo en plantas de beneficio de mineral aurífero."),
    ("50", "ayudantes generales", "Labores en presas de colas y plantas de tratamiento de aguas residuales industriales."),
    ("15", "colaboradores", "Labores en polvorines y como oficiales de inventario del área logística."),
    ("14", "colaboradores", "Operación del complejo sanitario Wastuna para gestionar residuos peligrosos y no peligrosos."),
    ("60", "sistemas de aguas oleosas", "Limpieza de sistemas de talleres, mina subterránea y plantas de beneficio."),
    ("58", "sistemas de aguas residuales", "Limpieza de sistemas prefabricados, biodigestores autolimpiables, fosa y FAFA y sistemas modulares."),
    ("59", "sistemas con cloración", "Dosificación y suministro de cloro para tratamiento de aguas residuales domésticas."),
    ("30", "baños portátiles", "Limpieza y traslado de aguas residuales en diferentes proyectos mineros."),
    ("800 m", "de sendero ecológico", "Construcción con andenes enchapados, tres estaciones de descanso, dos puentes, rotulación e infraestructura de fachada."),
]

VALORES = [
    ("Responsabilidad", "Actuar con integridad y transparencia, cumplir los compromisos adquiridos y asumir las responsabilidades derivadas de la prestación de los servicios ambientales."),
    ("Compromiso", "Orientar las actividades hacia la prevención, gestión y reducción de los impactos ambientales, promoviendo prácticas responsables y sostenibles."),
    ("Seguridad", "Priorizar la protección de los colaboradores, clientes, comunidades y entorno mediante procedimientos adecuados durante la prestación de los servicios."),
    ("Trabajo en equipo", "Promover la colaboración, el respeto y el desarrollo de capacidades entre los colaboradores para alcanzar objetivos comunes y mejorar el desempeño organizacional."),
    ("Excelencia en el servicio", "Proporcionar soluciones eficientes, confiables y de calidad, respondiendo de manera efectiva a las necesidades de los clientes."),
]

PRINCIPIOS = ["Adhesión voluntaria", "Control democrático", "Equidad", "Autonomía", "Educación cooperativa",
              "Cooperación", "Solidaridad", "Igualdad de oportunidades", "Compromiso con la comunidad"]

OBJETIVOS = ["Ampliar las contrataciones", "Generar empleo", "Mejorar los ingresos de los asociados",
             "Aprovechar materiales reciclables", "Promover la conciencia ambiental",
             "Contribuir al desarrollo local sin perjudicar el ambiente"]

EQUIPO = [
    ("César Díaz", "Presidencia"),
    ("Óscar Arias", "Administración y finanzas"),
    ("Pedro Pablo Cruz", "Gestión de fauna y educación ambiental"),
    ("Nadir Orozco", "Gestión de fauna y educación ambiental"),
    ("Lieslin Rayos", "Tratamiento de aguas y limpieza"),
]

FAUNA = [("guacamaya", "Guacamaya"), ("felino", "Felino silvestre"), ("rana", "Rana"), ("perezoso", "Perezoso")]

# ---------- plantilla ----------
def pagina(ruta, titulo, descripcion, cuerpo, actual):
    url = SITIO + "/" + ruta
    titulo_completo = "COOPSAMWAS, R.L. | Servicios ambientales en Bonanza, RACCN" if ruta == "" else f"{titulo} | COOPSAMWAS, R.L."
    nav = "".join(
        f'<li><a href="/{r}"{" aria-current=\"page\"" if r == actual else ""}>{n}</a></li>' for r, n in NAV)
    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(titulo_completo)}</title>
<meta name="description" content="{e(descripcion)}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#2f5130">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_NI">
<meta property="og:site_name" content="COOPSAMWAS, R.L.">
<meta property="og:title" content="{e(titulo_completo)}">
<meta property="og:description" content="{e(descripcion)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITIO}/img/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/img/favicon-64.png">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="preload" href="/fonts/poppins-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/estilos.css?v={V}">
<script src="/js/main.js?v={V}" defer></script>
</head>
<body>
<a class="saltar" href="#contenido">Saltar al contenido</a>
<header class="cabecera">
  <div class="contenedor cabecera__fila">
    <a class="marca" href="/" aria-label="COOPSAMWAS, R.L., ir al inicio">
      <img src="/img/logo.png" alt="" width="305" height="77">
    </a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu">{I["menu"]}<span>Menú</span></button>
    <nav id="menu" class="menu" aria-label="Principal">
      <ul>{nav}</ul>
      <a class="btn btn--verde menu__contacto" href="/contacto/"{" aria-current=\"page\"" if actual == "contacto/" else ""}>Contacto</a>
    </nav>
  </div>
</header>
<main id="contenido">
{cuerpo}
</main>
<footer class="pie">
  <div class="contenedor pie__rejilla">
    <div>
      <p class="pie__nombre">COOPSAMWAS, R.L.</p>
      <p>Cooperativa de Servicios Ambientales Wastuna, R.L. Saneamiento, gestión de residuos, tratamiento de aguas y conservación ambiental desde 2019.</p>
    </div>
    <div>
      <p class="pie__titulo">Secciones</p>
      <ul class="pie__lista">{"".join(f'<li><a href="/{r}">{n}</a></li>' for r, n in NAV)}<li><a href="/contacto/">Contacto</a></li></ul>
    </div>
    <div>
      <p class="pie__titulo">Contacto</p>
      <ul class="pie__lista pie__contacto">
        <li>{I["tel"]}<a href="tel:+{WA}">{TEL}</a></li>
        <li>{I["whatsapp"]}<a href="https://wa.me/{WA}" rel="noopener" target="_blank">WhatsApp</a></li>
        <li>{I["correo"]}<a href="mailto:{CORREO}">{CORREO}</a></li>
        <li>{I["ubicacion"]}<span>Bonanza, RACCN, Nicaragua</span></li>
      </ul>
    </div>
  </div>
  <div class="contenedor pie__legal">© 2026 COOPSAMWAS, R.L. Todos los derechos reservados.</div>
</footer>
<a class="wa-flotante" href="https://wa.me/{WA}" target="_blank" rel="noopener" aria-label="Escribir por WhatsApp">{I["whatsapp"]}</a>
</body>
</html>
"""

def encabezado_pagina(antetitulo, titulo, texto, foto=None):
    fondo = f' style="--foto:url(/img/{foto})"' if foto else ""
    return f"""<section class="portadilla{' portadilla--foto' if foto else ''}"{fondo}>
  <div class="contenedor">
    <p class="antetitulo">{antetitulo}</p>
    <h1>{titulo}</h1>
    <p class="portadilla__texto">{texto}</p>
  </div>
</section>"""

def cta():
    return f"""<section class="cta">
  <div class="contenedor cta__caja">
    <div>
      <h2>Construyamos juntos un futuro sostenible</h2>
      <p>Contáctanos para conocer nuestros servicios ambientales, solicitar información o recibir atención especializada.</p>
    </div>
    <div class="cta__botones">
      <a class="btn btn--blanco" href="/contacto/#cotizacion">Solicitar cotización</a>
      <a class="btn btn--borde" href="/contacto/">Contáctanos</a>
    </div>
  </div>
</section>"""

def tarjeta_proyecto(p, tamanos="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 360px"):
    archivo, titulo, sub, estado, area, ancla = p
    icono = I["reloj"] if estado == "2026" else I["check"]
    sub_html = f'<p class="proyecto__sub">{sub}</p>' if sub else ""
    return f"""<article class="proyecto">
  <button class="proyecto__foto" type="button" data-ampliar="/img/{archivo}-1080.webp" data-titulo="Proyecto {e(titulo)}">
    {img(archivo, "Proyecto " + titulo, tamanos=tamanos, alto=ALTO[archivo])}
  </button>
  <div class="proyecto__texto">
    <p class="proyecto__area"><a href="/servicios/#{ancla}">{area}</a></p>
    <h3>Proyecto {titulo}</h3>
    {sub_html}
    <p class="estado">{icono}{estado}</p>
  </div>
</article>"""

# ---------- Inicio ----------
def inicio():
    fauna = "".join(
        f'<img src="/img/fauna-{a}.webp" alt="{n}" width="{w}" height="275"{" fetchpriority=\"high\"" if i < 2 else ""}>'
        for i, ((a, n), w) in enumerate(zip(FAUNA, [408, 315, 403, 407])))
    atajos = "".join(f'<li><a href="/servicios/#{a}">{n}</a></li>' for a, n in ATAJOS)
    cifras = "".join(
        f'<li class="cifra"><span class="cifra__num">{n}</span><span class="cifra__que">{q}</span></li>'
        for n, q, _ in CIFRAS[:1] + CIFRAS[5:9] + CIFRAS[9:])
    destacados = "".join(tarjeta_proyecto(p) for p in PROYECTOS[:3])
    cuerpo = f"""<section class="heroe">
  <div class="contenedor heroe__rejilla">
    <div class="heroe__texto">
      <p class="antetitulo antetitulo--claro">Cooperativa de servicios ambientales · Bonanza, RACCN</p>
      <h1>Nuestro compromiso empieza donde nace el agua.</h1>
      <p>Brindamos soluciones ambientales integrales para la gestión responsable del agua, el manejo de residuos y la conservación de la biodiversidad, contribuyendo al desarrollo sostenible de nuestro territorio.</p>
      <div class="botones">
        <a class="btn btn--blanco" href="/servicios/">Conoce nuestros servicios</a>
        <a class="btn btn--borde" href="/contacto/#cotizacion">Solicitar cotización</a>
      </div>
    </div>
    <div class="heroe__fauna">{fauna}</div>
  </div>
</section>
<section class="franja" aria-labelledby="t-franja">
  <div class="contenedor">
    <div class="franja__caja">
      <p class="franja__titulo" id="t-franja">Conoce nuestros servicios</p>
      <ul class="franja__lista">{atajos}</ul>
    </div>
  </div>
</section>
<section class="sobre">
  <div class="contenedor sobre__rejilla">
    <img class="sobre__foto1" src="/img/personal-cooperativa.webp" alt="Integrante de la cooperativa revisando plantas en el vivero" width="469" height="298" loading="lazy">
    <div class="sobre__texto">
      <p class="antetitulo antetitulo--claro">Sobre nosotros</p>
      <h2>COOPSAMWAS R.L.</h2>
      <p>Somos una cooperativa constituida en Bonanza, Región Autónoma de la Costa Caribe Norte de Nicaragua, dedicada a brindar servicios ambientales especializados para la gestión adecuada del agua, los residuos y la protección de la fauna.</p>
      <p>Integramos conocimiento técnico, identidad territorial y compromiso ambiental para ofrecer soluciones responsables a empresas, instituciones y comunidades.</p>
      <a class="btn btn--borde" href="/nosotros/">Conoce más</a>
    </div>
    {img("vivero-2026", "Personal de la cooperativa preparando camas de siembra en el vivero", clase="sobre__foto2", tamanos="(max-width: 900px) 50vw, 300px", alto=ALTO["vivero-2026"])}
  </div>
</section>
<section class="seccion">
  <div class="contenedor">
    <div class="seccion__cabeza">
      <p class="antetitulo">Trayectoria</p>
      <h2>Siete años de trabajo en el territorio</h2>
      <p>Constituida el 19 de febrero de 2019 por 11 socios fundadores. Este es el alcance de las operaciones que la cooperativa atiende actualmente.</p>
    </div>
    <ul class="cifras">
      <li class="cifra"><span class="cifra__num">2019</span><span class="cifra__que">año de constitución</span></li>
      <li class="cifra"><span class="cifra__num">11</span><span class="cifra__que">socios fundadores</span></li>
      {cifras}
    </ul>
    <p class="nota">Cifras de alcance reportadas por la cooperativa. <a href="/proyectos/#experiencia">Ver el detalle de operaciones</a>.</p>
  </div>
</section>
<section class="seccion seccion--crema">
  <div class="contenedor">
    <div class="seccion__cabeza seccion__cabeza--fila">
      <div>
        <p class="antetitulo">Proyectos</p>
        <h2>Proyectos vigentes</h2>
      </div>
      <a class="enlace-flecha" href="/proyectos/">Ver todos los proyectos {I["flecha"]}</a>
    </div>
    <div class="proyectos">{destacados}</div>
  </div>
</section>
{cta()}"""
    return pagina("", "Inicio",
                  "Cooperativa de servicios ambientales de Bonanza, RACCN, Nicaragua: tratamiento de aguas, gestión de residuos, manejo de fauna silvestre y educación ambiental.",
                  cuerpo, "")

# ---------- Quiénes somos ----------
def nosotros():
    valores = "".join(f'<li class="valor"><h3>{n}</h3><p>{t}</p></li>' for n, t in VALORES)
    principios = "".join(f"<li>{p}</li>" for p in PRINCIPIOS)
    objetivos = "".join(f"<li>{I['check']}{o}</li>" for o in OBJETIVOS)
    def iniciales(n):
        partes = [p for p in n.split() if p[0].isupper()]
        return partes[0][0] + partes[-1][0]
    equipo = "".join(
        f'<li class="miembro"><span class="miembro__ini" aria-hidden="true">{iniciales(n)}</span><div><p class="miembro__nombre">{n}</p><p class="miembro__area">{a}</p></div></li>'
        for n, a in EQUIPO)
    cuerpo = f"""{encabezado_pagina("Quiénes somos", "Una cooperativa nacida en Bonanza para cuidar el agua, los residuos y la fauna",
        "Somos la Cooperativa de Servicios Ambientales Wastuna, R.L. (COOPSAMWAS, R.L.), una organización de Bonanza, Región Autónoma de la Costa Caribe Norte (RACCN), Nicaragua, dedicada al saneamiento, la gestión de residuos, el tratamiento de aguas y la conservación ambiental.")}
<section class="seccion">
  <div class="contenedor dos-col">
    <div>
      <p class="antetitulo">Nuestra historia</p>
      <h2>Desde 2019 al servicio del territorio</h2>
      <p>La cooperativa fue constituida el <strong>19 de febrero de 2019</strong> mediante una asamblea celebrada en el auditorio de la Planta Ambiental Wastuna, con <strong>11 socios fundadores</strong>.</p>
      <p>Su propósito inicial fue contribuir al bienestar de la comunidad mediante servicios de salud, limpieza y mejoramiento ambiental. En 2026 cumple siete años de trayectoria desde su constitución.</p>
    </div>
    <img class="foto-redonda" src="/img/personal-cooperativa.webp" alt="Integrante de la cooperativa en el vivero" width="469" height="298" loading="lazy">
  </div>
</section>
<section class="seccion seccion--verde">
  <div class="contenedor mv">
    <div class="mv__caja">
      <p class="antetitulo antetitulo--claro">Misión</p>
      <p>Brindar soluciones ambientales confiables, eficientes y responsables en saneamiento, gestión de residuos, tratamiento de aguas, educación ambiental y recuperación del entorno, contribuyendo al manejo adecuado de los recursos naturales y al bienestar de comunidades, empresas e instituciones.</p>
    </div>
    <div class="mv__caja">
      <p class="antetitulo antetitulo--claro">Visión</p>
      <p>Ser una cooperativa referente en servicios ambientales en la Costa Caribe Norte, reconocida por su capacidad técnica, compromiso con el territorio, innovación en soluciones ambientales y aporte al desarrollo sostenible de la región.</p>
    </div>
  </div>
</section>
<section class="seccion">
  <div class="contenedor">
    <div class="seccion__cabeza">
      <p class="antetitulo">Valores</p>
      <h2>Lo que guía nuestro trabajo</h2>
    </div>
    <ul class="valores">{valores}</ul>
  </div>
</section>
<section class="seccion seccion--crema">
  <div class="contenedor dos-col dos-col--arriba">
    <div>
      <p class="antetitulo">Principios cooperativos</p>
      <h2>Una organización de sus asociados</h2>
      <p>Según sus estatutos, la cooperativa se orienta por estos principios:</p>
      <ul class="etiquetas">{principios}</ul>
    </div>
    <div>
      <p class="antetitulo">Objetivos</p>
      <h2>Hacia dónde vamos</h2>
      <ul class="lista-check">{objetivos}</ul>
    </div>
  </div>
</section>
<section class="seccion" id="equipo">
  <div class="contenedor">
    <div class="seccion__cabeza">
      <p class="antetitulo">Equipo</p>
      <h2>Responsables de la cooperativa</h2>
    </div>
    <div class="perfiles">
      <article class="perfil">
        {img("maycol-rios", "Maycol Ríos con chaleco de la cooperativa", tamanos="(max-width: 700px) 100vw, 300px", alto=ALTO["maycol-rios"])}
        <div class="perfil__texto">
          <h3>Maycol Ríos</h3>
          <p class="perfil__cargo">Fundador de COOPSAMWAS, R.L.</p>
          <p>Operaciones generales y contratos.</p>
          <p class="perfil__dato">Empírico con <strong>29 años de experiencia</strong> en servicios ambientales.</p>
        </div>
      </article>
      <article class="perfil">
        {img("jurgen-sinclair", "Jürgen Sinclair con casco y chaleco de la cooperativa", tamanos="(max-width: 700px) 100vw, 300px", alto=ALTO["jurgen-sinclair"])}
        <div class="perfil__texto">
          <h3>Jürgen Sinclair</h3>
          <p class="perfil__cargo">Ingeniero de Ecología</p>
          <p>Seguridad, salud ocupacional y medioambiente (HSE).</p>
          <p class="perfil__dato">Cofundador de la cooperativa y responsable de proyecto.</p>
        </div>
      </article>
    </div>
    <ul class="equipo">{equipo}</ul>
  </div>
</section>
<section class="seccion seccion--crema" id="cumplimiento">
  <div class="contenedor cumplimiento">
    <span class="cumplimiento__ico">{I["escudo"]}</span>
    <div>
      <p class="antetitulo">Cumplimiento</p>
      <h2>Operamos bajo los requerimientos aplicables</h2>
      <p>La cooperativa desarrolla sus operaciones atendiendo los requerimientos ambientales aplicables, en coordinación con el Ministerio del Ambiente y los Recursos Naturales (MARENA) y las autoridades competentes de la región, así como los permisos y requisitos operativos y de seguridad exigidos por {CLIENTE} para las actividades contratadas.</p>
    </div>
  </div>
</section>
{cta()}"""
    return pagina("nosotros/", "Quiénes somos",
                  "Historia, misión, visión, valores y equipo de COOPSAMWAS, R.L., cooperativa de servicios ambientales constituida en Bonanza en 2019.",
                  cuerpo, "nosotros/")

# ---------- Servicios ----------
def servicios():
    tarjetas = "".join(f"""<article class="servicio" id="{a}">
  <span class="servicio__ico">{I[ic]}</span>
  <h2>{t}</h2>
  <p>{d}</p>
  <p class="servicio__para"><strong>Para:</strong> {para}</p>
  <p class="servicio__aporte">{ap}</p>
  <a class="enlace-flecha" href="/contacto/?servicio={a}#cotizacion">Solicitar cotización {I["flecha"]}</a>
</article>""" for a, ic, t, d, para, ap in SERVICIOS)
    futuros = "".join(f'<li class="futuro"><span class="insignia">Por ejecutar</span><h3>{t}</h3><p>{d}</p></li>' for t, d in FUTUROS)
    cuerpo = f"""{encabezado_pagina("Servicios", "Soluciones ambientales para empresas, instituciones y comunidades",
        "Ocho líneas de servicio en saneamiento, gestión de residuos, tratamiento de aguas, fauna y educación ambiental.")}
<section class="seccion">
  <div class="contenedor">
    <div class="servicios">{tarjetas}</div>
  </div>
</section>
<section class="seccion seccion--crema" id="proximamente">
  <div class="contenedor">
    <div class="seccion__cabeza">
      <p class="antetitulo">Próximamente</p>
      <h2>Proyectos que la cooperativa planea ejecutar</h2>
      <p>Iniciativas comunicadas por la cooperativa como proyectos a ejecutar. Todavía no son servicios disponibles.</p>
    </div>
    <ul class="futuros">{futuros}</ul>
  </div>
</section>
{cta()}"""
    return pagina("servicios/", "Servicios",
                  "Tratamiento de aguas, gestión integral de residuos, aguas oleosas, baños portátiles, manejo de fauna, viveros y compost, educación ambiental y suministro de personal en Bonanza, RACCN.",
                  cuerpo, "servicios/")

# ---------- Proyectos ----------
def proyectos():
    tarjetas = "".join(tarjeta_proyecto(p) for p in PROYECTOS)
    cifras = "".join(
        f'<li class="exp"><span class="exp__num">{n}</span><div><p class="exp__que">{q}</p><p>{d}</p></div></li>'
        for n, q, d in CIFRAS)
    cuerpo = f"""{encabezado_pagina("Proyectos", "Nuestro trabajo en el territorio",
        "Proyectos vigentes de la cooperativa en Bonanza y el alcance de las operaciones que atiende actualmente.")}
<section class="seccion">
  <div class="contenedor">
    <div class="proyectos">{tarjetas}</div>
  </div>
</section>
<section class="seccion seccion--crema" id="experiencia">
  <div class="contenedor">
    <div class="seccion__cabeza">
      <p class="antetitulo">Experiencia operativa</p>
      <h2>Operaciones actuales</h2>
      <p>Servicios que la cooperativa presta a {CLIENTE} en Bonanza.</p>
    </div>
    <ul class="experiencia">{cifras}</ul>
    <p class="nota">Información operativa facilitada por la cooperativa. Las cifras describen el alcance reportado.</p>
  </div>
</section>
{cta()}
<dialog class="visor" aria-label="Foto ampliada">
  <form method="dialog"><button class="visor__cerrar" aria-label="Cerrar">×</button></form>
  <img alt="">
  <p class="visor__titulo"></p>
</dialog>"""
    return pagina("proyectos/", "Proyectos",
                  "Proyectos vigentes de COOPSAMWAS, R.L.: Paseo de Fauna Silvestre, Sendero de Fauna, Complejo Caja de Residuos, Trampa de Aguas Residuales, Vivero y Educación Ambiental.",
                  cuerpo, "proyectos/")

# ---------- Fauna y territorio ----------
def fauna_territorio():
    galeria = "".join(
        f'<figure><img src="/img/fauna-{a}.webp" alt="{n}" width="{w}" height="275" loading="lazy"><figcaption>{n}</figcaption></figure>'
        for (a, n), w in zip(FAUNA, [408, 315, 403, 407]))
    rel = "".join(tarjeta_proyecto(p) for p in PROYECTOS[:2])
    cuerpo = f"""{encabezado_pagina("Fauna y biodiversidad", "Protegemos la vida que habita nuestro territorio",
        "Trabajamos en el rescate, manejo y protección de la fauna silvestre, promoviendo la conservación de la biodiversidad y el respeto por los ecosistemas naturales.")}
<section class="seccion">
  <div class="contenedor">
    <div class="galeria">{galeria}</div>
  </div>
</section>
<section class="seccion seccion--crema">
  <div class="contenedor dos-col dos-col--arriba">
    <div>
      <p class="antetitulo">Manejo y conservación de fauna</p>
      <h2>Rescate, atención y reubicación</h2>
      <p>Realizamos rescate, atención veterinaria, traslado y reubicación de fauna silvestre para empresas, instituciones y organizaciones que requieren intervención o resguardo temporal, contribuyendo a la protección de la biodiversidad.</p>
      <a class="btn btn--verde" href="/contacto/?servicio=fauna#cotizacion">Solicitar el servicio</a>
    </div>
    <div class="proyectos proyectos--dos">{rel}</div>
  </div>
</section>
<section class="seccion seccion--verde" id="territorio">
  <div class="contenedor dos-col">
    <div>
      <p class="antetitulo antetitulo--claro">Territorio e identidad cultural</p>
      <h2>Nuestras raíces, nuestro compromiso</h2>
      <p>Nuestra identidad está vinculada con la riqueza natural y cultural del territorio Mayagna. Reconocemos el agua como fuente de vida y la conservación ambiental como una responsabilidad compartida con las generaciones presentes y futuras.</p>
    </div>
    {img("educacion-ambiental", "Actividad de educación ambiental con estudiantes", clase="foto-redonda", tamanos="(max-width: 900px) 100vw, 520px", alto=ALTO["educacion-ambiental"])}
  </div>
</section>
{cta()}
<dialog class="visor" aria-label="Foto ampliada">
  <form method="dialog"><button class="visor__cerrar" aria-label="Cerrar">×</button></form>
  <img alt="">
  <p class="visor__titulo"></p>
</dialog>"""
    return pagina("fauna-territorio/", "Fauna y territorio",
                  "Rescate, manejo y protección de fauna silvestre en Bonanza, y la identidad de la cooperativa con el territorio Mayagna.",
                  cuerpo, "fauna-territorio/")

# ---------- Contacto ----------
def contacto():
    opciones = "".join(f'<option value="{a}">{t}</option>' for a, _, t, *_ in SERVICIOS)
    cuerpo = f"""{encabezado_pagina("Contacto", "Construyamos juntos un futuro sostenible",
        "Contáctanos para conocer nuestros servicios ambientales, solicitar información o recibir atención especializada.")}
<section class="seccion">
  <div class="contenedor contacto">
    <div class="contacto__datos">
      <h2>Escríbenos o llámanos</h2>
      <ul class="datos">
        <li>{I["tel"]}<div><p class="datos__et">Teléfono y WhatsApp</p><a href="tel:+{WA}">{TEL}</a></div></li>
        <li>{I["correo"]}<div><p class="datos__et">Correo electrónico</p><a href="mailto:{CORREO}">{CORREO}</a></div></li>
        <li>{I["ubicacion"]}<div><p class="datos__et">Ubicación</p><p>Bonanza, RACCN, Nicaragua</p></div></li>
      </ul>
      <a class="btn btn--wa" href="https://wa.me/{WA}" target="_blank" rel="noopener">{I["whatsapp"]}Abrir WhatsApp</a>
    </div>
    <form class="formulario" id="cotizacion" novalidate>
      <h2>Solicitar cotización</h2>
      <p class="formulario__ayuda">Completa los datos y elige cómo enviarlos. Tu mensaje se abre listo en WhatsApp o en tu correo.</p>
      <label>Nombre<input name="nombre" autocomplete="name" required></label>
      <label><span>Empresa, institución o comunidad <span class="opcional">(opcional)</span></span><input name="empresa" autocomplete="organization"></label>
      <label><span>Teléfono <span class="opcional">(opcional)</span></span><input name="telefono" type="tel" autocomplete="tel"></label>
      <label>Servicio de interés<select name="servicio"><option value="">Elige un servicio</option>{opciones}<option value="otro">Otro / no estoy seguro</option></select></label>
      <label>Mensaje<textarea name="mensaje" rows="5" required placeholder="Cuéntanos qué necesitas, dónde y para cuándo."></textarea></label>
      <p class="formulario__error" role="alert" hidden>Escribe tu nombre y tu mensaje.</p>
      <div class="formulario__botones">
        <button class="btn btn--wa" type="submit" name="via" value="wa">{I["whatsapp"]}Enviar por WhatsApp</button>
        <button class="btn btn--borde-verde" type="submit" name="via" value="correo">{I["correo"]}Enviar por correo</button>
      </div>
    </form>
  </div>
</section>"""
    return pagina("contacto/", "Contacto",
                  f"Teléfono y WhatsApp {TEL}, correo {CORREO}. Solicita una cotización de servicios ambientales en Bonanza, RACCN.",
                  cuerpo, "contacto/")

def error404():
    cuerpo = f"""<section class="portadilla portadilla--404">
  <div class="contenedor">
    <p class="antetitulo">Error 404</p>
    <h1>No encontramos esta página</h1>
    <p class="portadilla__texto">Puede que el enlace haya cambiado. Vuelve al inicio o revisa nuestros servicios.</p>
    <div class="botones"><a class="btn btn--blanco" href="/">Ir al inicio</a><a class="btn btn--borde" href="/servicios/">Ver servicios</a></div>
  </div>
</section>"""
    return pagina("404", "Página no encontrada", "Página no encontrada.", cuerpo, None).replace(
        '<meta name="description"', '<meta name="robots" content="noindex">\n<meta name="description"')

def escribir(ruta, contenido):
    p = os.path.join(DEST, ruta)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(contenido)

escribir("index.html", inicio())
escribir("nosotros/index.html", nosotros())
escribir("servicios/index.html", servicios())
escribir("proyectos/index.html", proyectos())
escribir("fauna-territorio/index.html", fauna_territorio())
escribir("contacto/index.html", contacto())
escribir("404.html", error404())
rutas = [""] + [r for r, _ in NAV[1:]] + ["contacto/"]
escribir("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
         + "".join(f"  <url><loc>{SITIO}/{r}</loc></url>\n" for r in rutas) + "</urlset>\n")
escribir("robots.txt", f"User-agent: *\nAllow: /\nSitemap: {SITIO}/sitemap.xml\n")
print("ok")

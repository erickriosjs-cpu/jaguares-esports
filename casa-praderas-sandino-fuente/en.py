import re, json
T = {
"Libre de anotaciones, cargas y gravámenes (certificado registral del 10-jul-2026), lista para traspaso inmediato":"Free of annotations, encumbrances and liens (property registry certificate of Jul 10, 2026), ready for immediate transfer",
"Impuestos municipales":"Municipal taxes",
"Solvente en el IBI; solvencia municipal vigente al 31-dic-2026":"Property tax (IBI) paid up; municipal tax clearance valid through Dec 31, 2026",
"¿Está al día con los impuestos municipales?":"Are the municipal taxes up to date?",
"Sí. La Alcaldía de Ciudad Sandino emitió en julio de 2026 la solvencia municipal del Impuesto de Bienes Inmuebles (IBI),":"Yes. In July 2026 the Ciudad Sandino municipality issued the property tax (IBI) clearance certificate,",
"vigente hasta el 31 de diciembre de 2026":"valid through December 31, 2026",
". Ya está pagado el IBI 2025 y las tasas de recolección de basura y limpieza de calles de enero a diciembre de 2026.":". The 2025 property tax and the garbage collection and street cleaning fees for January to December 2026 are already paid.",
"La casa cuenta con escritura pública y con plano topográfico de desmembración aprobado por Catastro. El certificado registral emitido el 10 de julio de 2026 indica que la propiedad está":"The house has a public deed and a subdivision survey plan approved by the Cadastre. The property registry certificate issued on July 10, 2026 states that the property is",
"libre de anotaciones, cargas y gravámenes":"free of annotations, encumbrances and liens",
"y sin presentaciones pendientes en el Registro. Está lista para traspaso inmediato. Puedes solicitar los documentos por WhatsApp antes de tu visita.":"with no pending filings at the Registry. It is ready for immediate transfer. You can request the documents on WhatsApp before your visit.",
"Sí, en la esquina, cercado por el muro perimetral":"Yes, at the corner, enclosed by the perimeter wall",
"Incluye terreno adicional":"Includes additional land",
"Porche, sala, comedor, cocina, 3 dormitorios y 1 baño, más patio y terreno adicional":"Porch, living room, dining room, kitchen, 3 bedrooms and 1 bathroom, plus yard and additional land",
"TERRENO":"ADDITIONAL", "ADICIONAL":"LAND",
"Casa esquinera en venta · Praderas de Sandino, Quinta Etapa":"Corner house for sale · Praderas de Sandino, Managua, Nicaragua",
"Casa esquinera modelo Segovia con terreno adicional en Residencial Praderas de Sandino, Quinta Etapa. Precio US$ 78,000. 229.41 m² de terreno, 3 habitaciones, garaje para 2 vehículos. Libre de gravamen.":"Segovia-model corner house with additional land in Residencial Praderas de Sandino, 5th Stage, Ciudad Sandino, Nicaragua. Price US$ 78,000. 229.41 m² lot, 3 bedrooms, 2-car garage. Free of liens.",
"Casa esquinera en venta · Praderas de Sandino":"Corner house for sale · Praderas de Sandino, Nicaragua",
"US$ 78,000 · Modelo Segovia con terreno adicional · 229.41 m² · 3 habitaciones · garaje para 2 vehículos · libre de gravamen.":"US$ 78,000 · Segovia model with additional land · 229.41 m² · 3 bedrooms · 2-car garage · free of liens.",
"es_NI":"en_US","Saltar al contenido":"Skip to content","Supermercado Servegsa":"Servegsa Supermarket","Compras · Supermercado libre de impuestos":"Shopping · Tax-free supermarket","Parque central de Praderas de Sandino":"Praderas de Sandino central park","Dentro del residencial · Juegos infantiles y ejercicio":"Inside the community · Playground and exercise area","Distancias aproximadas desde la casa según el avalúo de la propiedad. Toca \"Ver ruta\" para abrir el camino en Google Maps.":"Approximate distances from the house according to the property appraisal. Tap \"Directions\" to open the route in Google Maps.","Centro comercial con supermercado en el km 10 de la Carretera Nueva a León, 1 km al oeste de la intersección de la Cuesta El Plomo.":"Shopping center with a supermarket at km 10 of the New Highway to León, 1 km west of the Cuesta El Plomo intersection.","Colegio Fidel Castro":"Fidel Castro School","Supermercado de Plaza Calli en la Carretera Nueva a León":"Plaza Calli supermarket on the New Highway to León","Centro educativo cercano al residencial.":"School near the community.","Ver en Google Maps":"View on Google Maps","Casa 2G-6":"House 2G-6","__inicio_no_usado__":"Home","Abrir menú":"Open menu",
"Ficha":"Details","Plano":"Floor plan","Espacios":"Spaces","Galería":"Gallery","Residencial":"Community","Ubicación":"Location","Cercanías":"Nearby","Preguntas":"FAQ","Agendar visita":"Book a visit",
"Fachada de la casa esquinera con jardín frontal":"Façade of the corner house with front garden","Esquina de la casa con portón vehicular":"Corner of the house with vehicle gate","Sala principal":"Living room","Terreno adicional en la parte trasera":"Additional land at the back","Entrada peatonal con verja":"Pedestrian entrance with railing",
"En venta · Modelo Segovia":"For sale · Segovia model","Casa esquinera con terreno adicional":"Corner house with additional land","Residencial Praderas de Sandino · Quinta Etapa":"Residencial Praderas de Sandino · 5th Stage · Nicaragua","Precio":"Price",
"m² de terreno":"m² lot","habitaciones":"bedrooms","Garaje para":"Garage for","vehículos":"cars","Ver las 64 fotos":"See all 64 photos","Libre de gravamen":"Free of liens",
"Ficha general del inmueble":"Property overview","Datos clave y estado legal":"Key facts and legal status","Modelo":"Model","Casa":"House","Tipo":"Type","Garaje":"Garage","Capacidad para 2 vehículos":"Room for 2 cars","Área construida":"Built area",
"62.83 m² (casa) + 5.06 m² (lavandería)":"62.83 m² (house) + 5.06 m² (laundry room)","Estado legal":"Legal status","Propiedad libre de gravamen, lista para traspaso inmediato":"Free of liens, ready for immediate transfer",
"Intersección de La Cuesta El Plomo, 500 metros al oeste y 9 cuadras abajo, Residencial Praderas de Sandino, Quinta Etapa":"From the La Cuesta El Plomo intersection, 500 m west and 9 blocks down, Residencial Praderas de Sandino, 5th Stage, Ciudad Sandino, Managua",
"Plano del lote 2G-6":"Lot 2G-6 survey plan","Lote esquinero de 229.41 metros cuadrados entre Avenida No 8 y Calle No 10, colindante con los lotes 2G-4, 2G-5 y 2G-7.":"229.41 m² corner lot between Avenida No 8 and Calle No 10, bordering lots 2G-4, 2G-5 and 2G-7.",
"Línea 494-497: 10.00 m":"Line 494-497: 10.00 m","Línea 497-502: 11.29 m":"Line 497-502: 11.29 m","Línea 502-503: 18.23 m":"Line 502-503: 18.23 m","Línea 503-504: 1.79 m":"Line 503-504: 1.79 m","Línea 504-505: 8.35 m":"Line 504-505: 8.35 m","Línea 505-494: 15.00 m":"Line 505-494: 15.00 m",
"andén 2.00":"sidewalk 2.00","Toca un lindero del plano o una fila del derrotero para resaltarlo.":"Tap a boundary on the plan or a row of the table to highlight it.",
"Unidad de medida":"Unit","Metros²":"Meters²","Varas²":"Varas²","Equivale a":"Equals","325.39 varas cuadradas":"325.39 square varas (local unit)",
"Derrotero del lote":"Lot boundaries","Línea":"Line","Rumbo":"Bearing","Distancia":"Distance","Colinda con":"Borders","Este":"Easting","Norte":"Northing",
"Lote 2G-4":"Lot 2G-4","Lote 2G-5":"Lot 2G-5","Curva R = 2.00 m":"Curve R = 2.00 m","Esquina":"Corner","Lote 2G-7":"Lot 2G-7","Mostrar coordenadas":"Show coordinates",
"Frentes":"Street frontage","Calle No 10 (18.23 m) y Avenida No 8 (8.35 m), con andén de 2.00 m y calzada de 6.00 m":"Calle No 10 (18.23 m) and Avenida No 8 (8.35 m), with 2.00 m sidewalk and 6.00 m roadway",
"Coordenadas":"Coordinates","WGS 84, UTM zona 16N":"WGS 84, UTM zone 16N","Escala del plano":"Plan scale","Objeto":"Purpose","Desmembración, plano topográfico \"Urbanización Praderas de Sandino\"":"Lot subdivision, \"Urbanización Praderas de Sandino\" survey",
"De la intersección de la Cuesta El Plomo 600 m al oeste, Ciudad Sandino, Managua":"600 m west of the Cuesta El Plomo intersection, Ciudad Sandino, Managua","Fecha":"Date",
"Plano de distribución":"Floor plan","Así está distribuida la casa":"How the house is laid out","Toca cada ambiente del plano para ver sus medidas aproximadas y sus fotos.":"Tap each room on the plan to see its approximate size and photos.",
"Plano de distribución de la casa":"House floor plan","Casa de una planta con porche, sala y comedor, cocina, pasillo, tres dormitorios y un baño; patio, terreno adicional en la esquina, lavandería al fondo y garaje con huellas vehiculares.":"Single-story house with porch, living and dining room, kitchen, hallway, three bedrooms and one bathroom; yard, additional land at the corner, laundry room at the back and garage with driveway strips.",
"PATIO":"YARD","GARAJE":"GARAGE","Sala y comedor":"Living and dining room","Sala-comedor":"Living-dining","Cocina (pantry)":"Kitchen (pantry)","Cocina":"Kitchen","Pasillo":"Hallway",
"Dormitorio 1":"Bedroom 1","Dorm. 1":"Bed 1","Baño":"Bath","Dormitorio 2":"Bedroom 2","Dorm. 2":"Bed 2","Dormitorio 3":"Bedroom 3","Dorm. 3":"Bed 3","Porche":"Porch","Lavandería":"Laundry room","Lavado":"Laundry",
"Embaldosado de entrada":"Entrance paving","Embaldosado y huellas":"Paving and driveway","Acceso peatonal":"Pedestrian access","Acceso vehicular":"Vehicle access",
"Ambientes de la casa":"Rooms","Embaldosado":"Paving","Huellas vehiculares":"Driveway strips","Accesos por Avenida No 8":"Access from Avenida No 8",
"área construida de la casa":"built area of the house","lavandería independiente":"separate laundry room","Ambientes":"Rooms",
"Paredes":"Walls","Panel estructurado (covintec) sobre estructura metálica":"Structural panels (Covintec) on a steel frame","Techo":"Roof","Lámina troquelada sobre perlines metálicos":"Corrugated metal sheets on steel purlins","Cielo raso":"Ceiling","Plycem texturizado":"Textured Plycem boards","Piso":"Floor","Cerámica":"Ceramic tile",
"Ventanas y puertas":"Windows and doors","Ventanas corredizas de aluminio y vidrio; puertas de fibrán":"Sliding aluminum-and-glass windows; fiberboard doors","Muros":"Perimeter walls","Muro propio de bloque al frente, norte y sur (2.85 m de alto) con verjas metálicas y portones corredizos":"Own block walls on the front, north and south sides (2.85 m high) with metal railings and sliding gates",
"Plano redibujado a partir del levantamiento físico del avalúo (enero de 2026). Las medidas de cada ambiente son aproximadas.":"Plan redrawn from the physical survey in the January 2026 appraisal. Room sizes are approximate.",
"Distribución":"Layout","Recorre la casa por espacios":"Explore the house space by space","Toca cada ambiente para ver sus fotos y lo que incluye.":"Tap each space to see its photos and features.","Espacios de la casa":"Spaces of the house",
"Interior":"Interior","Exterior y seguridad":"Exterior and security","Terreno adicional":"Additional land","Dos tomacorrientes.":"Two outlets.","Cocina tipo pantry":"Pantry-style kitchen","Espacio de cocina integrado.":"Integrated kitchen area.",
"Habitación principal con aire acondicionado":"Main bedroom with air conditioning","3 habitaciones":"3 bedrooms","Habitación principal con aire acondicionado. Cada habitación con 2 tomacorrientes.":"Main bedroom with air conditioning. Each bedroom has 2 outlets.",
"Baño completo":"Full bathroom","División corrediza, área de ducha independiente, inodoro y lavamanos.":"Sliding shower door, separate shower area, toilet and sink.","Área de lavado":"Laundry area","Independiente, equipada con lavandero.":"Separate, with a washbasin.",
"Pasillo interior con cielo raso":"Interior hallway with ceiling","En toda la vivienda.":"Throughout the house.","Portón vehicular":"Vehicle gate","Garaje para 2 vehículos":"2-car garage","Portón vehicular con área prevista para instalar motor eléctrico.":"Vehicle gate prepared for an electric motor.",
"Accesos independientes":"Separate entrances","Acceso vehicular y acceso peatonal principal por separado.":"Separate vehicle and main pedestrian entrances.","Muro perimetral":"Perimeter wall","Muro perimetral completo":"Full perimeter wall","Vecinal y frontal.":"Along the neighbors and the front.",
"Entrada principal":"Main entrance","Seguridad integrada":"Built-in security","Sistema de seguridad integrado y timbre instalado.":"Integrated security system and doorbell installed.","Fachada iluminada":"Lit façade","Iluminación y energía":"Lighting and power","4 luces principales frontales y 4 tomacorrientes exteriores.":"4 main front lights and 4 outdoor outlets.",
"Jardín exterior":"Outdoor garden","Áreas verdes al frente y al costado de la casa.":"Green areas at the front and side of the house.","Desliza para comparar dos vistas del terreno":"Slide to compare two views of the land","Terreno adicional visto desde la casa":"Additional land seen from the house","Parte trasera de la casa vista desde el terreno":"Back of the house seen from the land","Deslizar entre las dos vistas":"Slide between the two views",
"Terreno adicional y condición esquinera":"Additional land and corner location","La casa está en esquina y suma un terreno adicional cercado por el muro perimetral, con espacio libre para patio, jardín o futuras ampliaciones.":"The house sits on a corner and includes additional land enclosed by the perimeter wall, with open space for a yard, garden or future expansion.",
"229.41 m² de terreno (325.39 varas²)":"229.41 m² lot (325.39 varas²)","Muro perimetral vecinal y frontal":"Perimeter wall along neighbors and front","Dos frentes a calle pavimentada":"Two frontages on paved streets","Ver fotos del terreno":"See photos of the land",
"Todas las fotos de la propiedad":"All photos of the property","Filtrar fotos":"Filter photos","Amenidades del residencial":"Community amenities","Infraestructura, áreas comunes y entorno seguro":"Infrastructure, common areas and a safe setting",
"Praderas de Sandino, en su Quinta Etapa, ofrece un conjunto de amenidades que elevan la calidad del entorno y fortalecen el valor de la propiedad a largo plazo.":"Praderas de Sandino, 5th Stage, offers amenities that raise the quality of the neighborhood and strengthen the property's long-term value.",
"Garita de control de acceso del residencial":"Community access-control gatehouse","Garita de control de acceso":"Access-control gatehouse","Parque principal del residencial":"Main community park","Parque principal":"Main park","Calles pavimentadas del residencial":"Paved community streets","Calles pavimentadas":"Paved streets",
"Seguridad":"Security","Dos salidas independientes, cada una con garita de control de acceso":"Two separate exits, each with an access-control gatehouse","Seguridad residencial permanente":"24/7 community security","Alumbrado público":"Street lighting",
"Áreas comunes":"Common areas","Parque principal con áreas de juegos infantiles":"Main park with children's playground","Espacios para ejercicio al aire libre":"Outdoor exercise areas","Calles totalmente pavimentadas":"Fully paved streets","Andenes peatonales":"Sidewalks",
"Agua y drenaje":"Water and drainage","Tanque y pozo propio de agua potable":"Community-owned water tank and well","Planta de tratamiento de aguas residuales":"Wastewater treatment plant","Drenaje pluvial eficiente que garantiza cero inundaciones":"Efficient storm drainage that prevents flooding",
"Servicios":"Utilities","Energía residencial 220V":"220V residential power","Cable y telecomunicaciones (Claro y Tigo)":"Cable TV and telecom (Claro and Tigo)","Recolección de basura municipal":"Municipal garbage collection","Sistema constructivo antisísmico":"Earthquake-resistant construction",
"Cómo llegar":"How to get there","Intersección de La Cuesta El Plomo, 500 metros al oeste y 9 cuadras abajo, Residencial Praderas de Sandino, Quinta Etapa. Casa No. 2G-6.":"From the La Cuesta El Plomo intersection, 500 m west and 9 blocks down, Residencial Praderas de Sandino, 5th Stage, Ciudad Sandino, Managua, Nicaragua. House No. 2G-6.",
"Abrir en Google Maps":"Open in Google Maps","Coordenadas: 12.15657, -86.34323":"Coordinates: 12.15657, -86.34323","Ubicación de la casa 2G-6 en Google Maps":"Location of house 2G-6 on Google Maps",
"Todo lo que tienes cerca":"Everything nearby",
"· Educación":"· School","Ver ruta":"Directions","Bomberos de Ciudad Sandino":"Ciudad Sandino Fire Station","· Emergencias":"· Emergency","Policía, Distrito 10":"Police, District 10","· Seguridad":"· Security","Hospital de Ciudad Sandino":"Ciudad Sandino Hospital","· Salud":"· Health","Parque de Ciudad Sandino, Zona 8":"Ciudad Sandino Park, Zone 8","· Recreación":"· Recreation",
"Carretera Nueva a León":"New Highway to León","Acceso principal por calle pavimentada desde la intersección de la Cuesta El Plomo":"Main access by paved road from the Cuesta El Plomo intersection",
"Documentación":"Documents","Descarga el avalúo de la propiedad":"Download the property appraisal",
"Avalúo elaborado por el Ing. Guillermo García Sarria (NIPEV-018) en enero de 2026: metodología, características de la zona, descripción del terreno y la construcción, fotografías, vista aérea y plano de levantamiento.":"Appraisal by Eng. Guillermo García Sarria (NIPEV-018), January 2026, in Spanish: methodology, neighborhood, land and construction description, photos, aerial view and survey plan.",
"Preguntas frecuentes":"Frequently asked questions","Lo que más nos preguntan":"What buyers ask most","¿Cuál es el precio y cómo es la forma de pago?":"What is the price and how can I pay?","El precio es":"The price is",
". El avalúo de enero de 2026 estima un valor de mercado de US$ 90,295.86. Escríbenos por WhatsApp para conversar la forma de pago.":". The January 2026 appraisal estimates a market value of US$ 90,295.86. Message us on WhatsApp to discuss payment.",
"¿La casa tiene escritura y está libre de gravamen?":"Does the house have a title deed and is it free of liens?",
"La casa cuenta con escritura pública y con plano topográfico de desmembración aprobado por Catastro. Según la oferta, la propiedad está libre de gravamen y lista para traspaso inmediato. Puedes solicitar los documentos por WhatsApp antes de tu visita.":"The house has a public title deed and a subdivision survey approved by the Cadastre office. According to the listing, the property is free of liens and ready for immediate transfer. You can request the documents on WhatsApp before your visit.",
"¿Qué servicios básicos tiene?":"Which utilities are available?","Agua potable de tanque y pozo propio del residencial":"Drinking water from the community's own tank and well","Alcantarillado sanitario, planta de tratamiento y drenaje pluvial":"Sewer, treatment plant and storm drainage","Energía eléctrica residencial de 220V y alumbrado público":"220V residential power and street lighting","Internet, telefonía y cable (Claro y Tigo)":"Internet, phone and cable TV (Claro and Tigo)",
"¿Cuánto mide el terreno y la construcción?":"How big are the lot and the house?","El terreno mide":"The lot measures","(325.39 varas²) según escritura. La casa tiene":"(325.39 varas²) according to the deed. The house has","construidos, más una lavandería independiente de 5.06 m². Mira el":"of built area, plus a separate 5.06 m² laundry room. See the","plano del lote":"lot plan","y el":"and the","plano de distribución":"floor plan",
"¿Hay un avalúo de la propiedad?":"Is there an appraisal?","Sí. El avalúo lo elaboró el Ing. Guillermo García Sarria (NIPEV-018) en enero de 2026. Puedes":"Yes. It was prepared by Eng. Guillermo García Sarria (NIPEV-018) in January 2026. You can","descargarlo aquí":"download it here",
"¿Qué tan segura es la zona?":"How safe is the area?","El residencial tiene dos salidas independientes, cada una con garita de control de acceso, y seguridad permanente. La casa tiene muro perimetral completo, portón vehicular, sistema de seguridad integrado y timbre.":"The community has two separate exits, each with an access-control gatehouse, and 24/7 security. The house has a full perimeter wall, vehicle gate, integrated security system and doorbell.",
"¿Cómo agendo una visita?":"How do I book a visit?","Llena el":"Fill in the","formulario de visita":"visit form","con el día y la hora que prefieras. Tu solicitud llega por WhatsApp y te confirmamos la cita por ese medio. También puedes pedir una videollamada.":"with your preferred day and time. Your request arrives on WhatsApp and we confirm the appointment there. You can also ask for a video call tour.",
"Agenda tu visita":"Book your visit","Conoce la casa en persona":"See the house in person","Elige el día y la hora que te convengan. Tu solicitud llega por WhatsApp y te confirmamos la cita por ese medio.":"Choose the day and time that suit you. Your request arrives on WhatsApp and we confirm the appointment there.",
"Tus datos":"Your details","Nombre completo *":"Full name *","Ej. María López":"e.g. Maria Lopez","Teléfono o WhatsApp *":"Phone or WhatsApp *","Ej. 8888 8888":"e.g. +1 555 123 4567","Correo electrónico (opcional)":"Email (optional)","tucorreo@ejemplo.com":"you@example.com",
"Fecha y hora":"Date and time","Día preferido *":"Preferred day *","Hora preferida *":"Preferred time (Nicaragua) *","Elige una hora":"Choose a time","Mañana":"Morning","Tarde":"Afternoon",
"8:00 a. m.":"8:00 a.m.","9:00 a. m.":"9:00 a.m.","10:00 a. m.":"10:00 a.m.","11:00 a. m.":"11:00 a.m.","1:00 p. m.":"1:00 p.m.","2:00 p. m.":"2:00 p.m.","3:00 p. m.":"3:00 p.m.","4:00 p. m.":"4:00 p.m.","5:00 p. m.":"5:00 p.m.",
"Modalidad":"Visit type","Visita presencial":"In-person visit","Recorrido por la casa y el terreno":"Tour of the house and land","Videollamada":"Video call","Recorrido en vivo por WhatsApp":"Live tour over WhatsApp",
"Tu interés":"Your plans","Personas que asistirán":"Number of people","5 o más":"5 or more","¿Cómo piensas comprar?":"How do you plan to buy?","De contado":"Cash","Con financiamiento bancario":"Bank financing","Aún no lo sé":"Not sure yet",
"Comentarios o preguntas (opcional)":"Comments or questions (optional)","Cuéntanos qué te gustaría ver o saber":"Tell us what you would like to see or know","Solicitar cita por WhatsApp":"Request visit on WhatsApp","Agregar a mi calendario":"Add to my calendar",
"Al enviar se abre WhatsApp con tu solicitud lista. No guardamos tus datos en esta página.":"Sending opens WhatsApp with your request ready. This page does not store your data.","Resumen de tu cita":"Your appointment","¡Solicitud lista!":"Request ready!","Envía el mensaje en WhatsApp y te confirmaremos la cita.":"Send the message on WhatsApp and we will confirm your visit.",
"· Praderas de Sandino, Quinta Etapa":"· Praderas de Sandino, 5th Stage","Visitas con cita previa. La fecha y la hora que elijas son tu preferencia; te confirmamos la disponibilidad por WhatsApp.":"Visits by appointment. The date and time you choose are a preference; we confirm availability on WhatsApp.",
"Comparte":"Share","¿Conoces a alguien que busca casa?":"Know someone looking for a home?","Comparte esta página. Al pegar el enlace se ve la foto de la casa con el precio.":"Share this page. When you paste the link, a photo of the house with the price appears.",
"Copiar enlace":"Copy link","Más opciones…":"More options…","Código QR que lleva a esta página":"QR code linking to this page","Escanea para ver la casa":"Scan to see the house","Imprimir rótulo \"Se vende\"":"Print the \"For sale\" sign","Descargar el código QR (PNG)":"Download the QR code (PNG)",
"Casa esquinera No. 2G-6 · Residencial Praderas de Sandino, Quinta Etapa":"Corner house No. 2G-6 · Residencial Praderas de Sandino, 5th Stage, Ciudad Sandino, Nicaragua",
"Fotos de la propiedad. Plano redibujado del plano topográfico de desmembración del lote 2G-6.":"Photos of the property. Lot plan redrawn from the official subdivision survey of lot 2G-6.",
"Escribir por WhatsApp al 8720-1455":"Message +505 8720-1455 on WhatsApp","Visor de fotos":"Photo viewer","Cerrar":"Close","Foto anterior":"Previous photo","Foto siguiente":"Next photo",
}
ATTR=('alt','aria-label','placeholder','title','content','label','data-txt')
def run(src,dst):
    s=open(src).read()
    usados=set()
    def tx(m):
        pre,txt,post=m.group(1),m.group(2),m.group(3)
        k=txt.strip()
        if k in T:
            usados.add(k); return pre+txt.replace(k,T[k])+post
        return m.group(0)
    head,body=s.split('<body>',1)
    def proc(part):
        part=re.sub(r'(>)([^<]+)(<)',tx,part)
        def at(m):
            k=m.group(3)
            if k in T: usados.add(k); return f'{m.group(1)}{m.group(2)}="{T[k]}"'
            return m.group(0)
        part=re.sub(r'(\s)('+'|'.join(ATTR)+r')="([^"]*)"',at,part)
        return part
    s=proc(head)+'<body>'+proc(body)
    U='https://casa-praderas-sandino.pages.dev'
    for a,b in [('<html lang="es">','<html lang="en">'),
        (f'<meta property="og:url" content="{U}/">',f'<meta property="og:url" content="{U}/en/">'),
        (f'<link rel="canonical" href="{U}/">',f'<link rel="canonical" href="{U}/en/">'),
        (f'{U}/img/og.jpg',f'{U}/img/og-en.jpg'),
        ('<a href="/en/" class="idioma" lang="en" hreflang="en">EN</a>','<a href="/" class="idioma" lang="es" hreflang="es">ES</a>'),
        ('src="/img/qr.svg" alt','src="/img/qr-en.svg" alt'),('href="/img/qr.png" download="qr-casa-2G-6.png"','href="/img/qr-en.png" download="qr-house-2G-6.png"'),
        ('href="/rotulo/"','href="/en/sign/"'),
        ('text=Hola%2C%20me%20interesa%20la%20casa%202G-6%20en%20Praderas%20de%20Sandino.','text=Hello%2C%20I%27m%20interested%20in%20house%202G-6%20in%20Praderas%20de%20Sandino.'),
        ('>WhatsApp 8720-1455<','>WhatsApp +505 8720-1455<'),
        ('ses-419!2sni','sen!2sni'),
        ]:
        n=s.count(a); assert n, a
        s=s.replace(a,b)
    open(dst,'w').write(s)
    faltan=[k for k in T if k not in usados]
    return faltan
if __name__=='__main__':
    import sys
    print('sin usar:',run(sys.argv[1],sys.argv[2]))

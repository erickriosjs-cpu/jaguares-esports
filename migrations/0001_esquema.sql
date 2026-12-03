-- Jaguares E-Sports · esquema de la base D1

CREATE TABLE configuracion (
  clave TEXT PRIMARY KEY,
  valor TEXT NOT NULL            -- JSON
);

CREATE TABLE semestres (
  id INTEGER PRIMARY KEY,
  nombre TEXT NOT NULL,          -- "II semestre 2026"
  inicio TEXT NOT NULL,          -- ISO fecha
  fin TEXT NOT NULL,
  abierto INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE divisiones (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  nombre TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('competitiva','grupo')),
  descripcion TEXT,
  discord_url TEXT,
  whatsapp_url TEXT,
  activa INTEGER NOT NULL DEFAULT 1,
  orden INTEGER DEFAULT 0
);

CREATE TABLE miembros (
  id INTEGER PRIMARY KEY,
  tipo TEXT NOT NULL CHECK (tipo IN ('uam','externo')),
  nombre TEXT NOT NULL,
  gamertag TEXT NOT NULL,
  cif TEXT UNIQUE,
  cedula_cif TEXT,               -- cédula cifrada (AES-GCM)
  email TEXT UNIQUE NOT NULL,
  telefono_cif TEXT,             -- teléfono cifrado (AES-GCM)
  carrera TEXT,
  edad INTEGER,
  sexo TEXT,
  categoria TEXT NOT NULL DEFAULT 'casual' CHECK (categoria IN ('casual','amateur','tier2','tier1')),
  discord TEXT,
  fecha_ingreso TEXT NOT NULL,
  baja_fecha TEXT,
  baja_motivo TEXT,
  fotos_autorizadas INTEGER NOT NULL DEFAULT 0,
  consentimiento_at TEXT NOT NULL,
  anonimizado INTEGER NOT NULL DEFAULT 0,
  creado_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE miembro_division (
  miembro_id INTEGER NOT NULL REFERENCES miembros(id),
  division_id INTEGER NOT NULL REFERENCES divisiones(id),
  desde TEXT NOT NULL,
  PRIMARY KEY (miembro_id, division_id)
);

-- Cuentas con acceso. El rol se asigna al cargo; Logística lo cambia.
CREATE TABLE usuarios (
  id INTEGER PRIMARY KEY,
  miembro_id INTEGER REFERENCES miembros(id),
  email TEXT UNIQUE NOT NULL,
  pass_hash TEXT,                -- solo externos y cuentas de staff sin Google
  rol TEXT NOT NULL DEFAULT 'miembro' CHECK (rol IN ('miembro','capitan','directiva','logistica')),
  cargo TEXT,                    -- "Capitán", "Co-capitán", "Vicecapitán", "Presidencia"…
  division_id INTEGER REFERENCES divisiones(id),  -- división del capitán
  email_verificado INTEGER NOT NULL DEFAULT 0,
  totp_secreto TEXT,
  intentos_fallidos INTEGER NOT NULL DEFAULT 0,
  bloqueado_hasta TEXT,
  activo INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE sesiones (
  token TEXT PRIMARY KEY,        -- hash SHA-256 del token de la cookie
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
  creada_at TEXT NOT NULL,
  ultima_actividad TEXT NOT NULL,
  totp_ok INTEGER NOT NULL DEFAULT 0,
  totp_pendiente TEXT,
  demo INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE actividades (
  id INTEGER PRIMARY KEY,
  division_id INTEGER NOT NULL REFERENCES divisiones(id),
  semestre_id INTEGER NOT NULL REFERENCES semestres(id),
  tipo TEXT NOT NULL CHECK (tipo IN ('discord','presencial','evento','torneo')),
  titulo TEXT NOT NULL,
  fecha TEXT NOT NULL,
  lugar TEXT,
  codigo TEXT,
  codigo_vence TEXT,
  cerrada INTEGER NOT NULL DEFAULT 0,
  creada_por INTEGER REFERENCES usuarios(id)
);
CREATE INDEX idx_act_div ON actividades(division_id, fecha);

CREATE TABLE asistencia (
  actividad_id INTEGER NOT NULL REFERENCES actividades(id),
  miembro_id INTEGER NOT NULL REFERENCES miembros(id),
  via TEXT NOT NULL DEFAULT 'lista' CHECK (via IN ('lista','codigo')),
  registrada_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (actividad_id, miembro_id)
);
CREATE INDEX idx_asis_miembro ON asistencia(miembro_id);

-- Bandeja de seguimiento y reactivación (M5)
CREATE TABLE seguimientos (
  id INTEGER PRIMARY KEY,
  miembro_id INTEGER NOT NULL REFERENCES miembros(id),
  division_id INTEGER NOT NULL REFERENCES divisiones(id),
  detectado_at TEXT NOT NULL,    -- cuando pasó a Inactivo
  contactado_at TEXT,
  canal TEXT,
  respuesta TEXT,
  motivo TEXT,
  volvio INTEGER,                -- null = sin saber, 1 = volvió, 0 = no volvió
  volvio_at TEXT,
  notas TEXT,
  registrado_por INTEGER REFERENCES usuarios(id)
);

-- Bienvenida e inducción
CREATE TABLE bienvenida (
  miembro_id INTEGER PRIMARY KEY REFERENCES miembros(id),
  m1_at TEXT,
  presentacion INTEGER NOT NULL DEFAULT 0,
  companero_id INTEGER REFERENCES miembros(id),
  primera_sesion INTEGER NOT NULL DEFAULT 0,
  segunda_sesion INTEGER NOT NULL DEFAULT 0,
  induccion_completa INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE plantillas (
  codigo TEXT PRIMARY KEY,       -- M1 … M7
  titulo TEXT NOT NULL,
  cuando TEXT NOT NULL,
  cuerpo TEXT NOT NULL
);

CREATE TABLE consultas (
  id INTEGER PRIMARY KEY,
  miembro_id INTEGER REFERENCES miembros(id),
  division_id INTEGER REFERENCES divisiones(id),
  asunto TEXT NOT NULL,
  canal TEXT,
  recibida_at TEXT NOT NULL,
  atendida_por INTEGER REFERENCES usuarios(id),
  respondida_at TEXT
);

-- Encuestas: las respuestas no guardan el id del miembro, solo un hash para evitar duplicados
CREATE TABLE encuestas (
  id INTEGER PRIMARY KEY,
  tipo TEXT NOT NULL CHECK (tipo IN ('30dias','semestral')),
  titulo TEXT NOT NULL,
  semestre_id INTEGER REFERENCES semestres(id),
  preguntas TEXT NOT NULL        -- JSON
);
CREATE TABLE encuesta_pendiente (
  encuesta_id INTEGER NOT NULL REFERENCES encuestas(id),
  miembro_id INTEGER NOT NULL REFERENCES miembros(id),
  respondida INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (encuesta_id, miembro_id)
);
CREATE TABLE encuesta_respuestas (
  id INTEGER PRIMARY KEY,
  encuesta_id INTEGER NOT NULL REFERENCES encuestas(id),
  division_id INTEGER,
  respuestas TEXT NOT NULL,      -- JSON
  creada_at TEXT NOT NULL
);

CREATE TABLE eventos (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  titulo TEXT NOT NULL,
  resumen TEXT,
  descripcion TEXT,
  fecha TEXT NOT NULL,
  lugar TEXT,
  division_id INTEGER REFERENCES divisiones(id),
  imagen TEXT,
  imagen_alt TEXT,
  cupo INTEGER,
  resultados TEXT,
  publicado INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE preinscripciones (
  id INTEGER PRIMARY KEY,
  evento_id INTEGER NOT NULL REFERENCES eventos(id),
  miembro_id INTEGER REFERENCES miembros(id),
  nombre TEXT NOT NULL,
  gamertag TEXT NOT NULL,
  email TEXT NOT NULL,
  asistio INTEGER NOT NULL DEFAULT 0,
  creada_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (evento_id, email)
);

CREATE TABLE noticias (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  titulo TEXT NOT NULL,
  categoria TEXT,
  fecha TEXT NOT NULL,
  resumen TEXT NOT NULL,
  cuerpo TEXT,
  imagen TEXT,
  imagen_alt TEXT,
  publicado INTEGER NOT NULL DEFAULT 1
);

-- Acuerdos de la reunión mensual de capitanes sobre indicadores bajo meta
CREATE TABLE acuerdos (
  id INTEGER PRIMARY KEY,
  indicador TEXT NOT NULL,
  fecha TEXT NOT NULL,
  accion TEXT NOT NULL
);

-- Registro de actividad: nadie puede editarlo ni borrarlo
CREATE TABLE auditoria (
  id INTEGER PRIMARY KEY,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  usuario_id INTEGER,
  rol TEXT,
  accion TEXT NOT NULL,          -- ver | crear | cambiar | exportar | login | rol
  entidad TEXT,
  entidad_id TEXT,
  detalle TEXT,
  ip TEXT
);
CREATE TRIGGER auditoria_no_update BEFORE UPDATE ON auditoria BEGIN SELECT RAISE(ABORT, 'El registro de actividad no se puede editar'); END;
CREATE TRIGGER auditoria_no_delete BEFORE DELETE ON auditoria BEGIN SELECT RAISE(ABORT, 'El registro de actividad no se puede borrar'); END;

-- Verificación de correo de miembros externos
CREATE TABLE verificaciones (
  token TEXT PRIMARY KEY,        -- hash SHA-256
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
  vence TEXT NOT NULL
);

-- Avisos por correo ya enviados (para no repetirlos)
CREATE TABLE avisos_enviados (
  clave TEXT PRIMARY KEY,
  enviado_at TEXT NOT NULL
);

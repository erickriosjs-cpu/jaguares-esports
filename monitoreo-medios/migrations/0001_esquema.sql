CREATE TABLE IF NOT EXISTS informes (
  fecha TEXT PRIMARY KEY,          -- AAAA-MM-DD, hora de Nicaragua
  texto TEXT NOT NULL,             -- listo para WhatsApp
  datos TEXT NOT NULL DEFAULT '{}',-- noticias y estado de cada fuente (JSON)
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS config (
  clave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);

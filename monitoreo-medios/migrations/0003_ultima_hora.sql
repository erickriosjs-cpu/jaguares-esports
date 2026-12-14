-- Última hora: noticias ya vistas (para no avisar dos veces).
CREATE TABLE IF NOT EXISTS vistos (
  link TEXT PRIMARY KEY,
  fuente TEXT NOT NULL,
  titulo TEXT NOT NULL,
  notificado INTEGER NOT NULL DEFAULT 0,
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS vistos_creado ON vistos (creado);

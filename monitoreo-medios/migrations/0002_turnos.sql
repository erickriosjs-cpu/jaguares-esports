-- Dos informes por día: matutino (6:00 a. m.) y vespertino (4:00 p. m.).
CREATE TABLE IF NOT EXISTS reportes (
  id TEXT PRIMARY KEY,             -- AAAA-MM-DD-matutino / AAAA-MM-DD-vespertino
  fecha TEXT NOT NULL,
  turno TEXT NOT NULL,
  texto TEXT NOT NULL,
  datos TEXT NOT NULL DEFAULT '{}',
  creado TEXT NOT NULL DEFAULT (datetime('now'))
);
DROP TABLE IF EXISTS informes; -- solo tenía informes de prueba

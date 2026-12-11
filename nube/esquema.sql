-- Estado de los trabajos en segundo plano. Acceso siempre filtrado por proyecto; el proyecto sale de la credencial.
CREATE TABLE IF NOT EXISTS credenciales(
  huella TEXT PRIMARY KEY,          -- SHA-256 del token; el token nunca se guarda
  proyecto TEXT NOT NULL, etiqueta TEXT, vence REAL, revocada INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS trabajos(
  id TEXT PRIMARY KEY, proyecto TEXT NOT NULL, cliente_id TEXT NOT NULL, tarea TEXT NOT NULL,
  huella TEXT NOT NULL, texto TEXT, estado TEXT NOT NULL, detalle TEXT, resultado TEXT,
  revision TEXT NOT NULL DEFAULT 'pendiente', modelo_pedido TEXT, intentos INTEGER NOT NULL DEFAULT 0,
  concesion REAL, reanudar_en REAL, creado REAL NOT NULL, actualizado REAL NOT NULL, terminado REAL, vence REAL NOT NULL,
  UNIQUE(proyecto, cliente_id));
CREATE INDEX IF NOT EXISTS trabajos_estado ON trabajos(estado, actualizado);
CREATE TABLE IF NOT EXISTS rutas(nombre TEXT PRIMARY KEY, estado TEXT NOT NULL, motivo TEXT, desde REAL);
CREATE TABLE IF NOT EXISTS uso(dia TEXT PRIMARY KEY, llamadas INTEGER NOT NULL DEFAULT 0);

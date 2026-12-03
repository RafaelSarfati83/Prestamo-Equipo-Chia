// Mismo contenido que esquema.sql, en JS para que Vercel lo empaquete sin leer archivos.
export const ESQUEMA = `
CREATE TABLE IF NOT EXISTS prestamos (
  id TEXT PRIMARY KEY, nombre TEXT NOT NULL, apellidos TEXT NOT NULL DEFAULT '', celular TEXT NOT NULL DEFAULT '',
  area TEXT NOT NULL, equipo TEXT NOT NULL, cant_equipo INTEGER NOT NULL DEFAULT 1,
  perif TEXT NOT NULL, cant_perif INTEGER NOT NULL DEFAULT 1,
  fecha_prestamo TEXT NOT NULL, fecha_entrega TEXT NOT NULL, uso TEXT NOT NULL,
  devuelto INTEGER NOT NULL DEFAULT 0, fecha_devolucion TEXT, creado INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_prestamos_activos ON prestamos (devuelto, fecha_entrega, creado);
CREATE INDEX IF NOT EXISTS ix_prestamos_recientes ON prestamos (devuelto, creado DESC);
CREATE INDEX IF NOT EXISTS ix_prestamos_devueltos ON prestamos (devuelto, fecha_devolucion DESC, creado DESC);
CREATE INDEX IF NOT EXISTS ix_prestamos_fecha ON prestamos (fecha_prestamo);
`;

// Columnas agregadas después de la primera versión: se crean en bases que ya existían.
export const COLUMNAS_NUEVAS = {
  apellidos: "ALTER TABLE prestamos ADD COLUMN apellidos TEXT NOT NULL DEFAULT ''",
  celular: "ALTER TABLE prestamos ADD COLUMN celular TEXT NOT NULL DEFAULT ''",
  cant_equipo: "ALTER TABLE prestamos ADD COLUMN cant_equipo INTEGER NOT NULL DEFAULT 1",
  cant_perif: "ALTER TABLE prestamos ADD COLUMN cant_perif INTEGER NOT NULL DEFAULT 1",
};

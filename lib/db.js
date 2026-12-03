import { createClient } from "@libsql/client";
import { ESQUEMA, COLUMNAS_NUEVAS } from "./esquema.js";

// Base de datos en Turso (nube). Para pruebas locales: TURSO_DATABASE_URL=file:data/prestamos.db
export async function getDb() {
  if (globalThis.__db) return globalThis.__db;
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) throw new Error("Falta TURSO_DATABASE_URL");
  const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  // Bases creadas con la versión anterior: agrega las columnas que falten antes del resto del esquema.
  const existe = (await db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='prestamos'")).rows.length > 0;
  if (existe) {
    const cols = new Set((await db.execute("PRAGMA table_info(prestamos)")).rows.map((r) => r.name));
    for (const [col, sql] of Object.entries(COLUMNAS_NUEVAS)) {
      if (!cols.has(col)) {
        try { await db.execute(sql); } catch (e) { if (!/duplicate column/i.test(e.message)) throw e; }
      }
    }
  }
  await db.executeMultiple(ESQUEMA);
  globalThis.__db = db;
  return db;
}

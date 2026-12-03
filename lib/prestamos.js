import { randomUUID } from "node:crypto";
import { getDb } from "./db.js";
import { hoyLocal } from "./fechas.js";

const COLS = `id, nombre, apellidos, celular, area, equipo, cant_equipo AS cantEquipo, perif, cant_perif AS cantPerif,
  fecha_prestamo AS fechaPrestamo, fecha_entrega AS fechaEntrega, uso,
  devuelto, fecha_devolucion AS fechaDevolucion`;

const fila = (r) => r && { ...r, devuelto: Number(r.devuelto) === 1 };

export async function obtener(id) {
  const db = await getDb();
  const r = await db.execute({ sql: `SELECT ${COLS} FROM prestamos WHERE id = ?`, args: [id] });
  return fila(r.rows[0]);
}

export async function crear(v) {
  const db = await getDb();
  const id = randomUUID();
  await db.execute({
    sql: `INSERT INTO prestamos (id,nombre,apellidos,celular,area,equipo,cant_equipo,perif,cant_perif,fecha_prestamo,fecha_entrega,uso,devuelto,creado)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0,?)`,
    args: [id, v.nombre, v.apellidos, v.celular, v.area, v.equipo, v.cantEquipo, v.perif, v.cantPerif, v.fechaPrestamo, v.fechaEntrega, v.uso, Date.now()],
  });
  return obtener(id);
}

export async function listar({ estado = "activos", limite, desde = 0 } = {}) {
  const db = await getDb();
  const dev = estado === "devueltos" ? 1 : 0;
  const tope = dev ? 200 : 500;
  const n = Math.min(Math.max(Number.isFinite(limite) ? Math.trunc(limite) : dev ? 20 : 200, 1), tope);
  const off = Math.max(Number.isFinite(desde) ? Math.trunc(desde) : 0, 0);
  // Prestados: del más nuevo al más viejo (por momento de registro).
  const orden = dev ? "fecha_devolucion DESC, creado DESC" : "creado DESC";
  const [lista, total] = await Promise.all([
    db.execute({ sql: `SELECT ${COLS} FROM prestamos WHERE devuelto = ? ORDER BY ${orden} LIMIT ? OFFSET ?`, args: [dev, n, off] }),
    db.execute({ sql: "SELECT COUNT(*) AS c FROM prestamos WHERE devuelto = ?", args: [dev] }),
  ]);
  return { items: lista.rows.map(fila), total: Number(total.rows[0].c), estado: dev ? "devueltos" : "activos" };
}

// Una sola sentencia atómica: dos devoluciones simultáneas no se pisan.
export async function devolver(id) {
  const db = await getDb();
  const r = await db.execute({ sql: "UPDATE prestamos SET devuelto = 1, fecha_devolucion = ? WHERE id = ? AND devuelto = 0", args: [hoyLocal(), id] });
  if (r.rowsAffected === 1) return { ok: true, item: await obtener(id) };
  return { ok: false, motivo: (await obtener(id)) ? "ya_devuelto" : "no_existe" };
}

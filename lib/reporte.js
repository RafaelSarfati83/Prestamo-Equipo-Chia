import { getDb } from "./db.js";
import { hoyLocal } from "./fechas.js";

const pad = (n) => String(n).padStart(2, "0");

// Valida ?anio=2026&mes=11. Sin mes (o mes=0) es el año completo.
export function leerPeriodo(q) {
  const anio = q.get("anio") ? Number(q.get("anio")) : Number(hoyLocal().slice(0, 4));
  const mes = q.get("mes") ? Number(q.get("mes")) : 0;
  if (!Number.isInteger(anio) || anio < 2020 || anio > 2100) return { error: "El año debe estar entre 2020 y 2100." };
  if (!Number.isInteger(mes) || mes < 0 || mes > 12) return { error: "El mes debe ir de 1 a 12." };
  return { anio, mes };
}

// Rango [desde, hasta) sobre fecha_prestamo, en texto AAAA-MM-DD.
function rango(anio, mes) {
  if (!mes) return [`${anio}-01-01`, `${anio + 1}-01-01`];
  const [a, m] = mes === 12 ? [anio + 1, 1] : [anio, mes + 1];
  return [`${anio}-${pad(mes)}-01`, `${a}-${pad(m)}-01`];
}

// Se cuentan unidades: un préstamo de 3 portátiles suma 3.
const SUMAS = `COUNT(*) AS prestamos,
  COALESCE(SUM(CASE WHEN equipo = 'Portátil' THEN cant_equipo ELSE 0 END), 0) AS portatiles,
  COALESCE(SUM(CASE WHEN equipo = 'Desktop' THEN cant_equipo ELSE 0 END), 0) AS desktops,
  COALESCE(SUM(CASE WHEN equipo LIKE 'Otro:%' THEN cant_equipo ELSE 0 END), 0) AS otrosEquipos,
  COALESCE(SUM(CASE WHEN perif = 'Mouse' THEN cant_perif ELSE 0 END), 0) AS mouses,
  COALESCE(SUM(CASE WHEN perif = 'Teclado' THEN cant_perif ELSE 0 END), 0) AS teclados,
  COALESCE(SUM(CASE WHEN perif LIKE 'Otro:%' THEN cant_perif ELSE 0 END), 0) AS otrosPerif`;

// El mes y el año se cuentan por la fecha de préstamo (la que se escribe en el formulario).
export async function resumen(anio, mes) {
  const db = await getDb();
  const [desde, hasta] = rango(anio, mes);
  const hoy = hoyLocal();
  const totales = (await db.execute({ sql: `SELECT ${SUMAS},
      COALESCE(SUM(devuelto = 1), 0) AS devueltos,
      COALESCE(SUM(devuelto = 0 AND fecha_entrega < ?), 0) AS vencidos,
      COALESCE(SUM(devuelto = 0), 0) AS sinDevolver
    FROM prestamos WHERE fecha_prestamo >= ? AND fecha_prestamo < ?`, args: [hoy, desde, hasta] })).rows[0];

  const porArea = (await db.execute({ sql: `SELECT MIN(area) AS area, ${SUMAS}
    FROM prestamos WHERE fecha_prestamo >= ? AND fecha_prestamo < ?
    GROUP BY area COLLATE NOCASE ORDER BY prestamos DESC, area LIMIT 60`, args: [desde, hasta] })).rows;

  const r = { anio, mes, totales, porArea };

  if (!mes) {
    const filas = (await db.execute({ sql: `SELECT CAST(substr(fecha_prestamo, 6, 2) AS INTEGER) AS mes, ${SUMAS},
        COALESCE(SUM(devuelto = 0), 0) AS sinDevolver
      FROM prestamos WHERE fecha_prestamo >= ? AND fecha_prestamo < ? GROUP BY mes`, args: [desde, hasta] })).rows;
    const porMes = new Map(filas.map((f) => [f.mes, f]));
    r.porMes = Array.from({ length: 12 }, (_, i) => porMes.get(i + 1) ?? { mes: i + 1, prestamos: 0, portatiles: 0, desktops: 0, otrosEquipos: 0, mouses: 0, teclados: 0, otrosPerif: 0, sinDevolver: 0 });
  } else {
    r.prestamos = await listar(anio, mes, 1000);
    r.truncado = totales.prestamos > r.prestamos.length;
  }

  r.anios = (await db.execute({ sql: "SELECT DISTINCT substr(fecha_prestamo, 1, 4) AS a FROM prestamos WHERE fecha_prestamo >= '2020-01-01' AND fecha_prestamo < '2101-01-01' ORDER BY a DESC", args: [] })).rows.map((x) => Number(x.a));
  const actual = Number(hoy.slice(0, 4));
  if (!r.anios.includes(actual)) r.anios.unshift(actual);
  return r;
}

export async function listar(anio, mes, tope) {
  const [desde, hasta] = rango(anio, mes);
  const hoy = hoyLocal();
  const db = await getDb();
  return (await db.execute({ sql: `SELECT fecha_prestamo AS fechaPrestamo, equipo, cant_equipo AS cantEquipo, perif, cant_perif AS cantPerif, nombre, apellidos, celular, area,
      fecha_entrega AS fechaEntrega, uso, devuelto, fecha_devolucion AS fechaDevolucion,
      CASE WHEN devuelto = 1 THEN 'Devuelto' WHEN fecha_entrega < ? THEN 'Vencido' ELSE 'Prestado' END AS estado
    FROM prestamos WHERE fecha_prestamo >= ? AND fecha_prestamo < ?
    ORDER BY fecha_prestamo, creado LIMIT ?`, args: [hoy, desde, hasta, tope] })).rows;
}

// Una celda de CSV. Un texto que empiece con = + - @ lo ejecutaría Excel como fórmula
// (alguien podría escribirlo en el nombre), así que se le antepone una comilla simple.
function celda(v) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const sinOtro = (v) => String(v).replace(/^Otro: /, "");

// CSV con ";" y BOM: es lo que Excel en español abre bien con doble clic.
export async function aCsv(anio, mes, tope = 50000) {
  const filas = await listar(anio, mes, tope);
  const cab = ["Fecha de préstamo", "Equipo", "Cant. equipo", "Periférico", "Cant. periférico", "Nombre", "Apellidos", "Celular", "Área", "Fecha de entrega", "Lugar de uso", "Estado", "Fecha de devolución"];
  const lineas = [cab, ...filas.map((p) => [p.fechaPrestamo, p.equipo === "Ninguno" ? "" : sinOtro(p.equipo), p.equipo === "Ninguno" ? "" : p.cantEquipo, p.perif === "Ninguno" ? "" : sinOtro(p.perif), p.perif === "Ninguno" ? "" : p.cantPerif, p.nombre, p.apellidos, p.celular, p.area, p.fechaEntrega, p.uso, p.estado, p.fechaDevolucion ?? ""])];
  return { texto: "﻿" + lineas.map((l) => l.map(celda).join(";")).join("\r\n") + "\r\n", filas: filas.length };
}

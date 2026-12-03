import { fmtFecha } from "./fechas.js";

export const tiene = (v) => Boolean(v) && v !== "Ninguno";

// «Otro: Diadema» se muestra como «Diadema»; con cantidad mayor a 1, «Portátil × 2».
const sinPrefijo = (v) => String(v).replace(/^Otro: /, "");
export const item = (nombre, cant) => sinPrefijo(nombre) + (Number(cant) > 1 ? ` × ${cant}` : "");

export const descEquipo = (p) =>
  [tiene(p.equipo) && item(p.equipo, p.cantEquipo), tiene(p.perif) && item(p.perif, p.cantPerif)].filter(Boolean).join(" + ");

// Nombre y apellidos (los registros antiguos solo tienen «nombre»).
export const nombreCompleto = (p) => [p.nombre, p.apellidos].filter(Boolean).join(" ");

// Texto del aviso de WhatsApp. Los campos ya llegan sin saltos de línea (ver validar.js).
export function mensaje(p) {
  return [
    "📋 Préstamo de equipo",
    ...(tiene(p.equipo) ? [`Equipo: ${sinPrefijo(p.equipo)} (cantidad: ${p.cantEquipo ?? 1})`] : []),
    ...(tiene(p.perif) ? [`Periférico: ${sinPrefijo(p.perif)} (cantidad: ${p.cantPerif ?? 1})`] : []),
    `Nombre: ${nombreCompleto(p)}`,
    ...(p.celular ? [`Celular: ${p.celular}`] : []),
    `Área: ${p.area}`,
    `Préstamo: ${fmtFecha(p.fechaPrestamo)}`,
    `Entrega: ${fmtFecha(p.fechaEntrega)}`,
    `Uso: ${p.uso}`,
  ].join("\n");
}

export function mensajeDevolucion(p) {
  return [
    "✅ Equipo devuelto",
    `Equipo: ${descEquipo(p)}`,
    `Nombre: ${nombreCompleto(p)}`,
    `Área: ${p.area}`,
    `Devuelto: ${fmtFecha(p.fechaDevolucion)}`,
  ].join("\n");
}

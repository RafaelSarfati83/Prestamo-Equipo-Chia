// Los servidores de Vercel funcionan en UTC. Se calcula «hoy» en la zona de la clínica
// (Colombia por defecto; se puede cambiar con la variable ZONA_HORARIA).
export function hoyLocal(ahora = new Date()) {
  const zona = process.env.ZONA_HORARIA || "America/Bogota";
  return new Intl.DateTimeFormat("en-CA", { timeZone: zona, year: "numeric", month: "2-digit", day: "2-digit" }).format(ahora);
}

// Acepta solo AAAA-MM-DD que exista en el calendario (rechaza 2026-02-31) entre 2020 y 2100.
export function fechaValida(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  if (y < 2020 || y > 2100) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export const fmtFecha = (d) => (d ? d.split("-").reverse().join("/") : "—");

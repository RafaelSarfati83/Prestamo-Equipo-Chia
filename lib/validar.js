import { fechaValida, hoyLocal } from "./fechas.js";
import { AREAS, PREFIJO_SEDE, FUERA, PREFIJO_FUERA, esSede } from "./areas.js";

export const EQUIPOS = ["Portátil", "Desktop", "Otro", "Ninguno"];
export const PERIFERICOS = ["Mouse", "Teclado", "Otro", "Ninguno"];
export const OTRO = "Otro";
export const PREFIJO_OTRO = "Otro: ";
export const LIMITES = { nombre: 60, apellidos: 60, celularMin: 10, celularMax: 15, domicilio: 160, minTexto: 3, otro: 60, cantidadMax: 50 };

// Solo letras (con tildes y ñ) separadas por un espacio.
export const SOLO_LETRAS = /^\p{L}+(?: \p{L}+)*$/u;

// Caracteres de control y separadores de línea Unicode, escritos como escapes.
const CONTROL = new RegExp("[\\u0000-\\u001f\\u007f\\u2028\\u2029]+", "g");

// Texto de una sola línea: sin saltos ni caracteres de control, para que nadie pueda
// fabricar líneas falsas en el aviso de WhatsApp.
function linea(v) {
  if (typeof v !== "string") return null;
  return v.normalize("NFC").replace(CONTROL, " ").replace(/\s+/g, " ").trim();
}

const err = (campo, error) => ({ campo, error });

function textoLetras(valor, campo, etiqueta, max) {
  const t = linea(valor);
  if (t === null || t === "") return err(campo, `${etiqueta} es obligatorio.`);
  if (!SOLO_LETRAS.test(t)) return err(campo, `${etiqueta} solo admite letras.`);
  if (t.length < LIMITES.minTexto) return err(campo, `${etiqueta} debe tener al menos ${LIMITES.minTexto} letras.`);
  if (t.length > max) return err(campo, `${etiqueta} admite hasta ${max} caracteres.`);
  return { valor: t };
}

// Equipo o periférico: «Otro» se guarda como «Otro: <lo que escribieron>»; la cantidad va de 1 a cantidadMax.
function elemento(tipo, otro, cantidad, campo, etiqueta, plural) {
  if (tipo === "Ninguno") return { nombre: "Ninguno", cant: 0 };
  let nombre = tipo;
  if (tipo === OTRO) {
    const t = linea(otro);
    if (!t || t.length < 2) return err(campo + "Otro", `Escribe qué ${etiqueta} necesitas.`);
    if (t.length > LIMITES.otro) return err(campo + "Otro", `La descripción admite hasta ${LIMITES.otro} caracteres.`);
    nombre = PREFIJO_OTRO + t;
  }
  const n = cantidad === undefined || cantidad === "" ? 1 : Number(cantidad);
  if (!Number.isInteger(n) || n < 1 || n > LIMITES.cantidadMax)
    return err(campo === "equipo" ? "cantEquipo" : "cantPerif", `La cantidad de ${plural} debe ser un número entre 1 y ${LIMITES.cantidadMax}.`);
  return { nombre, cant: n };
}

export function validar(b) {
  if (!b || typeof b !== "object" || Array.isArray(b)) return err("cuerpo", "El cuerpo debe ser un objeto JSON.");

  const v = {};

  const nombre = textoLetras(b.nombre, "nombre", "El nombre", LIMITES.nombre);
  if (nombre.error) return nombre;
  v.nombre = nombre.valor;

  const apellidos = textoLetras(b.apellidos, "apellidos", "Apellidos", LIMITES.apellidos);
  if (apellidos.error) return apellidos;
  v.apellidos = apellidos.valor;

  const celular = typeof b.celular === "string" ? b.celular.trim() : "";
  if (!/^\d+$/.test(celular)) return err("celular", "El celular solo admite números.");
  if (celular.length < LIMITES.celularMin) return err("celular", `El celular debe tener al menos ${LIMITES.celularMin} dígitos.`);
  if (celular.length > LIMITES.celularMax) return err("celular", `El celular admite hasta ${LIMITES.celularMax} dígitos.`);
  v.celular = celular;

  // Área: una de la lista o «Sede: <sede>».
  const area = linea(b.area);
  if (AREAS.includes(area)) v.area = area;
  else if (esSede(area)) v.area = area;
  else if (area?.startsWith(PREFIJO_SEDE)) return err("sede", "Elige una sede de la lista.");
  else return err("area", "Elige un área de la lista.");

  // Dónde se usará: un área de la lista o, fuera de la clínica, «Fuera de la clínica: <domicilio>».
  const uso = linea(b.uso);
  if (uso === null) return err("uso", "El lugar de uso debe ser texto.");
  if (AREAS.includes(uso) || esSede(uso)) {
    v.uso = uso;
  } else if (uso.startsWith(PREFIJO_SEDE)) {
    return err("usoSede", "Elige de la lista la sede donde se usará.");
  } else if (uso.startsWith(FUERA + ":")) {
    const domicilio = uso.slice(FUERA.length + 1).trim();
    if (domicilio.length < 5) return err("uso", "Escribe el domicilio donde se usará el equipo.");
    if (domicilio.length > LIMITES.domicilio) return err("uso", `El domicilio admite hasta ${LIMITES.domicilio} caracteres.`);
    v.uso = PREFIJO_FUERA + domicilio;
  } else {
    return err("uso", "Elige dónde se usará: un área, una sede o fuera de la clínica con su domicilio.");
  }

  if (!EQUIPOS.includes(b.equipo)) return err("equipo", "Equipo no válido. Usa Portátil, Desktop, Otro o Ninguno.");
  if (!PERIFERICOS.includes(b.perif)) return err("perif", "Periférico no válido. Usa Mouse, Teclado, Otro o Ninguno.");
  if (b.equipo === "Ninguno" && b.perif === "Ninguno") return err("equipo", "Elige un equipo o un periférico.");
  const eq = elemento(b.equipo, b.equipoOtro, b.cantEquipo, "equipo", "equipo", "equipos");
  if (eq.error) return eq;
  const pe = elemento(b.perif, b.perifOtro, b.cantPerif, "perif", "periférico", "periféricos");
  if (pe.error) return pe;
  [v.equipo, v.cantEquipo, v.perif, v.cantPerif] = [eq.nombre, eq.cant, pe.nombre, pe.cant];

  const hoy = hoyLocal();
  if (!fechaValida(b.fechaPrestamo)) return err("fechaPrestamo", "La fecha de préstamo no es válida.");
  if (b.fechaPrestamo < hoy) return err("fechaPrestamo", "La fecha de préstamo no puede ser anterior a hoy.");
  if (!fechaValida(b.fechaEntrega)) return err("fechaEntrega", "La fecha de entrega no es válida.");
  if (b.fechaEntrega < b.fechaPrestamo) return err("fechaEntrega", "La entrega no puede ser antes del préstamo.");
  v.fechaPrestamo = b.fechaPrestamo;
  v.fechaEntrega = b.fechaEntrega;

  return { valor: v };
}

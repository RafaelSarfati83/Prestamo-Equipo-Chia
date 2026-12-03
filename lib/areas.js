// Áreas de la clínica. Sirven para «Dónde se usará».
export const AREAS = [
  "Administrativo",
  "Cirugía",
  "Consulta Externa",
  "Contabilidad",
  "Facturación",
  "Farmacia",
  "Gerencia",
  "Ginecología",
  "Hospitalización",
  "Imagenología",
  "Laboratorio",
  "Talento Humano",
  "UCI Adultos",
  "UCI Neonatal",
  "Urgencias",
];

// Sedes. Se ordenan solas (alfabético, con números en orden natural).
export const SEDES = [
  "Chia 1", "Chia 2", "Chia Reh", "Zipa 1", "Zipa Cad", "Zipa 2", "Zipa Reh", "Tenjo", "Tunja",
  "Sogamoso", "Choconta", "Suesca", "Mosquera", "Faca Cad", "Faca Centro",
].sort((a, b) => a.localeCompare(b, "es", { numeric: true, sensitivity: "base" }));

// En «Área» y en «Dónde se usará» aparece «Sedes» al final de la lista; al elegirla se pide la sede
// y se guarda como «Sede: <sede>».
export const OPCION_SEDES = "Sedes";
export const PREFIJO_SEDE = "Sede: ";
export const AREAS_FORM = [...AREAS, OPCION_SEDES];
export const esSede = (v) => typeof v === "string" && v.startsWith(PREFIJO_SEDE) && SEDES.includes(v.slice(PREFIJO_SEDE.length));

// Si el equipo sale de la clínica, «Dónde se usará» se guarda como «Fuera de la clínica: <domicilio>».
export const FUERA = "Fuera de la clínica";
export const PREFIJO_FUERA = FUERA + ": ";

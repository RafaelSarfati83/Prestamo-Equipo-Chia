"use client";
import { useEffect, useState } from "react";
import { hoyLocal } from "@/lib/fechas";
import { LIMITES, SOLO_LETRAS, OTRO } from "@/lib/validar";
import { descEquipo } from "@/lib/mensaje";
import { AREAS, AREAS_FORM, SEDES, OPCION_SEDES, PREFIJO_SEDE, PREFIJO_FUERA } from "@/lib/areas";
import { pedir } from "@/lib/cliente";

const OPCION_FUERA = "__fuera"; // valor interno de «Otro (fuera de la clínica)»

const vacio = (hoy) => ({
  nombre: "",
  apellidos: "",
  celular: "",
  area: "",
  sede: "",
  equipo: "Portátil",
  equipoOtro: "",
  cantEquipo: "1",
  perif: "Ninguno",
  perifOtro: "",
  cantPerif: "1",
  fechaPrestamo: hoy,
  fechaEntrega: "",
  uso: "",
  usoSede: "",
  domicilio: "",
});

// Revisión en el navegador, con los mismos criterios del servidor.
function revisar(f, hoy) {
  for (const [k, etq] of [["nombre", "El nombre"], ["apellidos", "Apellidos"]]) {
    const t = f[k].replace(/\s+/g, " ").trim();
    if (!t) return `${etq} es obligatorio.`;
    if (!SOLO_LETRAS.test(t)) return `${etq} solo admite letras.`;
    if (t.length < LIMITES.minTexto) return `${etq} debe tener al menos ${LIMITES.minTexto} letras.`;
  }
  if (f.celular.length < LIMITES.celularMin) return `El celular debe tener al menos ${LIMITES.celularMin} dígitos.`;
  if (f.area === OPCION_SEDES && !f.sede) return "Elige la sede.";
  if (f.uso === OPCION_SEDES && !f.usoSede) return "Elige la sede donde se usará.";
  if (f.equipo === "Ninguno" && f.perif === "Ninguno") return "Elige un equipo o un periférico.";
  if (f.equipo === OTRO && f.equipoOtro.trim().length < 2) return "Escribe qué equipo necesitas.";
  if (f.perif === OTRO && f.perifOtro.trim().length < 2) return "Escribe qué periférico necesitas.";
  for (const [k, etq] of [["cantEquipo", "equipos"], ["cantPerif", "periféricos"]]) {
    const n = Number(f[k]);
    if ((k === "cantEquipo" ? f.equipo : f.perif) !== "Ninguno" && (!Number.isInteger(n) || n < 1 || n > LIMITES.cantidadMax))
      return `La cantidad de ${etq} debe estar entre 1 y ${LIMITES.cantidadMax}.`;
  }
  if (f.fechaPrestamo < hoy) return "La fecha de préstamo no puede ser anterior a hoy.";
  if (f.fechaEntrega && f.fechaEntrega < f.fechaPrestamo) return "La entrega no puede ser antes del préstamo.";
  return "";
}

// onRegistrado(p) se llama con el préstamo guardado; avisos() pinta botones extra en la confirmación.
export default function FormularioPrestamo({ onRegistrado, avisos }) {
  const [hoy, setHoy] = useState("");
  const [form, setForm] = useState(vacio(""));
  const [error, setError] = useState("");
  const [ultimo, setUltimo] = useState(null);
  const [guardando, setGuardando] = useState(false);

  // «Hoy» se calcula en el navegador al abrir (evita la fecha del momento de publicación).
  useEffect(() => {
    const h = hoyLocal();
    setHoy(h);
    setForm((f) => (f.fechaPrestamo ? f : { ...f, fechaPrestamo: h }));
  }, []);

  const set = (k, filtro) => (e) => {
    const v = filtro ? filtro(e.target.value) : e.target.value;
    setForm((f) => ({
      ...f, [k]: v,
      ...(k === "area" && v !== OPCION_SEDES ? { sede: "" } : {}),
      ...(k === "uso" && v !== OPCION_SEDES ? { usoSede: "" } : {}),
    }));
  };
  const soloLetras = (v) => v.replace(/[^\p{L} ]/gu, "").replace(/ {2,}/g, " ").replace(/^ /, "");
  // Cantidad: solo números, sin ceros a la izquierda (no se puede escribir 0); vacía vuelve a 1 al salir.
  const soloCantidad = (v) => v.replace(/\D/g, "").replace(/^0+/, "").slice(0, 2);
  const cantMinima = (k) => () => setForm((f) => (Number(f[k]) >= 1 ? f : { ...f, [k]: "1" }));
  const soloDigitos = (v) => v.replace(/\D/g, "").slice(0, LIMITES.celularMax);

  async function registrar(e) {
    e.preventDefault();
    if (guardando) return;
    const h = hoyLocal();
    const problema = revisar(form, h);
    if (problema) { setError(problema); return; }
    setError("");
    setGuardando(true);
    try {
      const p = await pedir("/api/prestamos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: form.nombre.trim(), apellidos: form.apellidos.trim(), celular: form.celular,
          area: form.area === OPCION_SEDES ? PREFIJO_SEDE + form.sede : form.area,
          equipo: form.equipo, equipoOtro: form.equipoOtro, cantEquipo: Number(form.cantEquipo),
          perif: form.perif, perifOtro: form.perifOtro, cantPerif: Number(form.cantPerif),
          fechaPrestamo: form.fechaPrestamo, fechaEntrega: form.fechaEntrega,
          uso: form.uso === OPCION_FUERA ? PREFIJO_FUERA + form.domicilio.trim()
            : form.uso === OPCION_SEDES ? PREFIJO_SEDE + form.usoSede : form.uso,
        }),
      });
      setUltimo(p);
      setForm(vacio(h));
      setHoy(h);
      onRegistrado?.(p);
    } catch (err) {
      setError(err.message);
    }
    setGuardando(false);
  }

  const minEntrega = form.fechaPrestamo && form.fechaPrestamo > hoy ? form.fechaPrestamo : hoy;

  return (
    <form className="panel" onSubmit={registrar}>
      <div className="par primero">
        <label>
          Nombre *
          <input value={form.nombre} onChange={set("nombre", soloLetras)} maxLength={LIMITES.nombre}
            minLength={LIMITES.minTexto} autoComplete="given-name" required />
        </label>
        <label>
          Apellidos *
          <input value={form.apellidos} onChange={set("apellidos", soloLetras)} maxLength={LIMITES.apellidos}
            minLength={LIMITES.minTexto} autoComplete="family-name" required />
        </label>
      </div>
      <label>
        Celular *
        <input value={form.celular} onChange={set("celular", soloDigitos)} inputMode="numeric" type="tel"
          pattern={`\\d{${LIMITES.celularMin},${LIMITES.celularMax}}`} title={`Solo números, mínimo ${LIMITES.celularMin} dígitos`}
          minLength={LIMITES.celularMin} maxLength={LIMITES.celularMax} autoComplete="tel-national" required />
      </label>
      <label>
        Área *
        <select value={form.area} onChange={set("area")} required>
          <option value="">Selecciona un área…</option>
          {AREAS_FORM.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </label>
      {form.area === OPCION_SEDES && (
        <label>
          Sede *
          <select value={form.sede} onChange={set("sede")} required>
            <option value="">Selecciona una sede…</option>
            {SEDES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      )}
      <Elemento titulo="Equipo" ejemplo="Ej.: Tablet, Monitor, Impresora" opciones={["Portátil", "Desktop", OTRO, "Ninguno"]}
        tipo={form.equipo} otro={form.equipoOtro} cant={form.cantEquipo}
        onTipo={set("equipo")} onOtro={set("equipoOtro")} onCant={set("cantEquipo", soloCantidad)} onSalir={cantMinima("cantEquipo")} />
      <Elemento titulo="Periférico" ejemplo="Ej.: Diadema, Cargador, Cámara" opciones={["Ninguno", "Mouse", "Teclado", OTRO]}
        tipo={form.perif} otro={form.perifOtro} cant={form.cantPerif}
        onTipo={set("perif")} onOtro={set("perifOtro")} onCant={set("cantPerif", soloCantidad)} onSalir={cantMinima("cantPerif")} />
      <div className="par">
        <label>
          Fecha de préstamo *
          <input type="date" value={form.fechaPrestamo} min={hoy || undefined} onChange={set("fechaPrestamo")} required />
        </label>
        <label>
          Fecha de entrega *
          <input type="date" value={form.fechaEntrega} min={minEntrega || undefined} onChange={set("fechaEntrega")} required />
        </label>
      </div>
      <label>
        Dónde se usará *
        <select value={form.uso} onChange={set("uso")} required>
          <option value="">Selecciona dónde…</option>
          {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
          <option value={OPCION_FUERA}>Otro (fuera de la clínica)</option>
          <option value={OPCION_SEDES}>{OPCION_SEDES}</option>
        </select>
      </label>
      {form.uso === OPCION_SEDES && (
        <label>
          Sede donde se usará *
          <select value={form.usoSede} onChange={set("usoSede")} required>
            <option value="">Selecciona una sede…</option>
            {SEDES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      )}
      {form.uso === OPCION_FUERA && (
        <label>
          Domicilio (dirección donde se usará) *
          <input value={form.domicilio} onChange={set("domicilio")} maxLength={LIMITES.domicilio} minLength={5} required />
        </label>
      )}
      <button className="principal" disabled={guardando}>
        {guardando ? "Registrando…" : "Registrar préstamo"}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
      {ultimo && (
        <div className="ok" role="status">
          <span>Registrado: {descEquipo(ultimo)} para {ultimo.nombre} {ultimo.apellidos}.</span>
          {avisos?.(ultimo)}
        </div>
      )}
    </form>
  );
}

// Selector de equipo o periférico: tipo + cantidad (2 en adelante si piden varios) + «Otro» con texto libre.
function Elemento({ titulo, ejemplo, opciones, tipo, otro, cant, onTipo, onOtro, onCant, onSalir }) {
  const activo = tipo !== "Ninguno";
  return (
    <>
      <div className={activo ? "par cant" : ""} style={activo ? undefined : { marginTop: 12 }}>
        <label>
          {titulo} *
          <select value={tipo} onChange={onTipo}>
            {opciones.map((o) => <option key={o} value={o}>{o === OTRO ? "Otro (escribir cuál)" : o}</option>)}
          </select>
        </label>
        {activo && (
          <label>
            Cantidad *
            <input type="number" inputMode="numeric" min={1} max={LIMITES.cantidadMax} step={1}
              value={cant} onChange={onCant} onBlur={onSalir} required />
          </label>
        )}
      </div>
      {tipo === OTRO && (
        <label>
          ¿Qué {titulo.toLowerCase()} necesitas? *
          <input value={otro} onChange={onOtro} placeholder={ejemplo} maxLength={LIMITES.otro} minLength={2} required />
        </label>
      )}
      {activo && Number(cant) > 1 && (
        <p className="suave nota">Se registran {cant} unidades de {tipo === OTRO ? (otro.trim() || "este elemento") : tipo}.</p>
      )}
    </>
  );
}

"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import FormularioPrestamo from "../FormularioPrestamo";
import { hoyLocal, fmtFecha } from "@/lib/fechas";
import { mensaje, mensajeDevolucion, descEquipo, nombreCompleto } from "@/lib/mensaje";
import { pedir, avisarGrupo } from "@/lib/cliente";

const POR_PAGINA = 20;

// Vista de Sistemas / administrador: reporte, formulario, prestados y devueltos.
export default function Admin() {
  const [activos, setActivos] = useState(null);
  const [devueltos, setDevueltos] = useState({ items: [], total: 0 });
  const [nDev, setNDev] = useState(POR_PAGINA);
  const [errorLista, setErrorLista] = useState("");
  const [confirmando, setConfirmando] = useState(null);
  const [recienDevuelto, setRecienDevuelto] = useState(null);
  const [hoy, setHoy] = useState("");
  const nDevRef = useRef(nDev);
  nDevRef.current = nDev;

  const cargar = useCallback(async () => {
    try {
      const [a, d] = await Promise.all([
        pedir("/api/prestamos?estado=activos&limite=200"),
        pedir(`/api/prestamos?estado=devueltos&limite=${nDevRef.current}`),
      ]);
      setActivos(a);
      setDevueltos(d);
      setErrorLista("");
    } catch (e) {
      setErrorLista(e.message || "No se pudo cargar la lista.");
    }
    setHoy(hoyLocal());
  }, []);

  // Actualiza cada 15 s solo si la pestaña está a la vista, y al volver a ella.
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) cargar(); }, 15000);
    const v = () => { if (!document.hidden) cargar(); };
    document.addEventListener("visibilitychange", v);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", v); };
  }, [cargar]);

  useEffect(() => { cargar(); }, [nDev, cargar]);

  async function devolver(id) {
    if (confirmando !== id) {
      setConfirmando(id);
      setTimeout(() => setConfirmando((c) => (c === id ? null : c)), 4000);
      return;
    }
    setConfirmando(null);
    try {
      const p = await pedir(`/api/prestamos/${id}`, { method: "PATCH" });
      setRecienDevuelto(p);
    } catch (err) {
      setErrorLista(err.message);
    }
    cargar();
  }

  const fila = (p) => {
    const vencido = !p.devuelto && hoy && p.fechaEntrega < hoy;
    return (
      <li key={p.id} className="item">
        <div className="cab">
          <strong>{descEquipo(p)} · {nombreCompleto(p)}</strong>
          <span className={"estado " + (p.devuelto ? "dev" : vencido ? "venc" : "pre")}>
            {p.devuelto ? "Devuelto" : vencido ? "Vencido" : "Prestado"}
          </span>
        </div>
        <div className="suave">
          {p.area}. Uso: {p.uso}.{p.celular && <> Cel: <a href={`tel:${p.celular}`}>{p.celular}</a>.</>}<br />
          {fmtFecha(p.fechaPrestamo)} a {fmtFecha(p.fechaEntrega)}
          {p.devuelto && `. Devuelto el ${fmtFecha(p.fechaDevolucion)}`}
        </div>
        <div className="acciones">
          {!p.devuelto && (
            <>
              <button className={confirmando === p.id ? "peligro" : "sec"} onClick={() => devolver(p.id)}>
                {confirmando === p.id ? "Confirmar devolución" : "Marcar devuelto"}
              </button>
              <button className="wa" onClick={() => avisarGrupo(mensaje(p))}>Avisar al grupo</button>
            </>
          )}
          {p.devuelto && (
            <button className="sec" onClick={() => avisarGrupo(mensajeDevolucion(p))}>Avisar devolución</button>
          )}
        </div>
      </li>
    );
  };

  const hayMasDev = devueltos.total > devueltos.items.length;

  return (
    <main>
      <h1>Préstamo de equipos · Sistemas</h1>
      <p className="suave"><Link href="/reporte">Ver movimientos por mes y año</Link></p>

      <FormularioPrestamo
        onRegistrado={cargar}
        avisos={(p) => <button type="button" className="wa" onClick={() => avisarGrupo(mensaje(p))}>Avisar al grupo</button>}
      />

      {errorLista && <p className="error" role="alert">{errorLista}</p>}

      {recienDevuelto && (
        <div className="ok panel" role="status">
          <span>Devuelto: {descEquipo(recienDevuelto)} de {nombreCompleto(recienDevuelto)}.</span>
          <span className="acciones" style={{ marginTop: 0 }}>
            <button className="wa" onClick={() => avisarGrupo(mensajeDevolucion(recienDevuelto))}>Avisar devolución al grupo</button>
            <button className="sec" onClick={() => setRecienDevuelto(null)}>Cerrar</button>
          </span>
        </div>
      )}

      <h2>Prestados{activos ? ` (${activos.total})` : ""}</h2>
      <p className="suave">Del más nuevo al más viejo.</p>
      {activos === null && !errorLista && <p className="suave">Cargando…</p>}
      {activos && activos.items.length === 0 && <p className="suave">No hay equipos prestados.</p>}
      <ul className="lista">{activos?.items.map(fila)}</ul>
      {activos && activos.total > activos.items.length && (
        <p className="suave">Se muestran los {activos.items.length} más recientes, de {activos.total}.</p>
      )}

      <h2>Devueltos{devueltos.total ? ` (${devueltos.total})` : ""}</h2>
      {devueltos.items.length === 0 && <p className="suave">Aún no hay devoluciones.</p>}
      <ul className="lista">{devueltos.items.map(fila)}</ul>
      {hayMasDev && (
        <button className="sec mas" onClick={() => setNDev(nDev + POR_PAGINA)}>Ver más devueltos</button>
      )}
    </main>
  );
}

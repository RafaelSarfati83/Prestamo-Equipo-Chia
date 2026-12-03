"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { hoyLocal, fmtFecha } from "@/lib/fechas";
import { descEquipo, nombreCompleto } from "@/lib/mensaje";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const n = (v) => new Intl.NumberFormat("es-CO").format(v);

export default function Reporte() {
  const [anio, setAnio] = useState(Number(hoyLocal().slice(0, 4)));
  const [mes, setMes] = useState(Number(hoyLocal().slice(5, 7)));
  const [d, setD] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
    setError("");
    fetch(`/api/reporte?anio=${anio}&mes=${mes}`, { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (r.status === 401) throw new Error("Se necesita la clave de acceso. Recarga la página e ingrésala.");
        if (!r.ok) throw new Error(j?.error || `Error ${r.status}`);
        return j;
      })
      .then((j) => vigente && setD(j))
      .catch((e) => vigente && setError(e.message));
    return () => { vigente = false; };
  }, [anio, mes]);

  const titulo = mes ? `${cap(MESES[mes - 1])} de ${anio}` : `Año ${anio}`;
  // Solo se muestran datos que correspondan al año y mes elegidos: evita un título nuevo sobre números viejos.
  const listo = Boolean(d) && d.anio === anio && d.mes === mes;
  const t = listo ? d.totales : null;
  const anios = d?.anios ?? [anio];

  return (
    <main>
      <p className="suave"><Link href="/admin">← Volver a Sistemas</Link></p>
      <h1>Movimiento de equipos</h1>

      <div className="panel filtros">
        <label>
          Año
          <select value={anio} onChange={(e) => setAnio(Number(e.target.value))}>
            {(anios.includes(anio) ? anios : [anio, ...anios]).map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <label>
          Mes
          <select value={mes} onChange={(e) => setMes(Number(e.target.value))}>
            <option value={0}>Todo el año</option>
            {MESES.map((m, i) => <option key={m} value={i + 1}>{cap(m)}</option>)}
          </select>
        </label>
        <a className="boton" href={`/api/reporte/csv?anio=${anio}&mes=${mes}`}>Descargar para Excel</a>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!listo && !error && <p className="suave">Cargando…</p>}

      {listo && t && (
        <>
          <h2>{titulo}</h2>
          {t.prestamos === 0 ? (
            <p className="suave">No hay préstamos con fecha de préstamo en este período.</p>
          ) : (
            <>
              <p className="lead"><strong>{n(t.prestamos)}</strong> {t.prestamos === 1 ? "préstamo" : "préstamos"}: {t.devueltos} {t.devueltos === 1 ? "devuelto" : "devueltos"}, {t.sinDevolver} sin devolver{t.vencidos ? `, ${t.vencidos} ${t.vencidos === 1 ? "vencido" : "vencidos"}` : ""}.</p>
              <div className="envuelve">
                <table>
                  <thead><tr><th>Portátiles</th><th>Desktops</th><th>Otros equipos</th><th>Mouse</th><th>Teclados</th><th>Otros periféricos</th></tr></thead>
                  <tbody><tr><td>{n(t.portatiles)}</td><td>{n(t.desktops)}</td><td>{n(t.otrosEquipos)}</td><td>{n(t.mouses)}</td><td>{n(t.teclados)}</td><td>{n(t.otrosPerif)}</td></tr></tbody>
                </table>
              </div>

              {d.porMes && (
                <>
                  <h2>Mes a mes</h2>
                  <div className="envuelve">
                    <table>
                      <thead><tr><th>Mes</th><th>Préstamos</th><th>Portátil</th><th>Desktop</th><th>Otro equipo</th><th>Mouse</th><th>Teclado</th><th>Otro periférico</th><th>Sin devolver</th></tr></thead>
                      <tbody>
                        {d.porMes.map((f) => (
                          <tr key={f.mes}>
                            <td><button className="enlace" onClick={() => setMes(f.mes)}>{cap(MESES[f.mes - 1])}</button></td>
                            <td>{n(f.prestamos)}</td><td>{n(f.portatiles)}</td><td>{n(f.desktops)}</td><td>{n(f.otrosEquipos)}</td><td>{n(f.mouses)}</td><td>{n(f.teclados)}</td><td>{n(f.otrosPerif)}</td><td>{n(f.sinDevolver)}</td>
                          </tr>
                        ))}
                        <tr className="total"><td>Total</td><td>{n(t.prestamos)}</td><td>{n(t.portatiles)}</td><td>{n(t.desktops)}</td><td>{n(t.otrosEquipos)}</td><td>{n(t.mouses)}</td><td>{n(t.teclados)}</td><td>{n(t.otrosPerif)}</td><td>{n(t.sinDevolver)}</td></tr>
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              <h2>Por área</h2>
              <div className="envuelve">
                <table>
                  <thead><tr><th>Área</th><th>Préstamos</th><th>Portátil</th><th>Desktop</th><th>Otro equipo</th><th>Mouse</th><th>Teclado</th><th>Otro periférico</th></tr></thead>
                  <tbody>
                    {d.porArea.map((a) => (
                      <tr key={a.area}><td>{a.area}</td><td>{n(a.prestamos)}</td><td>{n(a.portatiles)}</td><td>{n(a.desktops)}</td><td>{n(a.otrosEquipos)}</td><td>{n(a.mouses)}</td><td>{n(a.teclados)}</td><td>{n(a.otrosPerif)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {d.prestamos && (
                <>
                  <h2>Préstamos del mes</h2>
                  <div className="envuelve">
                    <table>
                      <thead><tr><th>Préstamo</th><th>Equipo</th><th>Nombre</th><th>Celular</th><th>Área</th><th>Entrega</th><th>Estado</th></tr></thead>
                      <tbody>
                        {d.prestamos.map((p, i) => (
                          <tr key={i}>
                            <td>{fmtFecha(p.fechaPrestamo)}</td><td>{descEquipo(p)}</td><td>{nombreCompleto(p)}</td><td>{p.celular || "—"}</td><td>{p.area}</td><td>{fmtFecha(p.fechaEntrega)}</td>
                            <td><span className={"estado " + (p.estado === "Devuelto" ? "dev" : p.estado === "Vencido" ? "venc" : "pre")}>{p.estado}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {d.truncado && <p className="suave">Se muestran los primeros {d.prestamos.length}. El archivo de Excel trae todos.</p>}
                </>
              )}
            </>
          )}
          <p className="suave">Cada préstamo se cuenta en el mes de su fecha de préstamo. Equipos y periféricos se cuentan por unidades.</p>
        </>
      )}
    </main>
  );
}

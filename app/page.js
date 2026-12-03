"use client";
import FormularioPrestamo from "./FormularioPrestamo";

// Vista del usuario final: solo registra el equipo que pide prestado.
export default function Home() {
  return (
    <main>
      <h1>Préstamo de equipos</h1>
      <p className="suave">Registra el equipo que vas a pedir prestado. Los campos con * son obligatorios.</p>
      <FormularioPrestamo />
    </main>
  );
}

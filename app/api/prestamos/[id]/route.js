import { NextResponse } from "next/server";
import { devolver } from "@/lib/prestamos";

export const dynamic = "force-dynamic";

export async function PATCH(_req, { params }) {
  const { id } = await params;
  if (!/^[\w-]{1,64}$/.test(id)) return NextResponse.json({ error: "No existe ese préstamo." }, { status: 404 });
  try {
    const r = await devolver(id);
    if (r.ok) return NextResponse.json(r.item);
    if (r.motivo === "ya_devuelto") return NextResponse.json({ error: "Ese préstamo ya estaba devuelto." }, { status: 409 });
    return NextResponse.json({ error: "No existe ese préstamo." }, { status: 404 });
  } catch (e) {
    console.error("[PATCH /api/prestamos]", e.message);
    return NextResponse.json({ error: "No se pudo actualizar. Avisa a soporte." }, { status: 500 });
  }
}

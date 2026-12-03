import { NextResponse } from "next/server";
import { leerPeriodo, resumen } from "@/lib/reporte";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const p = leerPeriodo(new URL(req.url).searchParams);
  if (p.error) return NextResponse.json({ error: p.error }, { status: 400 });
  try {
    return NextResponse.json(await resumen(p.anio, p.mes));
  } catch (e) {
    console.error("[GET /api/reporte]", e.message);
    return NextResponse.json({ error: "No se pudo generar el reporte. Avisa a soporte." }, { status: 500 });
  }
}

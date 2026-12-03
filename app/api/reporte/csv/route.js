import { NextResponse } from "next/server";
import { leerPeriodo, aCsv } from "@/lib/reporte";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const p = leerPeriodo(new URL(req.url).searchParams);
  if (p.error) return NextResponse.json({ error: p.error }, { status: 400 });
  try {
    const { texto } = await aCsv(p.anio, p.mes);
    const nombre = p.mes ? `prestamos-${p.anio}-${String(p.mes).padStart(2, "0")}.csv` : `prestamos-${p.anio}.csv`;
    return new NextResponse(texto, {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${nombre}"` },
    });
  } catch (e) {
    console.error("[GET /api/reporte/csv]", e.message);
    return NextResponse.json({ error: "No se pudo generar el archivo. Avisa a soporte." }, { status: 500 });
  }
}

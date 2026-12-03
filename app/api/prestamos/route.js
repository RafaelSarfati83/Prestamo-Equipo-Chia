import { NextResponse } from "next/server";
import { crear, listar } from "@/lib/prestamos";
import { validar } from "@/lib/validar";

export const dynamic = "force-dynamic";

const MAX_CUERPO = 16 * 1024;
const MAX_POR_MINUTO = Number(process.env.MAX_REGISTROS_POR_MINUTO) || 30;
const recientes = []; // marcas de tiempo de los últimos registros (por proceso)

const responder = (cuerpo, status = 200, headers) => NextResponse.json(cuerpo, { status, headers });

// Protege el número de WhatsApp: una ráfaga de avisos puede hacer que lo restrinjan.
function excedeLimite() {
  const corte = Date.now() - 60_000;
  while (recientes.length && recientes[0] < corte) recientes.shift();
  if (recientes.length >= MAX_POR_MINUTO) return true;
  recientes.push(Date.now());
  return false;
}

export async function GET(req) {
  const q = new URL(req.url).searchParams;
  try {
    const r = await listar({
      estado: q.get("estado") === "devueltos" ? "devueltos" : "activos",
      limite: q.has("limite") ? Number(q.get("limite")) : undefined,
      desde: q.has("desde") ? Number(q.get("desde")) : 0,
    });
    return responder({ ...r, avisosConfigurados: false });
  } catch (e) {
    console.error("[GET /api/prestamos]", e.message);
    return responder({ error: "No se pudo leer la base de datos. Avisa a soporte. Causa: " + String(e.message).slice(0, 160) }, 500);
  }
}

export async function POST(req) {
  if (excedeLimite()) {
    return responder({ error: "Demasiados registros en poco tiempo. Espera un minuto." }, 429, { "Retry-After": "60" });
  }
  if (Number(req.headers.get("content-length") || 0) > MAX_CUERPO) {
    return responder({ error: "La solicitud es demasiado grande." }, 413);
  }
  let datos;
  try {
    const texto = await req.text();
    if (texto.length > MAX_CUERPO) return responder({ error: "La solicitud es demasiado grande." }, 413);
    datos = JSON.parse(texto);
  } catch {
    return responder({ error: "El cuerpo no es JSON válido." }, 400);
  }
  const v = validar(datos);
  if (v.error) return responder({ error: v.error, campo: v.campo }, 400);
  try {
    const p = await crear(v.valor);
    return responder({ ...p, avisosConfigurados: false }, 201);
  } catch (e) {
    console.error("[POST /api/prestamos]", e.message);
    return responder({ error: "No se pudo guardar el préstamo. Avisa a soporte. Causa: " + String(e.message).slice(0, 160) }, 500);
  }
}

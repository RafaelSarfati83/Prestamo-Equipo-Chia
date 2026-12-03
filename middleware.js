import { NextResponse } from "next/server";

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };

// Comparación en tiempo constante (compara los hashes, no el texto).
async function iguales(a, b) {
  const h = async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([h(a), h(b)]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

// Lo único público: la página del formulario y el envío de un registro nuevo.
// Todo lo demás (vista de Sistemas, reporte, listas y devoluciones) pide la clave.
function esPublico(req) {
  const ruta = req.nextUrl.pathname;
  if (ruta === "/") return true;
  if (ruta === "/api/prestamos" && req.method === "POST") return true;
  return false;
}

// Clave de Sistemas: ADMIN_PASSWORD (o APP_PASSWORD, la de la versión anterior).
// El navegador muestra su cuadro de ingreso y la recuerda; el usuario se ignora.
export async function middleware(req) {
  if (esPublico(req)) return NextResponse.next();
  const clave = process.env.ADMIN_PASSWORD || process.env.APP_PASSWORD;
  if (!clave) return NextResponse.next();
  const h = req.headers.get("authorization") || "";
  if (h.startsWith("Basic ")) {
    try {
      const dec = new TextDecoder().decode(Uint8Array.from(atob(h.slice(6)), (c) => c.charCodeAt(0)));
      if (await iguales(dec.slice(dec.indexOf(":") + 1), clave)) return NextResponse.next();
    } catch {}
  }
  return new NextResponse("Clave requerida", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Prestamos - Sistemas", charset="UTF-8"' },
  });
}

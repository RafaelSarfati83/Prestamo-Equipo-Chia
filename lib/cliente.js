// Utilidades del navegador compartidas por las páginas.
export const GRUPO = process.env.NEXT_PUBLIC_WHATSAPP_GROUP || "";

export async function pedir(url, opciones) {
  const r = await fetch(url, { cache: "no-store", ...opciones });
  if (r.status === 401) throw new Error("Se necesita la clave de acceso. Recarga la página e ingrésala.");
  let datos = null;
  try { datos = await r.json(); } catch {}
  if (!r.ok) throw new Error(datos?.error || `Error ${r.status}`);
  return datos;
}

// Copia el texto y abre el grupo de WhatsApp.
export async function avisarGrupo(texto) {
  let copiado = false;
  try {
    await navigator.clipboard.writeText(texto);
    copiado = true;
  } catch {}
  if (GRUPO) window.open(GRUPO, "_blank");
  else if (navigator.share) {
    try { await navigator.share({ text: texto }); } catch {}
    return;
  }
  window.alert(copiado ? "Mensaje copiado. Pégalo en el grupo y envía." : "Copia este mensaje y pégalo en el grupo:\n\n" + texto);
}

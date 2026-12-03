# Préstamo de equipos (versión Vercel + Turso)

Registro de préstamos de equipos, sin servidor propio. Esta versión NO envía el aviso a WhatsApp sola:
cada préstamo tiene el botón **Avisar al grupo**, que copia el mensaje y abre el grupo; solo se pega y se envía.

## Publicarlo (gratis)

### 1. Base de datos en Turso
1. Crea una cuenta en https://turso.tech y entra al panel (dashboard).
2. Crea una base de datos (cualquier nombre, por ejemplo `prestamos`).
3. Copia su **URL** (empieza con `libsql://`).
4. Crea un **token** de acceso para esa base (opción para generar token, permiso de lectura y escritura) y cópialo.

### 2. Código en Vercel
1. Sube esta carpeta a un repositorio de GitHub (o impórtala desde tu cuenta de Vercel).
2. En Vercel: **Add New → Project**, elige el repositorio. El preset debe ser **Next.js**. No cambies nada más.
3. Antes de pulsar Deploy, abre **Environment Variables** y agrega:

| Nombre | Valor |
|---|---|
| `TURSO_DATABASE_URL` | la URL `libsql://...` de Turso |
| `TURSO_AUTH_TOKEN` | el token de Turso |
| `ADMIN_PASSWORD` | clave de Sistemas para `/admin` y el reporte (si no está, se usa `APP_PASSWORD`) |
| `NEXT_PUBLIC_WHATSAPP_GROUP` | enlace de invitación del grupo, `https://chat.whatsapp.com/...` (opcional) |

4. Pulsa **Deploy**. Si ya lo habías desplegado, agrega las variables y haz **Redeploy** (cambiar una variable no
   se aplica hasta volver a desplegar).

Las tablas se crean solas la primera vez que alguien abre la página.

## Dos vistas
- **`/` (usuario final, sin clave):** solo el formulario para registrar lo que pide prestado.
- **`/admin` (Sistemas, con clave):** reporte por mes y año, formulario, Prestados (del más nuevo al más viejo) con «Marcar devuelto» y «Avisar al grupo», y Devueltos.
- La clave del navegador protege `/admin`, `/reporte` y las listas de la API. El registro de préstamos (`POST /api/prestamos`) queda abierto para que el formulario funcione sin clave.

## Notas
- Las columnas nuevas (apellidos, celular, cantidades) se agregan solas a una base existente; los registros antiguos se conservan.
- Sedes: en `lib/areas.js` (lista `SEDES`, se ordena sola).
- Las áreas están en `lib/areas.js`. Para cambiarlas, edita ese archivo y vuelve a desplegar.
- La fecha «de hoy» se calcula en hora de Colombia. Para otra zona, define `ZONA_HORARIA` (por ejemplo `America/Mexico_City`).
- El freno de 30 registros por minuto es por instancia de Vercel, así que es menos estricto que en la versión de servidor propio.
- Reporte por mes y año: enlace «Ver movimiento por mes y año». Descarga CSV que abre Excel.
- Prueba local: `TURSO_DATABASE_URL=file:data/p.db npm run dev` (en PowerShell: `$env:TURSO_DATABASE_URL="file:data/p.db"; npm run dev`).

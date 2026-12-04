# back · tomy.glow

El servidor de la tienda, hecho con Node + Express y PostgreSQL (Neon) usando Prisma.
Se encarga de los productos, los pedidos (con precio y stock calculados acá, nunca en el navegador) y el panel de admin.

## Primera vez

1. Instalar las librerías (se guardan en `node_modules/`):
   ```
   npm install
   ```
2. Copiar `.env.example` como `.env` y completar los valores:
   - `DATABASE_URL`: la "connection string" de Neon con **Connection pooling** activado (tiene `-pooler` en la dirección; empieza con `postgresql://`). Es secreta: va solo en el `.env`.
   - `DIRECT_URL`: la misma, pero con **Connection pooling** desactivado (sin `-pooler`). La usan las migraciones.
   - `SESSION_SECRET`: una clave larga al azar. Se puede generar con:
     ```
     node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
     ```
   - `ADMIN_EMAIL` y `ADMIN_PASSWORD`: la única cuenta del panel de admin (contraseña de 12 caracteres o más).
   - `FRONT_URL`: en desarrollo, `http://localhost:5173`.
3. Crear las tablas en la base:
   ```
   npm run db:migrar
   ```
4. Cargar los productos de prueba y crear el admin:
   ```
   npm run db:semilla
   ```

## Día a día

- `npm run dev`: levanta la API en http://localhost:3000 y se reinicia sola cuando cambia el código.
- `npm start`: la levanta sin reiniciarse sola.
- `npm run db:migrar`: después de cambiar `prisma/schema.prisma`, actualiza las tablas.
- Para ver la tienda conectada, también tiene que estar andando el front (`npm run dev` en `front/`): el front le pasa a esta API todo lo que empieza con `/api`.

- `npm run db:desplegar`: aplica las migraciones que falten sin crear nuevas (`prisma migrate deploy`). Vercel lo hace solo en cada publicación.

Si justo después de una migración aparece un error como `column "..." is of type jsonb but expression is of type text[]`, es la conexión de Neon que todavía recuerda la tabla vieja: esperá unos minutos o reiniciá el servidor y probá de nuevo. Agregando `&pgbouncer=true` al final de `DATABASE_URL` no vuelve a pasar.

## Mails

La tienda manda estos mails con [Brevo](https://www.brevo.com) (plan gratis: 300 mails por día):

| Cuándo | A quién | Mail |
|---|---|---|
| Entra un pedido | Cliente | "Recibimos tu pedido": productos, total, forma de entrega y que el pago está pendiente |
| Entra un pedido | Vos (`MAIL_AVISO_ADMIN`) | "Nuevo pedido": datos del cliente y botón al panel. Respondiéndolo le escribís al cliente |
| En el panel pasa a **Pagado** | Cliente | "Confirmamos el pago" |
| En el panel pasa a **Enviado** | Cliente | "Tu pedido está en camino" (con la dirección) |
| En el panel pasa a **Listo para retirar** | Cliente | "Está listo para retirar" (con la dirección y el horario del local) |
| En el panel pasa a **Cancelado** | Cliente | "Cancelamos tu pedido" (las unidades vuelven al stock) |

Los textos están en `src/mails/plantillas.js` y los datos del local (dirección y horario de retiro, hoy PLACEHOLDER) en `src/tienda.js` y en `front/src/datos/tienda.js`.
Si un mail falla, el pedido se guarda igual: el error queda en el registro (en Vercel: **Logs**) sin datos del cliente, y el panel avisa que no se pudo mandar.

### Configurar Brevo (una sola vez)

1. Creá una cuenta gratis en https://www.brevo.com.
2. **Senders, Domains & Dedicated IPs > Senders > Add a sender**: cargá el mail desde el que querés mandar y confirmalo con el link que te llega.
3. **SMTP & API > API keys > Generate a new API key**. Copiala: se ve una sola vez.
4. Cargá en tu `back/.env` (y en Vercel, en **Settings > Environment Variables**, después **Redeploy**):
   - `BREVO_API_KEY`: la clave del paso 3.
   - `MAIL_REMITENTE`: el mail del paso 2.
   - `MAIL_AVISO_ADMIN`: a dónde querés recibir los avisos de pedidos nuevos (puede ser el mismo).

Si falta `BREVO_API_KEY` o `MAIL_REMITENTE`, la tienda anda igual pero no manda mails (en el panel se avisa "Los mails no están configurados").

Ojo con los mails de Gmail, Hotmail o Yahoo como remitente: como no se pueden autenticar, Brevo cambia la dirección que ve el cliente por una suya (algo como `nombre@123456.t-sender-sib.com`). Se sigue viendo el nombre "tomy.glow" y las respuestas te llegan a tu mail, pero queda menos prolijo y es más fácil que caiga en spam. Con un dominio propio (por ejemplo `hola@tomyglow.com.ar`) autenticado en Brevo se ve tu dirección real.

## Rutas de la API

Públicas:
- `GET /api/productos`: lista. Filtros: `tipo` (anillo, collar, pulsera, aro), `material` (oro, plata), `min`, `max`, `q`, `orden` (novedades, precio-asc, precio-desc).
- `GET /api/productos/:slug`: un producto.
- `POST /api/pedidos`: crea un pedido "pendiente", descuenta el stock y manda los mails. Pide `entrega` (`envio` o `retiro`; la dirección es obligatoria solo con envío) y `metodoPago` (`mercadopago`, `tarjeta` o `transferencia`).

Admin (necesitan haber iniciado sesión):
- `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/yo`
- `GET/POST /api/admin/productos`, `PUT/DELETE /api/admin/productos/:id` (borrar = ocultar de la tienda)
- `PATCH /api/admin/productos/:id`: cambio rápido de `precio`, `stock` y/o `activo` (visible en la tienda)
- `GET /api/admin/pedidos` (filtros: `numero`, `q` = nombre o email del cliente, `estado`), `GET /api/admin/pedidos/:id`, `PATCH /api/admin/pedidos/:id` (cambiar estado; `enviado` solo para pedidos con envío y `listo_para_retirar` solo para los que se retiran; un pedido `entregado` no se puede cancelar)

Todas las rutas que cambian datos esperan JSON (`Content-Type: application/json`).

## Publicar en Vercel

La tienda entera (front + API) se publica como **un solo proyecto de Vercel**, con una sola dirección:

- Las páginas salen de `front/dist`, que Vercel arma con `npm run build` del front. Cualquier dirección que no sea un archivo (por ejemplo `/catalogo` o `/admin`) abre `index.html` y React Router muestra la página que corresponde.
- Todo lo que empieza con `/api` lo atiende esta misma app de Express como **función de Vercel** (`api/index.js`, en la raíz del repo). Como la tienda y la API comparten dirección, la cookie del admin funciona igual que en tu compu.
- La configuración está en `vercel.json`, en la raíz del repo.

### Qué pasa en cada publicación

1. Se instalan las librerías de `front/` y de `back/`.
2. Se arma el front (`front/dist`).
3. `prisma generate` prepara la conexión a la base para los servidores de Vercel.
4. **Solo en producción** (la rama `main`) se corre `prisma migrate deploy`, que aplica a la base las migraciones nuevas de `prisma/migrations`. No borra datos ni crea migraciones: solo aplica las que ya están en el repo y todavía no se aplicaron. En las versiones de prueba (otras ramas) no se toca la base. Lo hace `scripts/migrar-en-vercel.js`.

### Paso a paso (la primera vez)

1. Entrá a https://vercel.com y creá una cuenta con **Continue with GitHub**.
2. **Add New… > Project** y elegí el repo `tienda-online` (**Import**).
3. En **Root Directory** dejá la raíz del repo (`./`), no `front` ni `back`. **Framework Preset**: *Other*. Los comandos de instalación y armado ya vienen en `vercel.json`: no hace falta tocarlos.
4. Abrí **Environment Variables** y cargá estas variables (los valores los pegás vos ahí, nunca en el código ni en un chat):
   - `DATABASE_URL`: la de Neon con pooling (`-pooler`), con `&pgbouncer=true` al final.
   - `DIRECT_URL`: la de Neon sin pooling (sin `-pooler`).
   - `SESSION_SECRET`: generá una **nueva** (con el comando de "Primera vez"), distinta de la de tu compu.
   - `FRONT_URL`: la dirección que te da Vercel, por ejemplo `https://tienda-online.vercel.app` (sin `/` al final). Si todavía no la sabés, poné una provisoria y cambiala después del primer deploy.
   - Para los mails: `BREVO_API_KEY`, `MAIL_REMITENTE` y `MAIL_AVISO_ADMIN` (ver "Mails").
   - No hace falta cargar `PORT` ni `NODE_ENV` (Vercel ya se encarga), ni `ADMIN_EMAIL` / `ADMIN_PASSWORD` (el admin ya está creado en la base).
5. **Deploy**. Cuando termine, abrí la dirección y probá la tienda y `/admin`.
6. Si cambiaste `FRONT_URL` después del primer deploy: **Deployments > ⋯ > Redeploy** para que tome el valor nuevo.

De ahí en más, cada merge a `main` se publica solo. Cada rama nueva tiene su propia dirección de prueba (preview) que usa la misma base. Ojo: los pedidos y cambios que hagas ahí son reales.

### Diferencias con tu compu

- **Límite de intentos de login:** se guarda en memoria y en Vercel cada función puede arrancar de cero o haber varias a la vez, así que el bloqueo de 5 intentos queda menos estricto que en tu compu. La contraseña larga y hasheada sigue siendo la protección principal. Si hiciera falta algo más firme, se puede guardar el conteo en la base.
- **Variables:** en Vercel no hay archivo `.env`. La API lee las variables cargadas en el panel (**Settings > Environment Variables**).
- **Cookie del admin:** en Vercel solo viaja por HTTPS.

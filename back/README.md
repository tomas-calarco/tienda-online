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
| Entra un pedido | Cliente | "Recibimos tu pedido": productos, total, forma de entrega y cómo pagar (con transferencia: datos bancarios y a qué WhatsApp mandar el comprobante; con Mercado Pago: botón para pagar) |
| Entra un pedido | Vos (`MAIL_AVISO_ADMIN`) | "Nuevo pedido": datos del cliente y botón al panel. Respondiéndolo le escribís al cliente |
| Mercado Pago aprueba el pago, o en el panel pasa a **Pagado** | Cliente | "Confirmamos el pago" |
| Mercado Pago aprueba el pago | Vos | "Pago aprobado": hay que preparar el pedido |
| Se paga un pedido que ya estaba cancelado (caso raro) | Vos | "Revisar": reactivalo o devolvé el dinero |
| En el panel pasa a **Enviado** | Cliente | "Tu pedido está en camino" (con la dirección) |
| En el panel pasa a **Listo para retirar** | Cliente | "Está listo para retirar" (con la dirección y el horario del local) |
| En el panel pasa a **Cancelado** | Cliente | "Cancelamos tu pedido" (las unidades vuelven al stock) |

**En preparación** no manda mail: el de "Confirmamos el pago" ya dice que lo estamos preparando.

Los textos están en `src/mails/plantillas.js` y los datos del local (dirección y horario de retiro, datos bancarios y WhatsApp, hoy PLACEHOLDER) en `src/tienda.js` (la dirección de retiro también en `front/src/datos/tienda.js`).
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

## Pagos

El cliente elige en el checkout:

- **Mercado Pago** (tarjeta, débito o dinero en cuenta). Usa la **API de Orders** (Checkout Pro). El servidor crea el pedido, arma una **orden** de Mercado Pago con los precios de la base, el total y el vencimiento, y manda al cliente a pagar al link de la orden (`checkout_url`). Al volver, la página `/pago/resultado` le pregunta al servidor cómo quedó, y el servidor le consulta la orden a Mercado Pago (nunca le cree a la dirección). Está pagada cuando su estado es `processed` / `accredited`, y además se controla que el monto pagado y la moneda coincidan. En Vercel, Mercado Pago también avisa solo (webhook en `/api/pagos/mercadopago`). Si se aprueba, el pedido pasa a **Pagado** y salen los mails. El carrito del cliente se vacía recién cuando el pago se aprueba: si se rechaza, la reserva se libera y el cliente puede intentar de nuevo con su carrito.
- **Transferencia**. Le llegan por mail los datos bancarios y a qué WhatsApp mandar el comprobante. Cuando lo recibís, buscás el pedido en el panel y lo marcás **Pagado**.

Recorrido de un pedido: Pendiente → Pagado → En preparación → Enviado o Listo para retirar → Entregado.

**Vencimiento**: si no se paga, el pedido se cancela solo y el stock vuelve. Con Mercado Pago a los 30 minutos (la orden de Mercado Pago también vence) y con transferencia a las 48 horas (se cambia en `src/tienda.js`). Se revisa al crear pedidos y al ver productos o pedidos (como mucho una vez por minuto), y además una vez por día con el cron de Vercel. Los pedidos hechos antes de esto no vencen.

**Límite**: como mucho 5 pedidos por hora desde la misma conexión, para que nadie reserve todo el stock con pedidos falsos. No se guarda la IP: solo un código sacado de ella.

### Mercado Pago en modo prueba (una sola vez)

En modo prueba no se cobra dinero real: se paga con tarjetas de prueba.

1. Entrá a https://www.mercadopago.com.ar/developers con tu cuenta de Mercado Pago y andá a **Tus integraciones > Crear aplicación**. En "Elegí una solución para integrar" marcá **Checkout Pro**. Abrí **Otros datos**, completá el nombre (por ejemplo "tomy.glow") y lo que pida. En "Tipo de API" elegí **API de Orders**: el código usa `/v1/orders`. Tocá **Crear aplicación**.
2. En la aplicación, **Credenciales de prueba**: copiá el **Access Token**. Es secreto: no lo pegues en el código ni en el chat.
3. Cargalo en tu `back/.env` como `MP_ACCESS_TOKEN` y reiniciá el servidor (`npm.cmd run dev`). En Vercel: **Settings > Environment Variables** y después **Redeploy**.
4. Para pagar, abrí la tienda en una ventana de incógnito (sin sesión de Mercado Pago) y pagá con una tarjeta de prueba, con cualquier email. Por ejemplo, Visa crédito 4509 9535 6623 3704, vencimiento 11/30, código 123. La lista está en la documentación: https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-orders/integration-test/test-purchase-with-card
5. El nombre del titular decide el resultado: `APRO` = aprobado, `OTHE` = rechazado, `CONT` = pendiente. Los pagos de prueba se ven en la aplicación, en la pestaña de pagos de prueba.

Si al pagar Mercado Pago dice que las credenciales de prueba no sirven (su documentación de Orders se contradice en esto), la alternativa es crear cuentas de prueba (vendedor y comprador) en **Cuentas de prueba**, entrar con la vendedora de prueba y usar sus credenciales.

Opcional, solo para Vercel (en tu compu Mercado Pago no puede avisar, porque localhost no es público):

6. En la aplicación, **Webhooks > Configurar notificaciones**: en modo prueba poné `https://tu-proyecto.vercel.app/api/pagos/mercadopago`, marcá el evento **Order (Mercado Pago)** y guardá. Copiá la **clave secreta** y cargala en Vercel como `MP_WEBHOOK_SECRET`. Con eso el servidor comprueba que cada aviso lo manda Mercado Pago. Igual, sin esa clave, cada orden se le consulta a Mercado Pago antes de creerle.
7. Cron diario: en Vercel cargá `CRON_SECRET` con un texto largo al azar (por ejemplo, generalo como `SESSION_SECRET`, ver arriba). Vercel lo usa solo para llamar a `/api/pagos/vencer` una vez por día; sin esa clave la ruta responde 401.

Si falta `MP_ACCESS_TOKEN`, la tienda anda igual: al elegir Mercado Pago, avisa que no está disponible y ofrece transferencia.

## Fotos de productos (Cloudinary)

En el panel, al editar un producto, **Subir foto** sube una foto desde la compu o el celular (JPG, PNG o WEBP, hasta 5 MB, máximo 4 por producto) a [Cloudinary](https://cloudinary.com) (plan gratis). También se puede agregar una foto por dirección (link) de images.unsplash.com, como las de prueba.

Cómo es seguro:
- El navegador sube la foto directo a Cloudinary, pero solo con una **firma** que arma el servidor (y solo para el admin con sesión). La firma fija la carpeta (`tomy-glow/productos`), los formatos y que se guarde achicada a 2000 px como mucho. El secreto de Cloudinary nunca llega al navegador.
- Al guardar el producto, el servidor solo acepta fotos de tu cuenta de Cloudinary (en esa carpeta) o de images.unsplash.com.
- En la tienda, cada foto se pide del tamaño justo y en el mejor formato para cada navegador (`f_auto,q_auto`), así carga rápido.

Si quitás una foto de un producto, queda guardada en Cloudinary (no se borra sola): si querés liberar espacio, borrala desde **Media Library**.

### Configurar Cloudinary (una sola vez)

1. Creá una cuenta gratis en https://cloudinary.com (alcanza con el plan Free).
2. En el panel de Cloudinary andá a **Settings > API Keys** (o mirá el **Dashboard**). Vas a ver tres datos:
   - **Cloud name** → `CLOUDINARY_CLOUD_NAME`
   - **API Key** → `CLOUDINARY_API_KEY`
   - **API Secret** → `CLOUDINARY_API_SECRET` (es secreto: no lo pegues en el código ni en el chat)
3. Cargalos en tu `back/.env` y reiniciá la API (`npm.cmd run dev`). En Vercel: **Settings > Environment Variables** y después **Redeploy**.

Si faltan, la tienda anda igual: en el panel, "Subir foto" avisa que no está configurado y se pueden seguir pegando direcciones.

## Rutas de la API

Públicas:
- `GET /api/productos`: lista. Filtros: `tipo` (anillo, collar, pulsera, aro), `material` (oro, plata), `min`, `max`, `q`, `orden` (novedades, precio-asc, precio-desc).
- `GET /api/productos/:slug`: un producto.
- `POST /api/pedidos`: crea un pedido "pendiente", descuenta el stock y manda los mails. Pide `entrega` (`envio` o `retiro`; la dirección es obligatoria solo con envío) y `metodoPago` (`mercadopago` o `transferencia`). Con Mercado Pago devuelve `urlPago`; con transferencia, los datos bancarios. Máximo 5 por hora por conexión.
- `POST /api/pagos/verificar`: `{ pedido, orden }`. Consulta la orden a Mercado Pago y devuelve el estado del pedido (solo si esa orden es la de ese pedido).
- `POST /api/pagos/mercadopago`: el aviso (webhook) de Mercado Pago.
- `GET /api/pagos/vencer`: el cron diario de Vercel (pide `CRON_SECRET`).

Admin (necesitan haber iniciado sesión):
- `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/yo`
- `GET/POST /api/admin/productos`, `PUT/DELETE /api/admin/productos/:id` (borrar = ocultar de la tienda)
- `POST /api/admin/fotos/firma`: firma para subir una foto a Cloudinary (carpeta, formatos y tamaño fijos).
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

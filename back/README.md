# back · tomy.glow

El servidor de la tienda, hecho con Node + Express y PostgreSQL (Neon) usando Prisma.
Se encarga de los productos, los pedidos (con precio y stock calculados acá, nunca en el navegador) y el panel de admin.

## Primera vez

1. Instalar las librerías (se guardan en `node_modules/`):
   ```
   npm install
   ```
2. Copiar `.env.example` como `.env` y completar los valores:
   - `DATABASE_URL`: la "connection string" de Neon (empieza con `postgresql://`). Es secreta: va solo en el `.env`.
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
- `npm start`: la levanta sin reiniciarse sola (para producción).
- `npm run db:migrar`: después de cambiar `prisma/schema.prisma`, actualiza las tablas.
- Para ver la tienda conectada, también tiene que estar andando el front (`npm run dev` en `front/`): el front le pasa a esta API todo lo que empieza con `/api`.

Si justo después de una migración aparece un error como `column "..." is of type jsonb but expression is of type text[]`, es la conexión de Neon que todavía recuerda la tabla vieja: esperá unos minutos o reiniciá el servidor y probá de nuevo.

## Rutas de la API

Públicas:
- `GET /api/productos`: lista. Filtros: `tipo` (anillo, collar, pulsera, aro), `material` (oro, plata), `min`, `max`, `q`, `orden` (novedades, precio-asc, precio-desc).
- `GET /api/productos/:slug`: un producto.
- `POST /api/pedidos`: crea un pedido "pendiente" y descuenta el stock.

Admin (necesitan haber iniciado sesión):
- `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/yo`
- `GET/POST /api/admin/productos`, `PUT/DELETE /api/admin/productos/:id` (borrar = ocultar de la tienda)
- `PATCH /api/admin/productos/:id`: cambio rápido de `precio`, `stock` y/o `activo` (visible en la tienda)
- `GET /api/admin/pedidos` (filtros: `numero`, `q` = nombre o email del cliente, `estado`), `GET /api/admin/pedidos/:id`, `PATCH /api/admin/pedidos/:id` (cambiar estado)

Todas las rutas que cambian datos esperan JSON (`Content-Type: application/json`).

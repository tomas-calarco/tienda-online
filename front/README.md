# front · tomy.glow

La parte visible de la tienda, hecha con React y Vite.

- `npm install`: descarga las librerías que usa el proyecto (se guardan en `node_modules/`).
- `npm run dev`: levanta la página en modo desarrollo en http://localhost:5173 y la actualiza sola cuando cambia el código.
- `npm run build`: arma la versión final optimizada en `dist/`.

## Tests automáticos (Playwright)

Están en la carpeta `tests/` de la raíz del repo. Abren la tienda en un navegador de verdad (Chromium) y la usan como una persona: abren un producto, lo agregan al carrito, cambian cantidades, revisan que el panel de admin pida sesión y que todo entre en un celular de 375px.

La primera vez, desde la carpeta `tienda-online` (la raíz):

- `npm.cmd install`: descarga Playwright, la herramienta que maneja el navegador (solo sirve para probar, no se publica).
- `npx.cmd playwright install chromium`: descarga el navegador que usan los tests (unos 120 MB, una sola vez).

Para correrlos:

- `npm.cmd run test:e2e`: corre todos los tests. Si el front y la API ya están prendidos los usa; si no, los prende solos.
- `npm.cmd run test:e2e:informe`: abre un informe en el navegador con el resultado (y, si algo falló, una captura de pantalla).

Importante: la base de datos es la misma que la de la página publicada, así que los tests **no** crean pedidos ni cambian productos, y no usan la clave del admin. Si sumás tests nuevos, mantené esa regla.

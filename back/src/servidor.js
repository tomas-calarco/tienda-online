import express from "express";
import { config } from "./config.js";
import { db } from "./db.js";
import { manejarErrores, noEncontrado } from "./middlewares/errores.js";
import { cabecerasSeguras, cors, exigirJson } from "./middlewares/seguridad.js";
import { rutasAdmin } from "./rutas/admin.js";
import { rutasPedidos } from "./rutas/pedidos.js";
import { rutasProductos } from "./rutas/productos.js";

const app = express();

app.disable("x-powered-by"); // no contar qué tecnología usamos
if (config.enProduccion) app.set("trust proxy", 1); // detrás del hosting, para ver la IP real (límite de intentos)

app.use(cabecerasSeguras);
app.use(cors);
app.use(exigirJson);
app.use(express.json({ limit: "100kb" }));

// Si alguien abre http://localhost:3000 en el navegador: esto es solo la API, la tienda es el front
app.get("/", (_req, res) =>
  res.json({ ok: true, mensaje: "API de tomy.glow. Los productos están en /api/productos; la tienda se abre desde el front." }),
);
app.get("/api/salud", (_req, res) => res.json({ ok: true }));
app.use("/api/productos", rutasProductos);
app.use("/api/pedidos", rutasPedidos);
app.use("/api/admin", rutasAdmin);

app.use(noEncontrado);
app.use(manejarErrores);

const servidor = app.listen(config.puerto, () => {
  console.log(`API de tomy.glow andando en http://localhost:${config.puerto}`);
});

// Al cerrar (Ctrl + C), cerramos también la conexión a la base
for (const senal of ["SIGINT", "SIGTERM"]) {
  process.on(senal, () => {
    servidor.close(() => db.$disconnect().finally(() => process.exit(0)));
  });
}

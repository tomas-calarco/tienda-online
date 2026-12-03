// Entrada de la API en Vercel: todo lo que empieza con /api lo atiende esta función
// (ver "rewrites" en vercel.json). Es la misma app de Express que corre en tu compu.
import { app } from "../back/src/app.js";

export default app;

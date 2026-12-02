import { db } from "../db.js";
import { leerCookie, leerToken, NOMBRE_COOKIE } from "../seguridad/sesion.js";

// Protege las rutas del panel: si no hay una sesión válida de admin, responde 401
export async function requiereAdmin(req, res, next) {
  const adminId = leerToken(leerCookie(req, NOMBRE_COOKIE));
  if (!adminId) return res.status(401).json({ error: "Tenés que iniciar sesión." });
  const admin = await db.admin.findUnique({ where: { id: adminId }, select: { id: true, email: true } });
  if (!admin) return res.status(401).json({ error: "Tenés que iniciar sesión." });
  req.admin = admin;
  next();
}

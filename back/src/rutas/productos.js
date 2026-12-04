import { Router } from "express";
import { db } from "../db.js";
import { ErrorConEstado } from "../middlewares/errores.js";
import { vencerSiToca } from "../pagos/pedidos-pagos.js";
import { esquemaFiltros } from "../validaciones.js";

// Rutas públicas de la tienda: cualquiera puede ver los productos activos
export const rutasProductos = Router();

const camposPublicos = {
  slug: true,
  nombre: true,
  descripcion: true,
  precio: true,
  stock: true,
  tipo: true,
  material: true,
  coleccion: true,
  fotos: true,
  creado: true,
};

const ordenes = {
  novedades: { creado: "desc" },
  "precio-asc": { precio: "asc" },
  "precio-desc": { precio: "desc" },
};

// GET /api/productos?tipo=anillo,aro&material=oro&min=0&max=100000&q=perlas&orden=precio-asc
rutasProductos.get("/", async (req, res) => {
  const f = esquemaFiltros.parse(req.query);
  await vencerSiToca(); // si hay pedidos sin pagar vencidos, su stock vuelve antes de mostrarlo
  const productos = await db.producto.findMany({
    where: {
      activo: true,
      ...(f.tipo.length && { tipo: { in: f.tipo } }),
      ...(f.material.length && { material: { in: f.material } }),
      ...((f.min !== undefined || f.max !== undefined) && { precio: { gte: f.min, lte: f.max } }),
      ...(f.q && { nombre: { contains: f.q, mode: "insensitive" } }),
    },
    orderBy: ordenes[f.orden],
    select: camposPublicos,
  });
  res.json(productos);
});

// GET /api/productos/collar-perlas
rutasProductos.get("/:slug", async (req, res) => {
  const producto = await db.producto.findFirst({
    where: { slug: String(req.params.slug), activo: true },
    select: camposPublicos,
  });
  if (!producto) throw new ErrorConEstado(404, "No encontramos ese producto.");
  res.json(producto);
});

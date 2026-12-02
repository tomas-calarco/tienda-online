import { Router } from "express";
import { db } from "../db.js";
import { ErrorConEstado } from "../middlewares/errores.js";
import { esquemaPedido } from "../validaciones.js";

export const rutasPedidos = Router();

// POST /api/pedidos: crea un pedido "pendiente".
// El precio y el total los calcula el servidor con los datos de la base, y el stock se descuenta
// en una transacción: o se guarda todo, o no se guarda nada.
rutasPedidos.post("/", async (req, res) => {
  const datos = esquemaPedido.parse(req.body);

  // Si el mismo producto viene dos veces, juntamos las cantidades
  const cantidades = new Map();
  for (const item of datos.items) cantidades.set(item.slug, (cantidades.get(item.slug) || 0) + item.cantidad);

  const pedido = await db.$transaction(async (tx) => {
    const productos = await tx.producto.findMany({
      where: { slug: { in: [...cantidades.keys()] }, activo: true },
      select: { id: true, slug: true, nombre: true, precio: true },
    });
    if (productos.length !== cantidades.size) {
      throw new ErrorConEstado(400, "Algún producto del carrito ya no está disponible.");
    }

    for (const p of productos) {
      // Descuenta solo si alcanza el stock (lo controla la base, así dos compras al mismo tiempo no se pisan)
      const { count } = await tx.producto.updateMany({
        where: { id: p.id, stock: { gte: cantidades.get(p.slug) } },
        data: { stock: { decrement: cantidades.get(p.slug) } },
      });
      if (count === 0) throw new ErrorConEstado(409, `No hay stock suficiente de ${p.nombre}.`);
    }

    const items = productos.map((p) => ({
      productoId: p.id,
      nombre: p.nombre,
      precioUnitario: p.precio,
      cantidad: cantidades.get(p.slug),
    }));
    const total = items.reduce((suma, i) => suma + i.precioUnitario * i.cantidad, 0);

    return tx.pedido.create({
      data: {
        nombre: datos.nombre,
        email: datos.email,
        telefono: datos.telefono,
        direccion: datos.direccion,
        total,
        items: { create: items },
      },
      select: { id: true, total: true, estado: true },
    });
  });

  res.status(201).json(pedido);
});

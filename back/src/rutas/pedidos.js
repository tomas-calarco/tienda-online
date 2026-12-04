import { createHmac } from "node:crypto";
import { Router } from "express";
import { config } from "../config.js";
import { db } from "../db.js";
import { avisarPedidoNuevo } from "../mails/avisos.js";
import { ErrorConEstado } from "../middlewares/errores.js";
import { crearOrden } from "../pagos/mercadopago.js";
import { cancelarPendiente, vencerSiToca } from "../pagos/pedidos-pagos.js";
import { tienda } from "../tienda.js";
import { esquemaPedido } from "../validaciones.js";

export const rutasPedidos = Router();

const PEDIDOS_POR_HORA = 5;

// Huella de la conexión: un código sacado de la IP con la clave del servidor.
// Sirve para contar pedidos por conexión sin guardar la IP de nadie.
const huella = (ip) => createHmac("sha256", config.secretoSesion).update(String(ip)).digest("hex").slice(0, 32);

// POST /api/pedidos: crea un pedido "pendiente".
// El precio y el total los calcula el servidor con los datos de la base, y el stock se descuenta
// en una transacción: o se guarda todo, o no se guarda nada.
// Con Mercado Pago, además arma el checkout y devuelve la dirección para pagar.
// Después se manda la confirmación al cliente y el aviso a la tienda.
rutasPedidos.post("/", async (req, res) => {
  const datos = esquemaPedido.parse(req.body);
  const conMercadoPago = datos.metodoPago === "mercadopago";
  if (conMercadoPago && !config.mercadoPago.activo) {
    throw new ErrorConEstado(503, "Mercado Pago no está disponible en este momento. Podés pagar con transferencia.");
  }

  // Límite de pedidos por conexión, para que nadie reserve todo el stock con pedidos falsos
  const origen = huella(req.ip);
  const recientes = await db.pedido.count({ where: { origen, creado: { gte: new Date(Date.now() - 60 * 60 * 1000) } } });
  if (recientes >= PEDIDOS_POR_HORA) {
    throw new ErrorConEstado(429, "Hiciste muchos pedidos seguidos. Esperá una hora y probá de nuevo, o escribinos y te ayudamos.");
  }

  await vencerSiToca(); // si hay pedidos vencidos, su stock vuelve antes de revisar este

  // Si el mismo producto viene dos veces, juntamos las cantidades
  const cantidades = new Map();
  for (const item of datos.items) cantidades.set(item.slug, (cantidades.get(item.slug) || 0) + item.cantidad);

  let pedido = await db.$transaction(async (tx) => {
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
        entrega: datos.entrega,
        direccion: datos.direccion,
        metodoPago: datos.metodoPago,
        total,
        venceEl: new Date(Date.now() + tienda.vencimiento[datos.metodoPago]),
        origen,
        items: { create: items },
      },
      include: { items: true },
    });
  });

  let urlPago = null;
  if (conMercadoPago) {
    try {
      const orden = await crearOrden(pedido);
      urlPago = orden.url;
      pedido = await db.pedido.update({ where: { id: pedido.id }, data: { mpOrdenId: orden.id }, include: { items: true } });
    } catch (error) {
      // Sin checkout no se puede pagar: deshacemos el pedido (el stock vuelve) y avisamos
      console.error(`No se pudo armar el pago del pedido ${pedido.id}: ${error.message}`);
      await cancelarPendiente(pedido.id);
      throw new ErrorConEstado(502, "No pudimos conectarnos con Mercado Pago. Probá de nuevo en un rato o elegí transferencia.");
    }
  }

  await avisarPedidoNuevo(pedido, { urlPago }); // nunca tira error: si falla un mail, el pedido igual queda hecho
  res.status(201).json({
    id: pedido.id,
    total: pedido.total,
    estado: pedido.estado,
    entrega: pedido.entrega,
    metodoPago: pedido.metodoPago,
    venceEl: pedido.venceEl,
    urlPago,
    ordenId: pedido.mpOrdenId ?? null, // la página de vuelta lo usa para consultar el pago
    ...(pedido.metodoPago === "transferencia" && { transferencia: tienda.transferencia }),
  });
});

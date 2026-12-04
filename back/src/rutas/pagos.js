import { timingSafeEqual } from "node:crypto";
import { Router } from "express";
import { config } from "../config.js";
import { db } from "../db.js";
import { ErrorConEstado } from "../middlewares/errores.js";
import { buscarOrden, ErrorMercadoPago, firmaValida } from "../pagos/mercadopago.js";
import { registrarOrden, vencerPedidos } from "../pagos/pedidos-pagos.js";
import { esquemaVerificarPago } from "../validaciones.js";

export const rutasPagos = Router();

const idOrdenValido = (id) => /^[A-Za-z0-9]{1,64}$/.test(id);

// POST /api/pagos/mercadopago: el aviso (webhook) que manda Mercado Pago cuando cambia una orden.
// La dirección se configura en tu aplicación de Mercado Pago (Webhooks > evento "Order").
// No le creemos al aviso: con el id de la orden le preguntamos a Mercado Pago cómo está, y recién ahí actuamos.
rutasPagos.post("/mercadopago", async (req, res) => {
  const tipo = req.body?.type ?? req.query.type;
  const idOrden = String(req.query["data.id"] ?? req.body?.data?.id ?? "");
  // Solo nos interesan los avisos de órdenes; el resto se responde "recibido" para que no los reintente
  if (tipo !== "order" || !idOrdenValido(idOrden)) return res.json({ ok: true });
  if (!config.mercadoPago.activo) return res.status(503).json({ error: "Mercado Pago no está configurado." });
  if (!firmaValida(req, idOrden)) return res.status(401).json({ error: "Firma inválida." });

  try {
    const orden = await buscarOrden(idOrden);
    if (orden) await registrarOrden(orden);
    res.json({ ok: true });
  } catch (error) {
    // Respondemos con error para que Mercado Pago vuelva a avisar más tarde
    console.error(`Aviso de Mercado Pago (orden ${idOrden}): ${error.message}`);
    res.status(500).json({ error: "No se pudo procesar el aviso." });
  }
});

// POST /api/pagos/verificar { pedido, orden }: lo llama la página de vuelta de Mercado Pago.
// En tu compu el aviso de Mercado Pago no llega (localhost no es público), así que el pago se confirma acá también.
// Solo responde si esa orden es la de ese pedido: sin el id de la orden (que es imposible de adivinar) no se ven pedidos ajenos.
rutasPagos.post("/verificar", async (req, res) => {
  const { pedido: idPedido, orden: idOrden } = esquemaVerificarPago.parse(req.body);
  if (!config.mercadoPago.activo) throw new ErrorConEstado(503, "Mercado Pago no está disponible en este momento.");

  const guardado = await db.pedido.findUnique({ where: { id: idPedido }, select: { mpOrdenId: true } });
  if (!guardado || guardado.mpOrdenId !== idOrden) throw new ErrorConEstado(404, "No encontramos ese pago.");

  let orden;
  try {
    orden = await buscarOrden(idOrden);
  } catch (error) {
    if (error instanceof ErrorMercadoPago) {
      console.error(error.message);
      throw new ErrorConEstado(502, "No pudimos consultar tu pago a Mercado Pago. Probá recargar la página en un rato.");
    }
    throw error;
  }
  if (!orden) throw new ErrorConEstado(404, "No encontramos ese pago.");

  // El cliente ya volvió: si el pago se rechazó, liberamos la reserva (su carrito sigue en el navegador para reintentar)
  const pedido = (await registrarOrden(orden, { cancelarSiFallo: true })) ?? (await db.pedido.findUnique({ where: { id: idPedido } }));
  res.json({ pedido: pedido.id, estado: pedido.estado, total: pedido.total, entrega: pedido.entrega, pago: orden.status });
});

// GET /api/pagos/vencer: el cron diario de Vercel. Cancela los pedidos vencidos que nadie revisó en el día.
// Vercel manda la clave CRON_SECRET en el encabezado Authorization; sin esa clave, no hace nada.
rutasPagos.get("/vencer", async (req, res) => {
  const secreto = config.secretoCron;
  const recibido = Buffer.from(String(req.get("authorization") ?? ""));
  const esperado = Buffer.from(`Bearer ${secreto}`);
  if (!secreto || recibido.length !== esperado.length || !timingSafeEqual(recibido, esperado)) {
    return res.status(401).json({ error: "No autorizado." });
  }
  res.json(await vencerPedidos());
});

import { config } from "../config.js";
import { db } from "../db.js";
import { avisarPagoAprobado, avisarPagoDePedidoCancelado } from "../mails/avisos.js";
import { buscarOrdenPagadaDe, estaPagada } from "./mercadopago.js";

// Lo que pasa con un pedido cuando se paga o cuando vence.
// Todo está pensado para poder repetirse sin problema: si Mercado Pago avisa dos veces el mismo pago,
// o dos cosas intentan vencer el mismo pedido a la vez, el resultado es el mismo que si pasara una sola vez.

// Cancela un pedido pendiente y devuelve las unidades al stock. Devuelve true si lo canceló.
export async function cancelarPendiente(id) {
  return db.$transaction(async (tx) => {
    // Solo si sigue pendiente: si ya se pagó o ya se canceló, no hace nada
    const { count } = await tx.pedido.updateMany({ where: { id, estado: "pendiente" }, data: { estado: "cancelado" } });
    if (count === 0) return false;
    const items = await tx.pedidoItem.findMany({ where: { pedidoId: id } });
    for (const item of items) {
      await tx.producto.update({ where: { id: item.productoId }, data: { stock: { increment: item.cantidad } } });
    }
    return true;
  });
}

// Recibe una orden de Mercado Pago (consultada a su API, nunca lo que manda el navegador) y la aplica a su pedido.
// - Pagada ("processed / accredited"): el pedido pasa a Pagado.
// - Cancelada o vencida sin pago ("canceled"): el pedido se cancela y el stock vuelve al toque.
// - Rechazada ("failed"): solo se cancela si el cliente ya volvió a la tienda (cancelarSiFallo), porque mientras
//   sigue en Mercado Pago puede probar con otra tarjeta. Si no vuelve, se cancela solo al vencer.
// - Cualquier otro estado (creada, en proceso): el pedido sigue esperando.
// Devuelve el pedido actualizado, o null si la orden no corresponde a ningún pedido.
export async function registrarOrden(orden, { cancelarSiFallo = false } = {}) {
  const id = Number(orden?.external_reference);
  if (!Number.isInteger(id) || id <= 0) return null;
  const pedido = await db.pedido.findUnique({ where: { id }, include: { items: true } });
  if (!pedido) return null;
  // La orden tiene que ser la que armamos para este pedido
  if (pedido.mpOrdenId && orden.id !== pedido.mpOrdenId) return pedido;

  if (orden.status === "canceled" || (orden.status === "failed" && cancelarSiFallo)) {
    if (await cancelarPendiente(id)) return { ...pedido, estado: "cancelado" };
    return pedido;
  }
  if (!estaPagada(orden)) return pedido;

  // Tiene que ser en pesos, por el total que calculó el servidor, y lo pagado tiene que cubrirlo
  // (si paga en cuotas con interés, lo pagado puede ser más que el total: el interés lo cobra Mercado Pago)
  if (
    orden.currency !== "ARS" ||
    Math.round(Number(orden.total_amount)) !== pedido.total ||
    !(Number(orden.total_paid_amount) >= pedido.total)
  ) {
    console.error(`Orden ${orden.id} del pedido ${id}: el monto pagado no coincide con el total. No se marca como pagado.`);
    return pedido;
  }

  // Guardamos el número del pago (el que se ve en tu cuenta de Mercado Pago); si no viene, el de la orden
  const pago = orden.transactions?.payments?.find((p) => p.status === "processed") ?? orden.transactions?.payments?.[0];
  const idPago = String(pago?.id ?? orden.id);
  try {
    const { count } = await db.pedido.updateMany({
      where: { id, estado: "pendiente" },
      data: { estado: "pagado", mpPagoId: idPago, venceEl: null },
    });
    if (count === 1) {
      const pagado = { ...pedido, estado: "pagado", mpPagoId: idPago };
      await avisarPagoAprobado(pagado);
      return pagado;
    }
    // Caso raro: se pagó un pedido que ya estaba cancelado (por ejemplo, vencido justo en ese momento).
    // No lo reactivamos solos (el stock pudo venderse): avisamos una sola vez a la tienda para que lo resuelva.
    if (pedido.estado === "cancelado") {
      const { count: primeraVez } = await db.pedido.updateMany({ where: { id, mpPagoId: null }, data: { mpPagoId: idPago } });
      if (primeraVez === 1) await avisarPagoDePedidoCancelado(pedido, idPago);
    }
  } catch (error) {
    if (error.code !== "P2002") throw error; // P2002 = ese pago ya estaba registrado en otro pedido: lo ignoramos
  }
  return db.pedido.findUnique({ where: { id }, include: { items: true } });
}

// Cancela los pedidos pendientes que ya vencieron y devuelve su stock.
// Antes de cancelar uno de Mercado Pago, pregunta si se llegó a pagar (por si el aviso no llegó).
export async function vencerPedidos() {
  const vencidos = await db.pedido.findMany({
    where: { estado: "pendiente", venceEl: { lt: new Date() } },
    select: { id: true, metodoPago: true, mpOrdenId: true, creado: true },
    orderBy: { venceEl: "asc" },
    take: 50,
  });
  let cancelados = 0;
  for (const pedido of vencidos) {
    try {
      if (pedido.metodoPago === "mercadopago" && pedido.mpOrdenId && config.mercadoPago.activo) {
        const orden = await buscarOrdenPagadaDe(pedido);
        if (orden) {
          await registrarOrden(orden);
          continue;
        }
      }
      if (await cancelarPendiente(pedido.id)) cancelados++;
    } catch (error) {
      // Si Mercado Pago no responde, este pedido se revisa la próxima vez
      console.error(`No se pudo revisar el vencimiento del pedido ${pedido.id}: ${error.message}`);
    }
  }
  return { revisados: vencidos.length, cancelados };
}

// Vercel (plan gratis) solo deja un cron por día, así que además vencemos "de paso":
// al crear un pedido o al listar productos y pedidos. Para no consultar la base en cada visita, como mucho una vez por minuto.
let ultimaRevision = 0;
export async function vencerSiToca() {
  if (Date.now() - ultimaRevision < 60_000) return;
  ultimaRevision = Date.now();
  try {
    await vencerPedidos();
  } catch (error) {
    console.error(`No se pudieron revisar los pedidos vencidos: ${error.message}`);
  }
}

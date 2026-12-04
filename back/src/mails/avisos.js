import { config } from "../config.js";
import { enviarMail } from "./enviar.js";
import {
  mailAvisoPagoAprobado,
  mailAvisoPagoDePedidoCancelado,
  mailAvisoPedidoNuevo,
  mailListoParaRetirar,
  mailPagoConfirmado,
  mailPedidoCancelado,
  mailPedidoDespachado,
  mailPedidoRecibido,
} from "./plantillas.js";

// Qué mails se mandan en cada momento. Las rutas esperan a que terminen (en Vercel, si respondemos
// antes, la función se apaga y el mail no sale), pero un error en un mail nunca frena el pedido.

const cliente = (pedido) => ({ email: pedido.email, nombre: pedido.nombre });

// Pedido nuevo: confirmación al cliente (con cómo pagar) + aviso a la tienda
export async function avisarPedidoNuevo(pedido, { urlPago } = {}) {
  const [alCliente, aLaTienda] = await Promise.all([
    enviarMail({ para: cliente(pedido), ...mailPedidoRecibido(pedido, { urlPago }) }),
    enviarMail({
      para: { email: config.mails.avisos },
      responderA: { email: pedido.email, name: pedido.nombre }, // al responder, le escribís al cliente
      ...mailAvisoPedidoNuevo(pedido),
    }),
  ]);
  return { alCliente, aLaTienda };
}

// Mercado Pago aprobó un pago: confirmación al cliente + aviso a la tienda para que lo prepare
export async function avisarPagoAprobado(pedido) {
  await Promise.all([
    enviarMail({ para: cliente(pedido), ...mailPagoConfirmado(pedido) }),
    enviarMail({ para: { email: config.mails.avisos }, responderA: { email: pedido.email, name: pedido.nombre }, ...mailAvisoPagoAprobado(pedido) }),
  ]);
}

// Se pagó un pedido que ya estaba cancelado: solo a la tienda, para que lo resuelva a mano
export function avisarPagoDePedidoCancelado(pedido, idPago) {
  return enviarMail({ para: { email: config.mails.avisos }, ...mailAvisoPagoDePedidoCancelado(pedido, idPago) });
}

// Cambio de estado desde el panel. Devuelve qué pasó con el mail, o null si ese estado no lleva mail.
export async function avisarCambioDeEstado(pedido, estadoAnterior) {
  if (pedido.estado === estadoAnterior) return null;
  let plantilla = null;
  if (pedido.estado === "pagado") plantilla = mailPagoConfirmado;
  if (pedido.estado === "enviado") plantilla = mailPedidoDespachado;
  if (pedido.estado === "listo_para_retirar") plantilla = mailListoParaRetirar;
  if (pedido.estado === "cancelado") plantilla = mailPedidoCancelado;
  if (!plantilla) return null;
  return enviarMail({ para: cliente(pedido), ...plantilla(pedido) });
}

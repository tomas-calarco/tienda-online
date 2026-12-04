import { config } from "../config.js";
import { enviarMail } from "./enviar.js";
import {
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

// Pedido nuevo: confirmación al cliente + aviso a la tienda
export async function avisarPedidoNuevo(pedido) {
  const [alCliente, aLaTienda] = await Promise.all([
    enviarMail({ para: cliente(pedido), ...mailPedidoRecibido(pedido) }),
    enviarMail({
      para: { email: config.mails.avisos },
      responderA: { email: pedido.email, name: pedido.nombre }, // al responder, le escribís al cliente
      ...mailAvisoPedidoNuevo(pedido),
    }),
  ]);
  return { alCliente, aLaTienda };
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

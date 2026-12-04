import { config } from "../config.js";
import { tienda } from "../tienda.js";

// El contenido de cada mail, en HTML (con estilos en línea, que es lo que entienden los programas de mail)
// y en texto plano (para los que no muestran HTML). Todo dato que viene del cliente se "escapa"
// para que no se pueda meter código en el mail.

const escapar = (valor) =>
  String(valor ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const precio = (n) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);

const textoMetodo = { mercadopago: "Mercado Pago", tarjeta: "tarjeta de crédito o débito", transferencia: "transferencia bancaria" };

// Colores del DESIGN.md
const c = { crema: "#F6F1E7", cremaProfundo: "#EDE4D3", negro: "#141210", gris: "#6B6359", linea: "#D9CFBD", dorado: "#7A5A2B" };

function armar({ titulo, intro, cuerpo, boton }) {
  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapar(titulo)}</title></head>
<body style="margin:0;padding:0;background:${c.crema};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${c.crema};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:Helvetica,Arial,sans-serif;color:${c.negro};font-size:16px;line-height:1.6;">
<tr><td style="padding-bottom:24px;border-bottom:1px solid ${c.linea};font-family:Georgia,'Times New Roman',serif;font-size:24px;letter-spacing:0.02em;">tomy<span style="color:${c.dorado};">.</span>glow</td></tr>
<tr><td style="padding-top:28px;">
<h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:28px;line-height:1.2;">${escapar(titulo)}</h1>
<p style="margin:0 0 24px;">${intro}</p>
${cuerpo}
${boton ? `<p style="margin:28px 0 0;"><a href="${escapar(boton.url)}" style="display:inline-block;background:${c.negro};color:${c.crema};text-decoration:none;padding:12px 24px;border-radius:2px;font-size:14px;letter-spacing:0.08em;text-transform:uppercase;">${escapar(boton.texto)}</a></p>` : ""}
</td></tr>
<tr><td style="padding-top:32px;margin-top:32px;border-top:1px solid ${c.linea};color:${c.gris};font-size:13px;">
${escapar(tienda.nombre)} · Joyas de oro y plata<br>Si tenés alguna duda, respondé este mail.
</td></tr>
</table></td></tr></table></body></html>`;
  return html;
}

function tablaItems(pedido) {
  const filas = pedido.items
    .map(
      (i) => `<tr>
<td style="padding:8px 0;border-bottom:1px solid ${c.linea};">${escapar(i.nombre)} <span style="color:${c.gris};">× ${i.cantidad}</span></td>
<td align="right" style="padding:8px 0;border-bottom:1px solid ${c.linea};white-space:nowrap;">${precio(i.precioUnitario * i.cantidad)}</td>
</tr>`,
    )
    .join("");
  const aclaracion = pedido.entrega === "envio" ? ` <span style="color:${c.gris};font-weight:normal;">(envío gratis)</span>` : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
${filas}
<tr><td style="padding:12px 0 0;font-weight:bold;">Total${aclaracion}</td><td align="right" style="padding:12px 0 0;font-weight:bold;">${precio(pedido.total)}</td></tr>
</table>`;
}

const itemsTexto = (pedido) =>
  pedido.items.map((i) => `- ${i.nombre} x ${i.cantidad}: ${precio(i.precioUnitario * i.cantidad)}`).join("\n") +
  `\nTotal${pedido.entrega === "envio" ? " (envío gratis)" : ""}: ${precio(pedido.total)}`;

const caja = (contenido) =>
  `<div style="background:${c.cremaProfundo};padding:16px 20px;margin:0 0 24px;">${contenido}</div>`;

function entregaHtml(pedido) {
  return pedido.entrega === "retiro"
    ? caja(`<strong>Retiro en el local</strong><br>${escapar(tienda.retiro.direccion)}<br>${escapar(tienda.retiro.horario)}`)
    : caja(`<strong>Envío a domicilio</strong><br>${escapar(pedido.direccion)}`);
}

const entregaTexto = (pedido) =>
  pedido.entrega === "retiro"
    ? `Retiro en el local: ${tienda.retiro.direccion} (${tienda.retiro.horario})`
    : `Envío a: ${pedido.direccion}`;

const pie = `\n\n${tienda.nombre} · Si tenés alguna duda, respondé este mail.`;

const hora = (fecha) =>
  new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short", hourCycle: "h23", timeZone: "America/Argentina/Buenos_Aires" }).format(new Date(fecha)) + " h";

// Cómo pagar, según el método elegido. Devuelve { html, texto, boton }
function instruccionesDePago(pedido, urlPago) {
  if (pedido.metodoPago === "transferencia") {
    const t = tienda.transferencia;
    const datos = [
      ["Titular", t.titular],
      ["Banco", t.banco],
      ["CBU", t.cbu],
      ["Alias", t.alias],
      ["Monto", precio(pedido.total)],
    ];
    const comprobante = `Enviá el comprobante por WhatsApp al ${t.whatsapp} indicando tu número de pedido (n.º ${pedido.id}). Apenas lo recibamos, marcamos el pedido como pagado y te avisamos por mail.`;
    const plazo = `Tu pedido queda reservado hasta el ${hora(pedido.venceEl)}. Si para entonces no recibimos el pago, se cancela solo.`;
    return {
      html:
        `<p style="margin:0 0 12px;"><strong>Pagá por transferencia bancaria</strong> con estos datos:</p>` +
        caja(datos.map(([k, v]) => `<strong>${k}:</strong> ${escapar(v)}`).join("<br>")) +
        `<p style="margin:0 0 12px;">${escapar(comprobante)}</p><p style="margin:0;color:${c.gris};">${escapar(plazo)}</p>`,
      texto: `Pagá por transferencia bancaria con estos datos:\n${datos.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${comprobante}\n${plazo}`,
    };
  }
  if (pedido.metodoPago === "mercadopago") {
    const aviso = pedido.venceEl
      ? `Si todavía no completaste el pago, tenés tiempo hasta el ${hora(pedido.venceEl)}. Después, el pedido se cancela solo.`
      : "Te avisamos por mail apenas se acredite el pago.";
    return {
      html: `<p style="margin:0;">Elegiste pagar con Mercado Pago. ${escapar(aviso)}</p>`,
      texto: `Elegiste pagar con Mercado Pago. ${aviso}${urlPago ? `\nPagar: ${urlPago}` : ""}`,
      boton: urlPago ? { texto: "Pagar con Mercado Pago", url: urlPago } : undefined,
    };
  }
  const metodo = textoMetodo[pedido.metodoPago];
  const texto = `${metodo ? `Elegiste pagar con ${metodo}. ` : ""}Te vamos a escribir para coordinar el pago; mientras tanto, tu pedido queda reservado.`;
  return { html: `<p style="margin:0;">${escapar(texto)}</p>`, texto };
}

// 1. Al cliente, apenas hace el pedido (con los datos para pagar)
export function mailPedidoRecibido(pedido, { urlPago } = {}) {
  const pago = instruccionesDePago(pedido, urlPago);
  const titulo = `Recibimos tu pedido n.º ${pedido.id}`;
  return {
    asunto: `${titulo} · ${tienda.nombre}`,
    html: armar({
      titulo,
      intro: `¡Gracias, ${escapar(pedido.nombre)}! Este es el detalle de tu compra.`,
      cuerpo: `${tablaItems(pedido)}${entregaHtml(pedido)}${pago.html}`,
      boton: pago.boton,
    }),
    texto: `${titulo}\n\n¡Gracias, ${pedido.nombre}! Este es el detalle de tu compra.\n\n${itemsTexto(pedido)}\n\n${entregaTexto(pedido)}\n\n${pago.texto}${pie}`,
  };
}

// 2. A la tienda, cada vez que entra un pedido
export function mailAvisoPedidoNuevo(pedido) {
  const metodo = textoMetodo[pedido.metodoPago] ?? "sin dato";
  const titulo = `Nuevo pedido n.º ${pedido.id}`;
  const datos = [
    ["Cliente", pedido.nombre],
    ["Email", pedido.email],
    ["Teléfono", pedido.telefono],
    ["Entrega", pedido.entrega === "retiro" ? "Retira en el local" : `Envío a ${pedido.direccion}`],
    ["Quiere pagar con", metodo],
  ];
  const url = `${config.urlFront}/admin/pedidos`;
  return {
    asunto: `${titulo} · ${precio(pedido.total)}`,
    html: armar({
      titulo,
      intro: "Entró un pedido en la tienda. Respondiendo este mail le escribís directamente al cliente.",
      cuerpo:
        caja(datos.map(([k, v]) => `<strong>${k}:</strong> ${escapar(v)}`).join("<br>")) + tablaItems(pedido),
      boton: { texto: "Ver en el panel", url },
    }),
    texto: `${titulo}\n\n${datos.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${itemsTexto(pedido)}\n\nVer en el panel: ${url}`,
  };
}

// 2b. A la tienda, cuando Mercado Pago aprueba un pago: hay que preparar el pedido
export function mailAvisoPagoAprobado(pedido) {
  const titulo = `Pago aprobado: pedido n.º ${pedido.id}`;
  const url = `${config.urlFront}/admin/pedidos`;
  const detalle = `${pedido.nombre} pagó ${precio(pedido.total)} con Mercado Pago (pago n.º ${pedido.mpPagoId}). ${pedido.entrega === "retiro" ? "Retira en el local." : `Envío a ${pedido.direccion}.`}`;
  return {
    asunto: `${titulo} · ${precio(pedido.total)}`,
    html: armar({ titulo, intro: escapar(detalle), cuerpo: tablaItems(pedido), boton: { texto: "Ver en el panel", url } }),
    texto: `${titulo}\n\n${detalle}\n\n${itemsTexto(pedido)}\n\nVer en el panel: ${url}`,
  };
}

// 2c. A la tienda, en el caso raro de que se pague un pedido que ya estaba cancelado
export function mailAvisoPagoDePedidoCancelado(pedido, idPago) {
  const titulo = `Revisar: se pagó el pedido cancelado n.º ${pedido.id}`;
  const detalle = `Mercado Pago aprobó el pago n.º ${idPago} (${precio(pedido.total)}) de un pedido que ya estaba cancelado, probablemente porque venció justo mientras pagaba. Si hay stock, reactivalo desde el panel; si no, devolvé el dinero desde tu cuenta de Mercado Pago y avisale a ${pedido.nombre} (${pedido.email}).`;
  return {
    asunto: titulo,
    html: armar({ titulo, intro: escapar(detalle), cuerpo: tablaItems(pedido), boton: { texto: "Ver en el panel", url: `${config.urlFront}/admin/pedidos` } }),
    texto: `${titulo}\n\n${detalle}\n\n${itemsTexto(pedido)}`,
  };
}

// 3. Al cliente, cuando se confirma el pago (Mercado Pago lo aprueba o en el panel se marca "Pagado")
export function mailPagoConfirmado(pedido) {
  const titulo = `Confirmamos el pago de tu pedido n.º ${pedido.id}`;
  const sigue =
    pedido.entrega === "retiro"
      ? "Ya lo estamos preparando. Te avisamos por mail cuando esté listo para retirar."
      : "Ya lo estamos preparando. Te avisamos por mail cuando lo despachemos.";
  return {
    asunto: `${titulo} · ${tienda.nombre}`,
    html: armar({
      titulo,
      intro: `¡Gracias, ${escapar(pedido.nombre)}! Recibimos tu pago de ${precio(pedido.total)}.`,
      cuerpo: `<p style="margin:0 0 24px;">${sigue}</p>${tablaItems(pedido)}`,
    }),
    texto: `${titulo}\n\n¡Gracias, ${pedido.nombre}! Recibimos tu pago de ${precio(pedido.total)}.\n${sigue}\n\n${itemsTexto(pedido)}${pie}`,
  };
}

// 4a. Al cliente, cuando se marca "Enviado" (pedidos con envío)
export function mailPedidoDespachado(pedido) {
  const titulo = `Tu pedido n.º ${pedido.id} está en camino`;
  return {
    asunto: `${titulo} · ${tienda.nombre}`,
    html: armar({
      titulo,
      intro: `${escapar(pedido.nombre)}, ya despachamos tu pedido. Lo vas a recibir en:`,
      cuerpo: `${entregaHtml(pedido)}${tablaItems(pedido)}`,
    }),
    texto: `${titulo}\n\n${pedido.nombre}, ya despachamos tu pedido.\n${entregaTexto(pedido)}\n\n${itemsTexto(pedido)}${pie}`,
  };
}

// 4b. Al cliente, cuando se marca "Listo para retirar" (pedidos con retiro)
export function mailListoParaRetirar(pedido) {
  const titulo = `Tu pedido n.º ${pedido.id} está listo para retirar`;
  const recordatorio = `Cuando vengas, decinos tu número de pedido (n.º ${pedido.id}).`;
  return {
    asunto: `${titulo} · ${tienda.nombre}`,
    html: armar({
      titulo,
      intro: `${escapar(pedido.nombre)}, ya podés pasar a buscarlo.`,
      cuerpo: `${entregaHtml(pedido)}<p style="margin:0 0 24px;">${escapar(recordatorio)}</p>${tablaItems(pedido)}`,
    }),
    texto: `${titulo}\n\n${pedido.nombre}, ya podés pasar a buscarlo.\n${entregaTexto(pedido)}\n${recordatorio}\n\n${itemsTexto(pedido)}${pie}`,
  };
}

// 5. Al cliente, cuando en el panel se marca "Cancelado"
export function mailPedidoCancelado(pedido) {
  const titulo = `Cancelamos tu pedido n.º ${pedido.id}`;
  const ayuda = "Si no esperabas esta cancelación o ya habías pagado, respondé este mail y lo resolvemos.";
  return {
    asunto: `${titulo} · ${tienda.nombre}`,
    html: armar({
      titulo,
      intro: `${escapar(pedido.nombre)}, tu pedido quedó cancelado.`,
      cuerpo: `${tablaItems(pedido)}<p style="margin:0;">${escapar(ayuda)}</p>`,
    }),
    texto: `${titulo}

${pedido.nombre}, tu pedido quedó cancelado.

${itemsTexto(pedido)}

${ayuda}${pie}`,
  };
}

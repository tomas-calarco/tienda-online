import { createHmac, timingSafeEqual } from "node:crypto";
import { config } from "../config.js";
import { tienda } from "../tienda.js";

// Habla con la API de Orders de Mercado Pago (Checkout Pro) con fetch, sin librerías extra.
// Docs: https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-orders/create-order
// El token (MP_ACCESS_TOKEN) solo vive en el servidor: el navegador nunca lo ve.
//
// Cómo funciona: por cada pedido armamos una "orden" en Mercado Pago con el total, los productos, el vencimiento
// y las direcciones de vuelta. La orden trae un link (checkout_url) donde el cliente paga.
// Una orden está pagada cuando su estado es "processed" y el detalle "accredited".

const API = "https://api.mercadopago.com";

export class ErrorMercadoPago extends Error {}

async function pedirMp(ruta, { metodo = "GET", datos, idempotencia } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`${API}${ruta}`, {
      method: metodo,
      headers: {
        Authorization: `Bearer ${config.mercadoPago.token}`,
        accept: "application/json",
        ...(datos && { "Content-Type": "application/json" }),
        // Si el mismo pedido de creación se manda dos veces (por ejemplo, un reintento), Mercado Pago no crea dos órdenes
        ...(idempotencia && { "X-Idempotency-Key": idempotencia }),
      },
      body: datos ? JSON.stringify(datos) : undefined,
      signal: AbortSignal.timeout(10000), // si tarda más de 10 segundos, no esperamos más
    });
  } catch (error) {
    throw new ErrorMercadoPago(`No se pudo conectar con Mercado Pago: ${error.message}`);
  }
  const cuerpo = await respuesta.json().catch(() => ({}));
  if (respuesta.status === 404) return null;
  if (!respuesta.ok) {
    // Solo anotamos el código y el motivo, nunca el token
    const detalle = cuerpo.errors?.map((e) => `${e.code}: ${e.message}`).join("; ") || cuerpo.message || cuerpo.error || "sin detalle";
    throw new ErrorMercadoPago(`Mercado Pago respondió ${respuesta.status}: ${detalle}`);
  }
  return cuerpo;
}

// Los montos van como texto con dos decimales ("78000.00")
const monto = (pesos) => `${pesos}.00`;

// Las direcciones de vuelta automática solo sirven si son públicas (https). En tu compu (http://localhost)
// Mercado Pago no puede avisarnos: por eso la página de vuelta también confirma el pago (ver rutas/pagos.js).
const esPublica = () => config.urlFront.startsWith("https://");

// Arma la orden de Checkout Pro con los precios que guardó el servidor en el pedido.
// Devuelve { id, url }: url es la página de pago a la que mandamos al cliente.
export async function crearOrden(pedido) {
  const vuelta = `${config.urlFront}/pago/resultado`;
  const minutos = Math.max(1, Math.round((new Date(pedido.venceEl) - Date.now()) / 60000));
  const orden = await pedirMp("/v1/orders", {
    metodo: "POST",
    idempotencia: `tomyglow-pedido-${pedido.id}`,
    datos: {
      type: "online",
      processing_mode: "manual", // lo que pide la documentación para Checkout Pro
      external_reference: String(pedido.id), // así, cuando llega un pago, sabemos de qué pedido es
      total_amount: monto(pedido.total),
      description: `Pedido n.º ${pedido.id} · ${tienda.nombre}`,
      expiration_time: `PT${minutos}M`, // la orden vence junto con la reserva del pedido (30 minutos)
      items: pedido.items.map((i) => ({
        external_code: String(i.productoId),
        title: i.nombre,
        quantity: i.cantidad,
        unit_price: monto(i.precioUnitario),
      })),
      config: {
        online: {
          success_url: vuelta,
          failure_url: vuelta,
          pending_url: vuelta,
          ...(esPublica() && { auto_return: "approved" }), // si se aprueba, vuelve solo a la tienda
        },
        // Sin pagos en efectivo (Rapipago, Pago Fácil): se acreditan días después y la reserva dura 30 minutos
        payment_method: { not_allowed_types: ["ticket", "atm"] },
      },
    },
  });
  return { id: orden.id, url: orden.checkout_url };
}

// Trae una orden por su id. Devuelve null si no existe.
export function buscarOrden(id) {
  return pedirMp(`/v1/orders/${encodeURIComponent(id)}`);
}

// Busca si un pedido tiene una orden pagada (por si el aviso de Mercado Pago no llegó).
// La búsqueda pide un rango de fechas: desde un rato antes de crear el pedido hasta ahora.
export async function buscarOrdenPagadaDe(pedido) {
  const desde = new Date(new Date(pedido.creado).getTime() - 60 * 60 * 1000).toISOString();
  const hasta = new Date().toISOString();
  const parametros = new URLSearchParams({ begin_date: desde, end_date: hasta, external_reference: String(pedido.id), status: "processed" });
  const resultado = await pedirMp(`/v1/orders?${parametros}`);
  return resultado?.data?.find((o) => estaPagada(o)) ?? null;
}

export const estaPagada = (orden) => orden?.status === "processed" && orden?.status_detail === "accredited";

// Comprueba la firma de un aviso (webhook): que lo mandó Mercado Pago y no cualquiera.
// https://www.mercadopago.com.ar/developers/es/docs/your-integrations/notifications/webhooks
export function firmaValida(req, idDato) {
  const secreto = config.mercadoPago.secretoWebhook;
  if (!secreto) return true; // sin clave configurada no se comprueba (igual cada orden se consulta a Mercado Pago)
  const firma = String(req.get("x-signature") ?? "");
  const partes = Object.fromEntries(firma.split(",").map((p) => p.split("=").map((x) => x.trim())));
  if (!partes.ts || !partes.v1) return false;
  const idRequest = req.get("x-request-id");
  const id = /^[a-z0-9]+$/i.test(idDato) ? idDato.toLowerCase() : idDato;
  const manifiesto = `id:${id};${idRequest ? `request-id:${idRequest};` : ""}ts:${partes.ts};`;
  const esperada = createHmac("sha256", secreto).update(manifiesto).digest("hex");
  const a = Buffer.from(esperada);
  const b = Buffer.from(partes.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}

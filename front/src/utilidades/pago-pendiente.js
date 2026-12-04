// Guarda en esta pestaña el último pedido que se fue a pagar a Mercado Pago,
// para poder ofrecer "Intentar de nuevo" si el pago no se completa.
// Solo se guarda el número de pedido, el total, el vencimiento, la orden de Mercado Pago y la dirección de pago: nada personal.

const CLAVE = "tomyglow-pago-pendiente";

// Solo mandamos al cliente a páginas de Mercado Pago (https y su dominio)
export function esUrlDeMercadoPago(url) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && /(^|\.)mercadopago\.com(\.ar)?$/.test(hostname);
  } catch {
    return false;
  }
}

export function guardarPagoPendiente({ id, total, venceEl, urlPago, ordenId }) {
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify({ id, total, venceEl, urlPago, ordenId }));
  } catch {
    // sin almacenamiento (modo privado estricto): igual se puede pagar, solo no habrá "Intentar de nuevo"
  }
}

export function leerPagoPendiente() {
  try {
    const datos = JSON.parse(sessionStorage.getItem(CLAVE) ?? "null");
    if (!esUrlDeMercadoPago(datos?.urlPago)) return null;
    return datos;
  } catch {
    return null;
  }
}

export function borrarPagoPendiente() {
  try {
    sessionStorage.removeItem(CLAVE);
  } catch {
    // nada que borrar
  }
}

import { buscarProducto } from "../datos/productos.js";

// Junta cada ítem del carrito con los datos del producto.
// Los precios salen de los datos de la tienda, no de lo guardado en el navegador.
// IMPORTANTE: cuando exista el backend, el total final lo calcula y valida el servidor.
export function armarResumen(items) {
  const lineas = items
    .map((item) => {
      const producto = buscarProducto(item.id);
      return producto ? { producto, cantidad: item.cantidad, total: producto.precio * item.cantidad } : null;
    })
    .filter(Boolean);
  const subtotal = lineas.reduce((suma, l) => suma + l.total, 0);
  return { lineas, subtotal };
}

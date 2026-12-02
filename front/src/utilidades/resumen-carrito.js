// Junta cada ítem del carrito con los datos del producto que mandó el servidor.
// Si la cantidad guardada supera el stock actual, se muestra lo que hay; lo que quedó sin stock no se muestra.
// El total final lo vuelve a calcular el servidor al crear el pedido.
export function armarResumen(items, buscarProducto) {
  const lineas = items
    .map((item) => {
      const producto = buscarProducto(item.id);
      const cantidad = Math.min(item.cantidad, producto?.stock ?? 0);
      return cantidad > 0 ? { producto, cantidad, total: producto.precio * cantidad } : null;
    })
    .filter(Boolean);
  const subtotal = lineas.reduce((suma, l) => suma + l.total, 0);
  return { lineas, subtotal };
}

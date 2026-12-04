// Cosas que usan varios tests.

// Busca en la API un producto activo con al menos `minimo` unidades en stock (solo lee, no cambia nada)
export async function productoConStock(request, minimo = 2) {
  const respuesta = await request.get("http://localhost:3000/api/productos");
  if (!respuesta.ok()) throw new Error(`La API respondió ${respuesta.status()}`);
  const productos = await respuesta.json();
  const producto = productos.find((p) => p.stock >= minimo);
  if (!producto) throw new Error(`No hay ningún producto con ${minimo} o más unidades en stock para probar.`);
  return producto;
}

// "$ 290.000" -> 290000 (el precio se muestra con puntos de miles y puede tener espacios raros)
export function aNumero(texto) {
  return Number(texto.replace(/\D/g, ""));
}

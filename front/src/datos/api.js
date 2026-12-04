// Todo lo que la página le pide al servidor (back/) pasa por acá.
// El servidor es el que decide precios, stock y permisos: el navegador solo muestra y pide.

export class ErrorApi extends Error {
  constructor(mensaje, estado, campos = []) {
    super(mensaje);
    this.estado = estado; // código de respuesta (por ejemplo 401 = sin sesión, 409 = sin stock)
    this.campos = campos; // errores por campo de un formulario: [{ campo, mensaje }]
  }
}

export async function pedirApi(ruta, { metodo = "GET", datos } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      headers: datos ? { "Content-Type": "application/json" } : undefined,
      body: datos ? JSON.stringify(datos) : undefined,
      credentials: "same-origin",
    });
  } catch {
    throw new ErrorApi("No pudimos conectarnos. Revisá tu conexión y probá de nuevo.", 0);
  }

  if (respuesta.status === 204) return null;
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    throw new ErrorApi(cuerpo?.error || "Algo salió mal. Probá de nuevo en un rato.", respuesta.status, cuerpo?.campos);
  }
  if (cuerpo === null) throw new ErrorApi("El servidor no respondió como esperábamos. Probá de nuevo en un rato.", respuesta.status);
  return cuerpo;
}

// ---------- Productos ----------

// En la base los tipos van en singular ("anillo") y en la página en plural ("anillos"), como en la dirección del catálogo
const plural = { anillo: "anillos", collar: "collares", pulsera: "pulseras", aro: "aros" };
const conMayuscula = { oro: "Oro", plata: "Plata" };

// Versión chica de la foto para miniaturas (si es de Unsplash se pide más chica; si no, la misma)
export function miniatura(url) {
  try {
    const direccion = new URL(url);
    if (direccion.hostname !== "images.unsplash.com") return url;
    direccion.searchParams.set("w", "160");
    direccion.searchParams.set("h", "160");
    return direccion.toString();
  } catch {
    return url;
  }
}

// Pasa un producto del formato del servidor al que usan los componentes de la tienda
export function adaptarProducto(p) {
  return {
    id: p.slug,
    nombre: p.nombre,
    tipo: plural[p.tipo] ?? p.tipo,
    material: conMayuscula[p.material] ?? p.material,
    coleccion: p.coleccion ?? null,
    precio: p.precio,
    stock: p.stock,
    fecha: p.creado,
    descripcion: p.descripcion,
    fotos: p.fotos?.length
      ? p.fotos.map((f) => ({ src: f.url, alt: f.alt || p.nombre, miniatura: miniatura(f.url) }))
      : [{ src: "/sin-foto.svg", alt: `${p.nombre}: todavía sin foto`, miniatura: "/sin-foto.svg" }],
  };
}

export async function traerProductos() {
  const lista = await pedirApi("/productos");
  return lista.map(adaptarProducto);
}

// ---------- Pedidos ----------

// Solo mandamos qué productos y cuántos: el precio y el total los calcula el servidor
export function crearPedido({ datos, lineas }) {
  return pedirApi("/pedidos", {
    metodo: "POST",
    datos: { ...datos, items: lineas.map((l) => ({ slug: l.producto.id, cantidad: l.cantidad })) },
  });
}

// Página de vuelta de Mercado Pago: el servidor le pregunta a Mercado Pago cómo quedó el pago (no le creemos a la dirección)
export const verificarPago = (pedido, orden) => pedirApi("/pagos/verificar", { metodo: "POST", datos: { pedido, orden } });

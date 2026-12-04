// Colecciones de la tienda. Qué joya va en cada una se elige en el panel de admin (se guarda en la base).
// PLACEHOLDER: los nombres, las bajadas y los textos son provisorios.
// Para sumar una colección nueva hay que agregarla también en back/prisma/schema.prisma (enum Coleccion).

export const colecciones = [
  {
    slug: "eslabones",
    nombre: "Eslabones",
    bajada: "Cadenas con presencia, para usar solas o de a varias.", // PLACEHOLDER
    texto:
      "Eslabones gruesos, trenzados y superpuestos. Piezas que se notan y que suman capas a cualquier look, de día o de noche.", // PLACEHOLDER
    portada: "pulsera-eslabones", // de qué joya sale la foto grande
  },
  {
    slug: "esencial",
    nombre: "Esencial",
    bajada: "Lo justo para todos los días.", // PLACEHOLDER
    texto:
      "Cadenas finas, dijes chicos y formas simples. Joyas livianas para no sacarse nunca y combinar con todo.", // PLACEHOLDER
    portada: "collar-dije",
  },
  {
    slug: "brillo",
    nombre: "Brillo",
    bajada: "Piedras y brillantes que juegan con la luz.", // PLACEHOLDER
    texto:
      "Anillos, pulseras y aros con piedras de color y brillantes. Para darle un punto de luz a cada movimiento.", // PLACEHOLDER
    portada: "anillo-rosa",
  },
  {
    slug: "ceremonia",
    nombre: "Ceremonia",
    bajada: "Para las ocasiones que se recuerdan.", // PLACEHOLDER
    texto:
      "Perlas, piedras rojas y cristales. Piezas pensadas para casamientos, fiestas y fechas especiales.", // PLACEHOLDER
    portada: "collar-ceremonia",
  },
];

export const buscarColeccion = (slug) => colecciones.find((c) => c.slug === slug);

// Pide a Unsplash la foto del tamaño justo (las de otros sitios quedan igual)
export function fotoGrande(url, ancho = 1600, alto = 900) {
  try {
    const direccion = new URL(url, window.location.origin);
    if (direccion.hostname !== "images.unsplash.com") return url;
    direccion.searchParams.set("w", String(ancho));
    direccion.searchParams.set("h", String(alto));
    direccion.searchParams.set("fit", "crop");
    return direccion.toString();
  } catch {
    return url;
  }
}

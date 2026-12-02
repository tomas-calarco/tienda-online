// Datos fijos de la tienda: tipos, materiales, rangos de precio y la foto de portada.
// Los productos ya no están acá: vienen del servidor (back/), que es el que decide precios y stock.

export const fotoPortada = // PLACEHOLDER: foto de prueba de Unsplash
  "https://images.unsplash.com/photo-1599459183200-59c7687a0275?w=2000&auto=format&q=75";

export const tipos = [
  { valor: "anillos", texto: "Anillos" },
  { valor: "collares", texto: "Collares" },
  { valor: "pulseras", texto: "Pulseras" },
  { valor: "aros", texto: "Aros" },
];

export const materiales = [
  { valor: "Oro", texto: "Oro" },
  { valor: "Plata", texto: "Plata" },
];

export const rangosDePrecio = [
  { valor: "hasta-100", texto: "Hasta $100.000", desde: 0, hasta: 100000 },
  { valor: "100-200", texto: "$100.000 a $200.000", desde: 100000, hasta: 200000 },
  { valor: "mas-200", texto: "Más de $200.000", desde: 200000, hasta: Infinity },
];

export function formatearPrecio(precio) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(precio);
}

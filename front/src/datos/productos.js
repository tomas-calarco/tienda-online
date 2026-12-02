// PLACEHOLDER: productos de prueba. Los nombres, precios y fotos son inventados.
// Las fotos son de Unsplash (uso libre) y se reemplazan por las fotos propias de la tienda.
// Más adelante estos datos van a venir del backend (back/), que es el que valida precios y stock.

const foto = (id, ancho = 800) =>
  `https://images.unsplash.com/photo-${id}?w=${ancho}&h=${ancho}&fit=crop&auto=format&q=75`;

export const fotoPortada = // PLACEHOLDER
  "https://images.unsplash.com/photo-1599459183200-59c7687a0275?w=2000&auto=format&q=75";

export const productos = [
  {
    id: "pulsera-eslabones", // PLACEHOLDER
    nombre: "Pulsera Eslabones",
    tipo: "pulseras",
    material: "Oro",
    precio: 289000,
    foto: foto("1602173574767-37ac01994b2a"),
    fotoHover: foto("1596944924616-7b38e7cfac36"),
    descripcionFoto: "Pulsera de cadena de eslabones de oro sobre una revista abierta",
  },
  {
    id: "anillo-solitario", // PLACEHOLDER
    nombre: "Anillo Solitario",
    tipo: "anillos",
    material: "Plata",
    precio: 96000,
    foto: foto("1605100804763-247f67b3557e"),
    descripcionFoto: "Anillo de plata con una piedra central rodeada de brillantes",
  },
  {
    id: "collar-medalla", // PLACEHOLDER
    nombre: "Collar Medalla",
    tipo: "collares",
    material: "Oro",
    precio: 214000,
    foto: foto("1635767798638-3e25273a8236"),
    fotoHover: foto("1610694955371-d4a3e0ce4b52"),
    descripcionFoto: "Collares de oro superpuestos con una medalla redonda",
  },
  {
    id: "aros-gota", // PLACEHOLDER
    nombre: "Aros Gota",
    tipo: "aros",
    material: "Plata",
    precio: 78000,
    foto: foto("1535632066927-ab7c9ab60908"),
    descripcionFoto: "Aros largos de plata con piedras azules en forma de gota",
  },
  {
    id: "pulsera-brillo", // PLACEHOLDER
    nombre: "Pulsera Brillo",
    tipo: "pulseras",
    material: "Plata",
    precio: 132000,
    foto: foto("1573408301185-9146fe634ad0"),
    descripcionFoto: "Pulsera de plata con piedras brillantes sobre fondo negro",
  },
  {
    id: "anillo-rosa", // PLACEHOLDER
    nombre: "Anillo Rosa",
    tipo: "anillos",
    material: "Oro",
    precio: 175000,
    foto: foto("1603561591411-07134e71a2a9"),
    descripcionFoto: "Anillo de oro con una piedra rosa rectangular",
  },
  {
    id: "collar-corazon", // PLACEHOLDER
    nombre: "Collar Corazón",
    tipo: "collares",
    material: "Plata",
    precio: 88000,
    foto: foto("1588444837495-c6cfeb53f32d"),
    fotoHover: foto("1611652022419-a9419f74343d"),
    descripcionFoto: "Collar de plata con un dije de corazón calado",
  },
  {
    id: "aros-piedra", // PLACEHOLDER
    nombre: "Aros Piedra",
    tipo: "aros",
    material: "Oro",
    precio: 119000,
    foto: foto("1617038220319-276d3cfab638"),
    descripcionFoto: "Aros de oro con forma orgánica apoyados sobre una piedra",
  },
];

export function formatearPrecio(precio) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(precio);
}

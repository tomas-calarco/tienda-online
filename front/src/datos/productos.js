// PLACEHOLDER: productos de prueba. Los nombres, precios, stock, descripciones y fotos son inventados.
// Las fotos son de Unsplash (uso libre) y se reemplazan por las fotos propias de la tienda.
// Más adelante estos datos van a venir del backend (back/), que es el que valida precios y stock:
// el navegador nunca decide cuánto se cobra.

const foto = (id, ancho = 800) =>
  `https://images.unsplash.com/photo-${id}?w=${ancho}&h=${ancho}&fit=crop&auto=format&q=75`;

export const fotoPortada = // PLACEHOLDER
  "https://images.unsplash.com/photo-1599459183200-59c7687a0275?w=2000&auto=format&q=75";

// Fotos de prueba (algunas se repiten entre productos)
const F = {
  perlas: { id: "1515562141207-7a88fb7ce338", alt: "Collar de perlas sobre un estuche" },
  pulseraRosada: { id: "1611591437281-460bfbe1220a", alt: "Pulsera trenzada de oro sobre fondo rosa" },
  colgante: { id: "1599643478518-a784e5dc4c8f", alt: "Collar de oro con un dije en forma de luna" },
  pulseraEslabones: { id: "1602173574767-37ac01994b2a", alt: "Pulsera de cadena de eslabones de oro sobre una revista" },
  anilloPlata: { id: "1605100804763-247f67b3557e", alt: "Anillo de plata con una piedra central rodeada de brillantes" },
  arosPiedra: { id: "1617038220319-276d3cfab638", alt: "Aros de oro con forma orgánica apoyados sobre una piedra" },
  arosCorazon: { id: "1630019852942-f89202989a59", alt: "Aros con corazones azules colgando de ganchos dorados" },
  arosGota: { id: "1535632066927-ab7c9ab60908", alt: "Aros largos de plata con piedras azules en forma de gota" },
  pulseraPlata: { id: "1573408301185-9146fe634ad0", alt: "Pulsera de plata con piedras brillantes sobre fondo negro" },
  modeloCollar: { id: "1611652022419-a9419f74343d", alt: "Mujer con un collar fino de oro y una camisa blanca" },
  ceremonia: { id: "1601121141461-9d6647bca1ed", alt: "Collar de oro trabajado con piedras rojas sobre fondo negro" },
  modeloCadenas: { id: "1599459183200-59c7687a0275", alt: "Mujer con collares de oro superpuestos" },
  anilloRosa: { id: "1603561591411-07134e71a2a9", alt: "Anillo de oro con una piedra rosa rectangular" },
  anillosAros: { id: "1608042314453-ae338d80c427", alt: "Anillos y aros de oro con piedras de colores sobre una piedra blanca" },
  manos: { id: "1596944924616-7b38e7cfac36", alt: "Manos con pulseras finas de oro" },
  corazonPlata: { id: "1588444837495-c6cfeb53f32d", alt: "Collar de plata con un dije de corazón calado" },
  colgando: { id: "1506630448388-4e683c67ddb0", alt: "Collares de oro y plata colgando" },
  modeloDije: { id: "1610694955371-d4a3e0ce4b52", alt: "Mujer con collares de oro con dijes" },
  modeloManos: { id: "1620656798579-1984d9e87df7", alt: "Mujer con un collar de oro y anillos en la mano" },
  capas: { id: "1635767798638-3e25273a8236", alt: "Collares de oro superpuestos con una medalla redonda" },
};

const fotos = (...lista) => lista.map((f) => ({ src: foto(f.id), alt: f.alt, miniatura: foto(f.id, 160) }));

// fecha: cuándo llegó a la tienda (sirve para ordenar por "Novedades")
const datos = [
  ["pulsera-eslabones", "Pulsera Eslabones", "pulseras", "Oro", 289000, 5, "2026-11-28", [F.pulseraEslabones, F.manos],
    "Cadena de eslabones gruesos con cierre cajón. Una pieza con presencia que se usa sola o combinada."],
  ["anillo-solitario", "Anillo Solitario", "anillos", "Plata", 96000, 8, "2026-11-25", [F.anilloPlata, F.modeloManos],
    "Anillo de plata con una piedra central y un aro de brillantes alrededor."],
  ["collar-medalla", "Collar Medalla", "collares", "Oro", 214000, 3, "2026-11-22", [F.capas, F.modeloDije],
    "Dos cadenas finas superpuestas con una medalla martillada a mano."],
  ["aros-gota", "Aros Gota", "aros", "Plata", 78000, 6, "2026-11-20", [F.arosGota, F.colgando],
    "Aros largos de plata con piedras azules en forma de gota. Livianos para usar todo el día."],
  ["pulsera-brillo", "Pulsera Brillo", "pulseras", "Plata", 132000, 0, "2026-11-18", [F.pulseraPlata, F.manos],
    "Pulsera rígida de plata con una línea de piedras que reflejan la luz."],
  ["anillo-rosa", "Anillo Rosa", "anillos", "Oro", 175000, 2, "2026-11-15", [F.anilloRosa, F.anillosAros],
    "Anillo de oro con una piedra rosa rectangular rodeada de brillantes."],
  ["collar-corazon", "Collar Corazón", "collares", "Plata", 88000, 6, "2026-11-12", [F.corazonPlata, F.modeloCollar],
    "Cadena fina de plata con un dije de corazón calado."],
  ["aros-piedra", "Aros Piedra", "aros", "Oro", 119000, 4, "2026-11-10", [F.arosPiedra, F.anillosAros],
    "Aros de oro con forma orgánica, inspirados en las piedras de río."],
  ["collar-perlas", "Collar Perlas", "collares", "Plata", 156000, 3, "2026-11-06", [F.perlas, F.colgando],
    "Vuelta de perlas cultivadas con cierre de plata y un detalle de brillantes."],
  ["pulsera-trenzada", "Pulsera Trenzada", "pulseras", "Oro", 198000, 7, "2026-11-02", [F.pulseraRosada, F.manos],
    "Pulsera de oro trenzado con pequeñas piedras engarzadas."],
  ["collar-luna", "Collar Luna", "collares", "Oro", 142000, 5, "2026-10-28", [F.colgante, F.modeloCadenas],
    "Cadena de oro con un dije de luna creciente y una piedra al centro."],
  ["aros-corazon-azul", "Aros Corazón Azul", "aros", "Oro", 64000, 9, "2026-10-24", [F.arosCorazon, F.arosPiedra],
    "Aros colgantes con corazones de cristal azul y ganchos de oro."],
  ["anillos-duo", "Anillos Dúo", "anillos", "Oro", 228000, 1, "2026-10-20", [F.anillosAros, F.anilloRosa],
    "Par de anillos de oro con piedras de colores, para usar juntos o separados."],
  ["collar-ceremonia", "Collar Ceremonia", "collares", "Oro", 365000, 2, "2026-10-15", [F.ceremonia, F.colgante],
    "Collar de oro trabajado con piedras rojas. Una pieza para ocasiones especiales."],
  ["collar-dije", "Collar Dije", "collares", "Oro", 99000, 0, "2026-10-10", [F.modeloCollar, F.modeloDije],
    "Cadena muy fina de oro con un dije pequeño. Para usar todos los días."],
  ["collar-cadenas", "Collar Cadenas", "collares", "Plata", 112000, 6, "2026-10-05", [F.colgando, F.corazonPlata],
    "Tres cadenas de distinto grosor, para combinar plata y oro."],
];

export const productos = datos.map(([id, nombre, tipo, material, precio, stock, fecha, listaFotos, descripcion]) => ({
  id, // PLACEHOLDER
  nombre,
  tipo,
  material,
  precio,
  stock,
  fecha,
  fotos: fotos(...listaFotos),
  descripcion,
}));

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

export function buscarProducto(id) {
  return productos.find((p) => p.id === id);
}

// Los más nuevos primero
export const productosPorNovedad = [...productos].sort((a, b) => b.fecha.localeCompare(a.fecha));

export function formatearPrecio(precio) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(precio);
}

import { z } from "zod";

// Mensajes de error en español
z.config(z.locales.es());

// Reglas de lo que aceptamos. Todo lo que llega del navegador se valida acá antes de usarlo.

const texto = (min, max, mensaje) => z.string().trim().min(min, mensaje).max(max, `Máximo ${max} caracteres.`);

export const esquemaPedido = z
  .object({
    nombre: texto(3, 120, "Escribí tu nombre y apellido."),
    email: z.string().trim().toLowerCase().max(200).email("Escribí un email válido."),
    telefono: z
      .string()
      .trim()
      .max(30)
      .regex(/^[\d\s()+-]+$/, "Escribí un teléfono válido, solo con números.")
      .refine((t) => {
        const digitos = t.replace(/\D/g, "").length;
        return digitos >= 8 && digitos <= 15;
      }, "Escribí un teléfono válido, solo con números."),
    entrega: z.enum(["envio", "retiro"], "Elegí si te lo enviamos o lo retirás."),
    // La dirección solo hace falta para el envío (se revisa más abajo)
    direccion: z.string().trim().max(300, "Máximo 300 caracteres.").default(""),
    // "tarjeta" ya no se ofrece: con Mercado Pago también se paga con tarjeta
    metodoPago: z.enum(["mercadopago", "transferencia"], "Elegí cómo vas a pagar."),
    // Del carrito solo tomamos qué producto y cuántos: el precio lo pone el servidor
    items: z
      .array(
        z.object({
          slug: z.string().trim().min(1).max(120),
          cantidad: z.number().int().min(1).max(20),
        }),
      )
      .min(1, "El carrito está vacío.")
      .max(30, "Demasiados productos en un solo pedido."),
  })
  .superRefine((d, ctx) => {
    if (d.entrega === "envio" && d.direccion.length < 6) {
      ctx.addIssue({ code: "custom", path: ["direccion"], message: "Escribí la dirección completa para el envío." });
    }
  })
  // Si lo retira, no guardamos una dirección que no se va a usar
  .transform((d) => (d.entrega === "retiro" ? { ...d, direccion: "" } : d));

export const esquemaLogin = z.object({
  email: z.string().trim().toLowerCase().max(200).email(),
  password: z.string().min(1).max(200),
});

// Las fotos pueden ser de Unsplash (las de prueba) o subidas a la cuenta de Cloudinary de la tienda, en su carpeta.
// Así nadie puede guardar en un producto una imagen de cualquier otro sitio.
export const CARPETA_FOTOS = "tomy-glow/productos";
export function esFotoPermitida(direccion, nube = process.env.CLOUDINARY_CLOUD_NAME) {
  let u;
  try {
    u = new URL(direccion);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return false;
  if (u.hostname === "images.unsplash.com") return true;
  if (u.hostname === "res.cloudinary.com" && nube) {
    const ruta = new RegExp(`^/${nube.replace(/[^a-z0-9_-]/gi, "")}/image/upload/(v\\d+/)?${CARPETA_FOTOS}/[A-Za-z0-9_-]+\\.(jpg|jpeg|png|webp)$`);
    return ruta.test(u.pathname) && !u.search;
  }
  return false;
}

const url = z
  .string()
  .trim()
  .max(500)
  .refine((direccion) => esFotoPermitida(direccion), "La foto tiene que estar subida desde el panel (Cloudinary) o ser de images.unsplash.com.");

export const colecciones = ["eslabones", "esencial", "brillo", "ceremonia"];

export const esquemaProducto = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Solo minúsculas, números y guiones (por ejemplo collar-perlas)."),
  nombre: texto(2, 120, "Escribí el nombre."),
  descripcion: texto(0, 2000, ""),
  precio: z.number().int("El precio va sin centavos.").min(1).max(100_000_000),
  stock: z.number().int().min(0).max(100_000),
  tipo: z.enum(["anillo", "collar", "pulsera", "aro"]),
  material: z.enum(["oro", "plata"]),
  // Colección opcional: null = sin colección
  coleccion: z.enum(colecciones).nullable().default(null),
  // Cada foto con su texto alternativo: lo que lee un lector de pantalla a quien no ve la imagen
  fotos: z
    .array(
      z.object({
        url,
        alt: texto(3, 200, "Describí la foto en pocas palabras (texto alternativo)."),
      }),
    )
    .max(4, "Hasta 4 fotos por producto.")
    .default([]),
  activo: z.boolean().default(true),
});

// Cambios rápidos desde la lista de productos: solo precio, stock y visibilidad (al menos uno)
export const esquemaCambioRapido = z
  .object({
    precio: z.number().int("El precio va sin centavos.").min(1, "El precio tiene que ser mayor a 0.").max(100_000_000).optional(),
    stock: z.number().int("El stock va en unidades enteras.").min(0, "El stock no puede ser negativo.").max(100_000).optional(),
    activo: z.boolean().optional(),
  })
  .strict()
  .refine((d) => d.precio !== undefined || d.stock !== undefined || d.activo !== undefined, "No hay nada para cambiar.");

const estadosPedido = ["pendiente", "pagado", "en_preparacion", "enviado", "listo_para_retirar", "entregado", "cancelado"];

export const esquemaEstadoPedido = z.object({
  estado: z.enum(estadosPedido),
});

export const esquemaId = z.coerce.number().int().positive();

// La página de vuelta de Mercado Pago: qué pedido y qué orden (los dos, para no mostrar pedidos ajenos)
export const esquemaVerificarPago = z.object({
  pedido: z.coerce.number().int().positive().max(2_147_483_647),
  orden: z.string().trim().regex(/^[A-Za-z0-9]{1,64}$/, "Orden inválida."),
});

// Filtros de la lista de pedidos del admin (vienen en la dirección). Los vacíos se ignoran.
const vacioAUndefined = (v) => (typeof v === "string" && v.trim() === "" ? undefined : v);
export const esquemaFiltrosPedidos = z.object({
  estado: z.preprocess(vacioAUndefined, z.enum(estadosPedido).optional()),
  numero: z.preprocess(
    vacioAUndefined,
    z.coerce.number("El número de pedido va solo con números.").int("El número de pedido va solo con números.").positive("El número de pedido va solo con números.").max(2_147_483_647).optional(),
  ),
  q: z.preprocess(vacioAUndefined, z.string().trim().max(100).optional()),
});

// Filtros del catálogo (vienen en la dirección: /api/productos?tipo=anillo,aro&orden=precio-asc)
// Acepta singular o plural, igual que el front (tipo=anillos o tipo=anillo)
const singular = { anillos: "anillo", collares: "collar", pulseras: "pulsera", aros: "aro" };
const lista = (valores) =>
  z
    .string()
    .optional()
    .transform((t) =>
      t ? t.split(",").map((v) => v.trim().toLowerCase()).map((v) => singular[v] || v) : [],
    )
    .pipe(z.array(z.enum(valores)));

export const esquemaFiltros = z.object({
  tipo: lista(["anillo", "collar", "pulsera", "aro"]),
  material: lista(["oro", "plata"]),
  min: z.coerce.number().int().min(0).optional(),
  max: z.coerce.number().int().min(0).optional(),
  q: z.string().trim().max(100).optional(),
  orden: z.enum(["novedades", "precio-asc", "precio-desc"]).default("novedades"),
});

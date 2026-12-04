import { ErrorApi, pedirApi } from "../datos/api.js";

// Pedidos al servidor que solo puede hacer el admin.
// El servidor revisa la cookie de sesión en cada uno: si no hay sesión, responde 401 y no hace nada.

export const ingresar = (email, password) => pedirApi("/admin/login", { metodo: "POST", datos: { email, password } });
export const salir = () => pedirApi("/admin/logout", { metodo: "POST" });
export const quienSoy = () => pedirApi("/admin/yo");

export const traerProductosAdmin = () => pedirApi("/admin/productos");
export const crearProducto = (datos) => pedirApi("/admin/productos", { metodo: "POST", datos });
export const guardarProducto = (id, datos) => pedirApi(`/admin/productos/${id}`, { metodo: "PUT", datos });
export const darDeBaja = (id) => pedirApi(`/admin/productos/${id}`, { metodo: "DELETE" });

// Cambios rápidos desde la lista: { stock } o { activo }
export const cambioRapido = (id, datos) => pedirApi(`/admin/productos/${id}`, { metodo: "PATCH", datos });

// filtros: { estado, numero, q } (los vacíos no se mandan)
export function traerPedidos(filtros = {}) {
  const parametros = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) if (String(valor ?? "").trim()) parametros.set(clave, String(valor).trim());
  const texto = parametros.toString();
  return pedirApi(`/admin/pedidos${texto ? `?${texto}` : ""}`);
}
export const cambiarEstadoPedido = (id, estado) => pedirApi(`/admin/pedidos/${id}`, { metodo: "PATCH", datos: { estado } });

export const tiposAdmin = [
  { valor: "anillo", texto: "Anillo" },
  { valor: "collar", texto: "Collar" },
  { valor: "pulsera", texto: "Pulsera" },
  { valor: "aro", texto: "Aro" },
];

// Las mismas colecciones de la tienda (nombre y slug)
export { colecciones as coleccionesAdmin } from "../datos/colecciones.js";

export const materialesAdmin = [
  { valor: "oro", texto: "Oro" },
  { valor: "plata", texto: "Plata" },
];

export const estadosPedido = [
  { valor: "pendiente", texto: "Pendiente de pago" },
  { valor: "pagado", texto: "Pagado" },
  { valor: "en_preparacion", texto: "En preparación" },
  { valor: "enviado", texto: "Enviado" },
  { valor: "listo_para_retirar", texto: "Listo para retirar" },
  { valor: "entregado", texto: "Entregado" },
  { valor: "cancelado", texto: "Cancelado" },
];

export const metodosPago = { mercadopago: "Mercado Pago", tarjeta: "Tarjeta", transferencia: "Transferencia" };

export const textoEstado = (valor) => estadosPedido.find((e) => e.valor === valor)?.texto ?? valor;

// Los estados que tienen sentido para un pedido: "Enviado" solo si es con envío, "Listo para retirar" solo si se retira,
// y un pedido entregado ya no se puede cancelar
export const estadosPara = (pedido) =>
  estadosPedido.filter(
    (e) =>
      e.valor !== (pedido.entrega === "retiro" ? "enviado" : "listo_para_retirar") &&
      !(e.valor === "cancelado" && pedido.estado === "entregado"),
  );

export const formatearFecha = (fecha) =>
  new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" }).format(new Date(fecha));

// ---------- Fotos (Cloudinary) ----------

export const FOTOS_MAXIMO = 4;
export const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];
export const TAMANO_MAXIMO_FOTO = 5 * 1024 * 1024; // 5 MB

// Sube una foto a Cloudinary y devuelve su dirección.
// 1) Le pedimos al servidor una firma (solo la da con sesión de admin; el secreto de Cloudinary nunca llega acá).
// 2) Con esa firma, el navegador sube la foto directo a Cloudinary, a la carpeta y con los formatos que fijó el servidor.
export async function subirFoto(archivo) {
  const { url, apiKey, firma, parametros } = await pedirApi("/admin/fotos/firma", { metodo: "POST", datos: {} });
  if (new URL(url).hostname !== "api.cloudinary.com") throw new ErrorApi("La dirección de subida no es de Cloudinary.", 0);

  const formulario = new FormData();
  formulario.append("file", archivo);
  formulario.append("api_key", apiKey);
  formulario.append("signature", firma);
  for (const [clave, valor] of Object.entries(parametros)) formulario.append(clave, valor);

  let respuesta;
  try {
    respuesta = await fetch(url, { method: "POST", body: formulario });
  } catch {
    throw new ErrorApi("No pudimos subir la foto. Revisá tu conexión y probá de nuevo.", 0);
  }
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !cuerpo?.secure_url) {
    const motivo = cuerpo?.error?.message ? ` (${cuerpo.error.message})` : "";
    throw new ErrorApi(`Cloudinary no aceptó la foto${motivo}. Probá con otra en JPG, PNG o WEBP.`, respuesta.status);
  }
  return cuerpo.secure_url;
}

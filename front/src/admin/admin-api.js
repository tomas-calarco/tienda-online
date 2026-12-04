import { pedirApi } from "../datos/api.js";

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

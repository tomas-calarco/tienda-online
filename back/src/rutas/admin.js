import { createHash } from "node:crypto";
import bcrypt from "bcrypt";
import { Router } from "express";
import { config } from "../config.js";
import { db } from "../db.js";
import { avisarCambioDeEstado } from "../mails/avisos.js";
import { ErrorConEstado } from "../middlewares/errores.js";
import { vencerSiToca } from "../pagos/pedidos-pagos.js";
import { requiereAdmin } from "../middlewares/requiere-admin.js";
import { estaBloqueado, limpiarIntentos, sumarIntento } from "../seguridad/limite-intentos.js";
import { crearToken, NOMBRE_COOKIE, opcionesCookie } from "../seguridad/sesion.js";
import { esquemaCambioRapido, esquemaEstadoPedido, esquemaFiltrosPedidos, esquemaId, esquemaLogin, esquemaProducto, CARPETA_FOTOS } from "../validaciones.js";

export const rutasAdmin = Router();

// Hash de una contraseña cualquiera: si el email no existe igual comparamos,
// así la respuesta tarda lo mismo y no se puede adivinar qué emails existen.
const HASH_FALSO = bcrypt.hashSync("contraseña-que-no-existe", 12);

// ---------- Sesión ----------

// POST /api/admin/login
rutasAdmin.post("/login", async (req, res) => {
  const { email, password } = esquemaLogin.parse(req.body);
  const clave = `${req.ip}|${email}`;
  if (estaBloqueado(clave) || estaBloqueado(req.ip)) {
    throw new ErrorConEstado(429, "Demasiados intentos. Probá de nuevo en 15 minutos.");
  }

  const admin = await db.admin.findUnique({ where: { email } });
  const valida = await bcrypt.compare(password, admin?.passwordHash ?? HASH_FALSO);
  if (!admin || !valida) {
    sumarIntento(clave);
    sumarIntento(req.ip);
    throw new ErrorConEstado(401, "Email o contraseña incorrectos.");
  }

  limpiarIntentos(clave);
  res.cookie(NOMBRE_COOKIE, crearToken(admin.id), opcionesCookie());
  res.json({ email: admin.email });
});

// POST /api/admin/logout
rutasAdmin.post("/logout", (_req, res) => {
  const { maxAge: _maxAge, ...opciones } = opcionesCookie();
  res.clearCookie(NOMBRE_COOKIE, opciones);
  res.status(204).end();
});

// Todo lo que sigue necesita una sesión de admin válida
rutasAdmin.use(requiereAdmin);

// GET /api/admin/yo: quién está conectado
rutasAdmin.get("/yo", (req, res) => {
  res.json({ email: req.admin.email });
});

// ---------- Productos ----------

// GET /api/admin/productos: todos, también los ocultos
rutasAdmin.get("/productos", async (_req, res) => {
  res.json(await db.producto.findMany({ orderBy: { creado: "desc" } }));
});

// POST /api/admin/productos
rutasAdmin.post("/productos", async (req, res) => {
  const datos = esquemaProducto.parse(req.body);
  await revisarSlugLibre(datos.slug);
  res.status(201).json(await db.producto.create({ data: datos }));
});

// PUT /api/admin/productos/:id
rutasAdmin.put("/productos/:id", async (req, res) => {
  const id = esquemaId.parse(req.params.id);
  const datos = esquemaProducto.parse(req.body);
  await buscarProducto(id);
  await revisarSlugLibre(datos.slug, id);
  res.json(await db.producto.update({ where: { id }, data: datos }));
});

// DELETE /api/admin/productos/:id: no se borra (puede estar en pedidos viejos), se oculta de la tienda
rutasAdmin.delete("/productos/:id", async (req, res) => {
  const id = esquemaId.parse(req.params.id);
  await buscarProducto(id);
  await db.producto.update({ where: { id }, data: { activo: false } });
  res.status(204).end();
});

// PATCH /api/admin/productos/:id { precio?, stock?, activo? }: cambios rápidos desde la lista, sin tocar el resto
rutasAdmin.patch("/productos/:id", async (req, res) => {
  const id = esquemaId.parse(req.params.id);
  const datos = esquemaCambioRapido.parse(req.body);
  await buscarProducto(id);
  res.json(await db.producto.update({ where: { id }, data: datos }));
});

async function buscarProducto(id) {
  const producto = await db.producto.findUnique({ where: { id } });
  if (!producto) throw new ErrorConEstado(404, "No existe ese producto.");
  return producto;
}

async function revisarSlugLibre(slug, idPropio) {
  const otro = await db.producto.findUnique({ where: { slug }, select: { id: true } });
  if (otro && otro.id !== idPropio) throw new ErrorConEstado(409, "Ya hay otro producto con esa dirección (slug).");
}

// ---------- Pedidos ----------

// GET /api/admin/pedidos?estado=pendiente&numero=12&q=maria
// numero: el número exacto del pedido. q: busca en el nombre o el email del cliente.
rutasAdmin.get("/pedidos", async (req, res) => {
  const { estado, numero, q } = esquemaFiltrosPedidos.parse(req.query);
  await vencerSiToca(); // así la lista ya muestra cancelados los pedidos vencidos
  res.json(
    await db.pedido.findMany({
      where: {
        ...(estado && { estado }),
        ...(numero && { id: numero }),
        ...(q && {
          OR: [
            { nombre: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        }),
      },
      orderBy: { creado: "desc" },
      take: 200, // como mucho 200 por vez, para que la página no se vuelva lenta
      include: { items: true },
      omit: { origen: true }, // la huella de la conexión solo sirve para el límite de pedidos
    }),
  );
});

// GET /api/admin/pedidos/:id
rutasAdmin.get("/pedidos/:id", async (req, res) => {
  const id = esquemaId.parse(req.params.id);
  const pedido = await db.pedido.findUnique({ where: { id }, include: { items: true }, omit: { origen: true } });
  if (!pedido) throw new ErrorConEstado(404, "No existe ese pedido.");
  res.json(pedido);
});

// PATCH /api/admin/pedidos/:id { estado }
// Si un pedido se cancela, las unidades vuelven al stock (y si se reactiva, se vuelven a descontar).
// Al pasar a "pagado", "enviado", "listo para retirar" o "cancelado" se le manda un mail al cliente; la respuesta dice qué pasó con ese mail.
// ("En preparación" no lleva mail: el de "pagado" ya le dice que lo estamos preparando.)
rutasAdmin.patch("/pedidos/:id", async (req, res) => {
  const id = esquemaId.parse(req.params.id);
  const { estado } = esquemaEstadoPedido.parse(req.body);

  const { pedido, anterior } = await db.$transaction(async (tx) => {
    const actual = await tx.pedido.findUnique({ where: { id }, include: { items: true } });
    if (!actual) throw new ErrorConEstado(404, "No existe ese pedido.");
    // "Enviado" es solo para pedidos con envío y "Listo para retirar", solo para los que se retiran
    if (estado === "enviado" && actual.entrega === "retiro") {
      throw new ErrorConEstado(400, "Este pedido se retira en el local: usá «Listo para retirar».");
    }
    // Un pedido entregado ya no se cancela: la joya está con el cliente y el stock no puede volver solo
    if (estado === "cancelado" && actual.estado === "entregado") {
      throw new ErrorConEstado(400, "Este pedido ya fue entregado: no se puede cancelar.");
    }
    if (estado === "listo_para_retirar" && actual.entrega === "envio") {
      throw new ErrorConEstado(400, "Este pedido es con envío: usá «Enviado».");
    }

    if (actual.estado !== "cancelado" && estado === "cancelado") {
      for (const item of actual.items) {
        await tx.producto.update({ where: { id: item.productoId }, data: { stock: { increment: item.cantidad } } });
      }
    }
    if (actual.estado === "cancelado" && estado !== "cancelado") {
      for (const item of actual.items) {
        const { count } = await tx.producto.updateMany({
          where: { id: item.productoId, stock: { gte: item.cantidad } },
          data: { stock: { decrement: item.cantidad } },
        });
        if (count === 0) throw new ErrorConEstado(409, `No hay stock suficiente de ${item.nombre} para reactivar el pedido.`);
      }
    }
    const actualizado = await tx.pedido.update({
      where: { id },
      // Si se reactiva un pedido cancelado, ya no vence solo (lo reactivó alguien a mano)
      data: { estado, ...(actual.estado === "cancelado" && { venceEl: null }) },
      include: { items: true },
      omit: { origen: true },
    });
    return { pedido: actualizado, anterior: actual.estado };
  });

  const mail = await avisarCambioDeEstado(pedido, anterior); // "enviado", "error", "desactivado" o null
  res.json({ ...pedido, mail });
});

// ---------- Fotos (Cloudinary) ----------

// POST /api/admin/fotos/firma: firma una subida de foto a Cloudinary.
// El navegador sube la foto directo a Cloudinary (así no pasa por nuestro servidor), pero solo con esta firma,
// que arma el servidor con el secreto de Cloudinary (el navegador nunca lo ve) y que fija la carpeta,
// los formatos permitidos y el tamaño máximo guardado. La firma vence a la hora.
rutasAdmin.post("/fotos/firma", (_req, res) => {
  const { activo, nube, clave, secreto } = config.cloudinary;
  if (!activo) throw new ErrorConEstado(503, "La subida de fotos no está configurada. Por ahora podés pegar la dirección de la foto.");
  const parametros = {
    allowed_formats: "jpg,png,webp",
    folder: CARPETA_FOTOS,
    timestamp: String(Math.floor(Date.now() / 1000)),
    transformation: "c_limit,w_2000,h_2000", // si la foto es enorme, Cloudinary la guarda achicada a 2000 px como mucho
  };
  // Firma de Cloudinary: los parámetros ordenados "clave=valor&..." + el secreto, en SHA-1
  const texto = Object.keys(parametros)
    .sort()
    .map((k) => `${k}=${parametros[k]}`)
    .join("&");
  const firma = createHash("sha1").update(texto + secreto).digest("hex");
  res.json({ url: `https://api.cloudinary.com/v1_1/${nube}/image/upload`, apiKey: clave, firma, parametros });
});

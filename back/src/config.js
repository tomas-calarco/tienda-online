// Lee la configuración de las variables de entorno.
// En tu compu salen del archivo .env (que nunca se sube a GitHub); en Vercel, de las variables
// cargadas en el panel del proyecto (ahí no hay archivo .env).
// Si falta algo importante, el servidor no arranca y avisa qué falta.

function obligatoria(nombre) {
  const valor = process.env[nombre];
  if (!valor) {
    console.error(`Falta la variable de entorno ${nombre}. En tu compu: copiá .env.example a .env y completala. En Vercel: cargala en Settings > Environment Variables.`);
    process.exit(1);
  }
  return valor;
}

const secreto = obligatoria("SESSION_SECRET");
if (secreto.length < 32) {
  console.error("SESSION_SECRET tiene que tener al menos 32 caracteres. Mirá el README para generar uno.");
  process.exit(1);
}

obligatoria("DATABASE_URL"); // la usa Prisma directamente

// Mails (Brevo). Son opcionales: si falta la clave o el remitente, la tienda anda igual y los mails no se mandan.
const claveBrevo = process.env.BREVO_API_KEY || "";
const remitente = process.env.MAIL_REMITENTE || "";
if (!claveBrevo || !remitente) {
  console.warn("Mails desactivados: faltan BREVO_API_KEY o MAIL_REMITENTE (ver README).");
}

// Mercado Pago (modo prueba). Opcional: si falta el token, el checkout ofrece solo transferencia.
const tokenMp = process.env.MP_ACCESS_TOKEN || "";
if (!tokenMp) console.warn("Mercado Pago desactivado: falta MP_ACCESS_TOKEN (ver README).");

// Cloudinary (fotos de productos). Opcional: si falta algo, el panel solo acepta fotos por dirección (link).
const cloudinary = {
  nube: process.env.CLOUDINARY_CLOUD_NAME || "",
  clave: process.env.CLOUDINARY_API_KEY || "",
  secreto: process.env.CLOUDINARY_API_SECRET || "",
};
if (!cloudinary.nube || !cloudinary.clave || !cloudinary.secreto) {
  console.warn("Subida de fotos desactivada: faltan las variables de Cloudinary (ver README).");
}

export const config = {
  puerto: Number(process.env.PORT) || 3000,
  urlFront: obligatoria("FRONT_URL"),
  secretoSesion: secreto,
  mails: {
    activos: Boolean(claveBrevo && remitente),
    claveBrevo,
    remitente, // tiene que estar verificado en Brevo
    avisos: process.env.MAIL_AVISO_ADMIN || remitente, // a dónde llega el aviso de cada pedido nuevo
  },
  mercadoPago: {
    activo: Boolean(tokenMp),
    token: tokenMp,
    // Clave para comprobar que los avisos (webhooks) los manda Mercado Pago. Opcional: igual cada pago se consulta a Mercado Pago antes de creerle.
    secretoWebhook: process.env.MP_WEBHOOK_SECRET || "",
  },
  cloudinary: { ...cloudinary, activo: Boolean(cloudinary.nube && cloudinary.clave && cloudinary.secreto) },
  // Clave del cron diario de Vercel que cancela los pedidos vencidos (sin clave, esa ruta no hace nada)
  secretoCron: process.env.CRON_SECRET || "",
  // En Vercel siempre es producción (Vercel define la variable VERCEL): cookie solo por HTTPS y trust proxy
  enProduccion: process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL),
};

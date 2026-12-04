import { config } from "../config.js";
import { tienda } from "../tienda.js";

// Manda un mail con la API de Brevo (https://developers.brevo.com/reference/sendtransacemail).
// Nunca tira error: si algo falla lo anota en el registro y devuelve "error",
// así un problema con los mails no frena un pedido ni un cambio de estado.
// Devuelve "enviado", "error" o "desactivado" (si faltan BREVO_API_KEY o MAIL_REMITENTE).

const URL_BREVO = "https://api.brevo.com/v3/smtp/email";

export async function enviarMail({ para, asunto, html, texto, responderA }) {
  if (!config.mails.activos) return "desactivado";
  try {
    const respuesta = await fetch(URL_BREVO, {
      method: "POST",
      headers: {
        "api-key": config.mails.claveBrevo,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: tienda.nombre, email: config.mails.remitente },
        to: [para.nombre ? { email: para.email, name: para.nombre } : { email: para.email }],
        replyTo: responderA ?? { email: config.mails.remitente, name: tienda.nombre },
        subject: asunto,
        htmlContent: html,
        textContent: texto,
      }),
      signal: AbortSignal.timeout(8000), // si Brevo tarda más de 8 segundos, no esperamos más
    });
    if (!respuesta.ok) {
      // Solo anotamos el código y el motivo, no los datos del cliente
      const detalle = await respuesta.json().catch(() => ({}));
      console.error(`Brevo no mandó el mail «${asunto}»: ${respuesta.status} ${detalle.code ?? ""} ${detalle.message ?? ""}`);
      return "error";
    }
    return "enviado";
  } catch (error) {
    console.error(`No se pudo mandar el mail «${asunto}»: ${error.message}`);
    return "error";
  }
}

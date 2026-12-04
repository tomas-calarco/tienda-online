// Datos de la tienda que aparecen en los mails.
// PLACEHOLDER: la dirección y el horario de retiro, los datos bancarios y el WhatsApp son inventados; cambialos por los reales.
// (Los datos bancarios no son secretos: se le mandan a cada cliente que elige transferencia.)

export const tienda = {
  nombre: "tomy.glow",
  retiro: {
    direccion: "PLACEHOLDER Av. Corrientes 1234, CABA",
    horario: "PLACEHOLDER Lunes a viernes de 10 a 18 h",
  },
  transferencia: {
    titular: "PLACEHOLDER Tomás Ejemplo",
    banco: "PLACEHOLDER Banco Ejemplo",
    cbu: "PLACEHOLDER 0000000000000000000000",
    alias: "PLACEHOLDER tomy.glow.joyas",
    whatsapp: "PLACEHOLDER 11 1234 5678", // a dónde mandan el comprobante
  },
  // Cuánto tiempo queda reservado un pedido sin pagar antes de cancelarse solo
  vencimiento: {
    mercadopago: 30 * 60 * 1000, // 30 minutos
    transferencia: 48 * 60 * 60 * 1000, // 48 horas
  },
};

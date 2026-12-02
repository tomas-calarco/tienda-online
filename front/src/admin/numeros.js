// Precios y stock en los formularios del admin.
// Usamos campos de texto (no type="number") porque los de número tienen dos problemas:
// toman "289.000" como 289 con decimales y cambian el valor con la ruedita del mouse.
// Solo se aceptan números, sin puntos ni comas: así nunca se guarda un valor distinto al que se quiso escribir.

export const ERROR_SOLO_NUMEROS = "Escribí solo números, sin puntos ni comas (por ejemplo 289000).";

// "289000" → 289000. Cualquier punto, coma, espacio en el medio o letra → null (error)
export function leerNumero(texto) {
  const limpio = String(texto).trim();
  return /^\d+$/.test(limpio) ? Number(limpio) : null;
}

// Ayuda para leer el precio: "289000" → "$ 289.000" (o "" si no es un número válido)
export function precioLegible(texto) {
  const n = leerNumero(texto);
  return n === null
    ? ""
    : new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);
}

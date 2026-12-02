// Guarda en el navegador si la persona ya vio la intro

const CLAVE_VISTA = "tomyglow-intro-vista";

// La intro se muestra solo en la primera visita, y nunca si la persona pidió "reducir movimiento"
export function debeMostrarIntro() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return localStorage.getItem(CLAVE_VISTA) !== "si";
  } catch {
    return true;
  }
}

export function marcarIntroComoVista() {
  try {
    localStorage.setItem(CLAVE_VISTA, "si");
  } catch {
    // Si el navegador no deja guardar, la intro va a volver a aparecer: no pasa nada
  }
}

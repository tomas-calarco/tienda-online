import { useEffect } from "react";

const TITULO_BASE = "tomy.glow · Joyas de oro y plata";

// Cambia el título de la pestaña del navegador mientras se ve la página
export function useTitulo(titulo) {
  useEffect(() => {
    document.title = titulo ? `${titulo} · tomy.glow` : TITULO_BASE;
    return () => {
      document.title = TITULO_BASE;
    };
  }, [titulo]);
}

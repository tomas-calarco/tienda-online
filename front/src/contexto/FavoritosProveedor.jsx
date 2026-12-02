import { useEffect, useState } from "react";
import { FavoritosContexto } from "./favoritos-contexto.js";

const CLAVE = "tomyglow-favoritos";

// Por ahora los favoritos se guardan solo en este navegador.
// Cuando haya cuentas de usuario, se van a guardar en el servidor.
function leerGuardados() {
  try {
    const guardados = JSON.parse(localStorage.getItem(CLAVE));
    return Array.isArray(guardados) ? guardados : [];
  } catch {
    return [];
  }
}

export default function FavoritosProveedor({ children }) {
  const [ids, setIds] = useState(leerGuardados);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(ids));
    } catch {
      // Si el navegador no deja guardar (modo privado, por ejemplo), seguimos igual
    }
  }, [ids]);

  const valor = {
    ids,
    esFavorito: (id) => ids.includes(id),
    alternar: (id) =>
      setIds((actuales) =>
        actuales.includes(id) ? actuales.filter((x) => x !== id) : [...actuales, id],
      ),
  };

  return <FavoritosContexto.Provider value={valor}>{children}</FavoritosContexto.Provider>;
}

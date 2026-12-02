import { createContext, useContext } from "react";

// Lista de favoritos compartida por toda la página (el corazón de las tarjetas y el contador del encabezado)
export const FavoritosContexto = createContext(null);

export function useFavoritos() {
  return useContext(FavoritosContexto);
}

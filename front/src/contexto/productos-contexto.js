import { createContext, useContext } from "react";

// Productos de la tienda, traídos del servidor una vez y compartidos por todas las páginas
export const ProductosContexto = createContext(null);

export function useProductos() {
  return useContext(ProductosContexto);
}

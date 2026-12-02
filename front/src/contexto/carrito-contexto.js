import { createContext, useContext } from "react";

// Carrito compartido por toda la página (encabezado, producto, carrito y checkout)
export const CarritoContexto = createContext(null);

export function useCarrito() {
  return useContext(CarritoContexto);
}

import { createContext, useContext } from "react";

// Quién está conectado al panel. Ojo: esto solo sirve para mostrar u ocultar pantallas.
// La protección de verdad está en el servidor, que revisa la sesión en cada pedido.
export const SesionAdminContexto = createContext(null);

export function useSesionAdmin() {
  return useContext(SesionAdminContexto);
}

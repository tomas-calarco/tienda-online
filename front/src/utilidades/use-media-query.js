import { useSyncExternalStore } from "react";

// Devuelve true mientras la pantalla cumple la condición (por ejemplo, ser angosta como un celular)
export function useMediaQuery(consulta) {
  return useSyncExternalStore(
    (avisar) => {
      const lista = window.matchMedia(consulta);
      lista.addEventListener("change", avisar);
      return () => lista.removeEventListener("change", avisar);
    },
    () => window.matchMedia(consulta).matches,
  );
}

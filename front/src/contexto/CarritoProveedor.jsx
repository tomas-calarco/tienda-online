import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buscarProducto } from "../datos/productos.js";
import { CarritoContexto } from "./carrito-contexto.js";

const CLAVE = "tomyglow-carrito";

// Por ahora el carrito vive en este navegador. Guardamos solo el id y la cantidad:
// el precio siempre sale de los datos de la tienda (y más adelante lo va a validar el servidor),
// nunca de lo que haya quedado guardado en el navegador.
function leerGuardado() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    if (!Array.isArray(guardado)) return [];
    return guardado.filter(
      (item) => buscarProducto(item?.id) && Number.isInteger(item.cantidad) && item.cantidad > 0,
    );
  } catch {
    return [];
  }
}

const limitarAlStock = (id, cantidad) => Math.max(0, Math.min(cantidad, buscarProducto(id)?.stock ?? 0));

export default function CarritoProveedor({ children }) {
  const [items, setItems] = useState(leerGuardado);
  const [aviso, setAviso] = useState(null);
  const contadorAvisos = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(items));
    } catch {
      // Si el navegador no deja guardar, el carrito sigue andando hasta que se cierre la página
    }
  }, [items]);

  const mostrarAviso = useCallback((texto) => {
    contadorAvisos.current += 1;
    setAviso({ texto, clave: contadorAvisos.current });
  }, []);

  const cerrarAviso = useCallback(() => setAviso(null), []);

  const valor = useMemo(() => {
    const cambiarCantidad = (id, cantidad) =>
      setItems((actuales) =>
        actuales
          .map((item) => (item.id === id ? { ...item, cantidad: limitarAlStock(id, cantidad) } : item))
          .filter((item) => item.cantidad > 0),
      );

    return {
      items,
      cantidadTotal: items.reduce((suma, item) => suma + item.cantidad, 0),
      cantidadDe: (id) => items.find((item) => item.id === id)?.cantidad ?? 0,
      // Suma al carrito sin pasarse del stock. Devuelve cuántas unidades se agregaron de verdad.
      agregar(id, cantidad = 1) {
        const enCarrito = items.find((item) => item.id === id)?.cantidad ?? 0;
        const nueva = limitarAlStock(id, enCarrito + cantidad);
        const agregadas = nueva - enCarrito;
        if (agregadas <= 0) return 0;
        setItems((actuales) =>
          actuales.some((item) => item.id === id)
            ? actuales.map((item) => (item.id === id ? { ...item, cantidad: nueva } : item))
            : [...actuales, { id, cantidad: nueva }],
        );
        mostrarAviso("Agregado al carrito");
        return agregadas;
      },
      cambiarCantidad,
      quitar: (id) => setItems((actuales) => actuales.filter((item) => item.id !== id)),
      aviso,
      cerrarAviso,
    };
  }, [items, aviso, mostrarAviso, cerrarAviso]);

  return <CarritoContexto.Provider value={valor}>{children}</CarritoContexto.Provider>;
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { traerProductos } from "../datos/api.js";
import { ProductosContexto } from "./productos-contexto.js";

// Trae los productos del servidor al abrir la página. Son pocos, así que los traemos todos juntos
// y los filtros del catálogo funcionan al instante, sin esperar al servidor.
export default function ProductosProveedor({ children }) {
  const [productos, setProductos] = useState([]);
  const [estado, setEstado] = useState("cargando"); // "cargando" | "listo" | "error"
  const [error, setError] = useState("");

  const recargar = useCallback(async () => {
    try {
      const lista = await traerProductos();
      setProductos(lista); // ya vienen ordenados: los más nuevos primero
      setEstado("listo");
    } catch (e) {
      setError(e.message);
      setEstado("error");
    }
  }, []);

  const reintentar = useCallback(() => {
    setEstado("cargando");
    recargar();
  }, [recargar]);

  // Primera carga al abrir la página
  useEffect(() => {
    let vigente = true;
    traerProductos()
      .then((lista) => {
        if (!vigente) return;
        setProductos(lista);
        setEstado("listo");
      })
      .catch((e) => {
        if (!vigente) return;
        setError(e.message);
        setEstado("error");
      });
    return () => {
      vigente = false;
    };
  }, []);

  const valor = useMemo(() => {
    const porId = new Map(productos.map((p) => [p.id, p]));
    return {
      productos,
      estado,
      error,
      recargar,
      reintentar,
      buscarProducto: (id) => porId.get(id),
    };
  }, [productos, estado, error, recargar, reintentar]);

  return <ProductosContexto.Provider value={valor}>{children}</ProductosContexto.Provider>;
}

import { useProductos } from "../contexto/productos-contexto.js";
import "./estado-carga.css";

// Lo que se ve mientras llegan los productos del servidor, o si no se pudieron traer
export default function EstadoCarga({ titulo }) {
  const { estado, error, reintentar } = useProductos();

  if (estado === "error") {
    return (
      <div className="vacio" role="alert">
        {titulo && <h1 className="pagina__titulo">{titulo}</h1>}
        <h2>No pudimos cargar las joyas</h2>
        <p>{error}</p>
        <button type="button" className="boton boton--principal" onClick={reintentar}>
          Probar de nuevo
        </button>
      </div>
    );
  }

  return (
    <div className="estado-carga" role="status">
      {titulo && <h1 className="pagina__titulo">{titulo}</h1>}
      <p className="estado-carga__texto">Cargando joyas…</p>
    </div>
  );
}

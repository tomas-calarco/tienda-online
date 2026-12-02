import { Link } from "react-router-dom";
import TarjetaProducto from "../componentes/TarjetaProducto.jsx";
import { useFavoritos } from "../contexto/favoritos-contexto.js";
import { buscarProducto } from "../datos/productos.js";
import { useTitulo } from "../utilidades/use-titulo.js";

export default function Favoritos() {
  useTitulo("Favoritos");
  const { ids } = useFavoritos();
  const guardados = ids.map(buscarProducto).filter(Boolean);

  return (
    <div className="pagina contenedor">
      <h1 className="pagina__titulo">Favoritos</h1>
      {guardados.length > 0 ? (
        <ul className="grilla-productos">
          {guardados.map((producto) => (
            <li key={producto.id}>
              <TarjetaProducto producto={producto} nivelTitulo={2} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="vacio">
          <h2>Todavía no guardaste favoritos</h2>
          <p>Tocá el corazón de cualquier joya para guardarla acá y encontrarla después.</p>
          <Link to="/catalogo" className="boton boton--principal">
            Ver el catálogo
          </Link>
        </div>
      )}
    </div>
  );
}

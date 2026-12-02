import { Link } from "react-router-dom";
import { useTitulo } from "../utilidades/use-titulo.js";

// Para direcciones o productos que no existen
export default function NoEncontrado() {
  useTitulo("No encontrado");
  return (
    <div className="pagina contenedor">
      <div className="vacio">
        <p className="etiqueta">Error 404</p>
        <h1 className="pagina__titulo">No encontramos esta página</h1>
        <p>Puede que la joya ya no esté o que la dirección tenga un error.</p>
        <Link to="/catalogo" className="boton boton--principal">
          Ver el catálogo
        </Link>
      </div>
    </div>
  );
}

import { Link } from "react-router-dom";
import { Logo } from "./Encabezado.jsx";
import "./pie.css";

export default function Pie() {
  return (
    <footer className="pie">
      <div className="contenedor pie__grilla">
        <div className="pie__marca">
          <Logo />
          <p>Joyas de oro y plata.</p>
        </div>

        <nav aria-label="Tienda">
          <p className="etiqueta pie__titulo">Tienda</p>
          <ul>
            <li><Link to="/catalogo">Catálogo</Link></li>
            <li><Link to="/colecciones">Colecciones</Link></li>
            <li><Link to="/favoritos">Favoritos</Link></li>
            <li><Link to="/carrito">Carrito</Link></li>
          </ul>
        </nav>

        <nav aria-label="Información">
          <p className="etiqueta pie__titulo">Información</p>
          <ul>
            <li><Link to="/nosotros">Nosotros</Link></li>
            {/* PLACEHOLDER: redes sociales de prueba */}
            <li><a href="https://www.instagram.com/" target="_blank" rel="noreferrer">Instagram</a></li>
          </ul>
        </nav>
      </div>

      <div className="contenedor pie__final">
        <p>Demo de portafolio: los productos, precios y fotos son de prueba.</p>
      </div>
    </footer>
  );
}

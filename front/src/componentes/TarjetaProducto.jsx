import { Link } from "react-router-dom";
import { formatearPrecio } from "../datos/productos.js";
import BotonFavorito from "./BotonFavorito.jsx";
import "./tarjeta-producto.css";

export default function TarjetaProducto({ producto, nivelTitulo = 3 }) {
  const [foto, fotoHover] = producto.fotos;
  const Titulo = `h${nivelTitulo}`;
  const sinStock = producto.stock === 0;

  return (
    <article className="tarjeta">
      <div className="tarjeta__foto">
        <img src={foto.src} alt={foto.alt} loading="lazy" width="800" height="800" />
        {fotoHover && (
          <img className="tarjeta__foto-hover" src={fotoHover.src} alt="" loading="lazy" width="800" height="800" />
        )}
        {sinStock && <p className="etiqueta tarjeta__sin-stock">Sin stock</p>}
        <BotonFavorito producto={producto} className="tarjeta__favorito" />
      </div>

      <div className="tarjeta__datos">
        <Titulo className="tarjeta__nombre">
          {/* El link cubre toda la tarjeta (ver el CSS) */}
          <Link to={`/producto/${producto.id}`}>{producto.nombre}</Link>
        </Titulo>
        <p className="tarjeta__precio">{formatearPrecio(producto.precio)}</p>
        <p className="etiqueta tarjeta__material">{producto.material}</p>
      </div>
    </article>
  );
}

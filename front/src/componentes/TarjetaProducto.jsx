import { Link } from "react-router-dom";
import { useFavoritos } from "../contexto/favoritos-contexto.js";
import { formatearPrecio } from "../datos/productos.js";
import { IconoCorazon } from "./Iconos.jsx";
import "./tarjeta-producto.css";

export default function TarjetaProducto({ producto }) {
  const { esFavorito, alternar } = useFavoritos();
  const favorito = esFavorito(producto.id);

  return (
    <article className="tarjeta">
      <div className="tarjeta__foto">
        <img src={producto.foto} alt={producto.descripcionFoto} loading="lazy" width="800" height="800" />
        {producto.fotoHover && (
          <img
            className="tarjeta__foto-hover"
            src={producto.fotoHover}
            alt=""
            loading="lazy"
            width="800"
            height="800"
          />
        )}
        <button
          type="button"
          className="tarjeta__favorito"
          aria-pressed={favorito}
          aria-label={`Guardar ${producto.nombre} en favoritos`}
          onClick={() => alternar(producto.id)}
        >
          <IconoCorazon lleno={favorito} tamano={20} />
        </button>
      </div>

      <div className="tarjeta__datos">
        <h3 className="tarjeta__nombre">
          {/* El link cubre toda la tarjeta (ver el CSS) */}
          <Link to={`/producto/${producto.id}`}>{producto.nombre}</Link>
        </h3>
        <p className="tarjeta__precio">{formatearPrecio(producto.precio)}</p>
        <p className="etiqueta tarjeta__material">{producto.material}</p>
      </div>
    </article>
  );
}

import { useFavoritos } from "../contexto/favoritos-contexto.js";
import { IconoCorazon } from "./Iconos.jsx";
import "./boton-favorito.css";

// Corazón para guardar o sacar un producto de favoritos
export default function BotonFavorito({ producto, className = "", conTexto = false }) {
  const { esFavorito, alternar } = useFavoritos();
  const favorito = esFavorito(producto.id);

  return (
    <button
      type="button"
      className={`boton-favorito ${conTexto ? "boton-favorito--con-texto" : ""} ${className}`}
      aria-pressed={favorito}
      aria-label={conTexto ? undefined : `Guardar ${producto.nombre} en favoritos`}
      onClick={() => alternar(producto.id)}
    >
      <IconoCorazon lleno={favorito} tamano={20} />
      {conTexto && <span>{favorito ? "En favoritos" : "Guardar en favoritos"}</span>}
    </button>
  );
}

import { Link } from "react-router-dom";
import EstadoCarga from "../componentes/EstadoCarga.jsx";
import { useProductos } from "../contexto/productos-contexto.js";
import { colecciones, fotoGrande } from "../datos/colecciones.js";
import { useTitulo } from "../utilidades/use-titulo.js";
import "./colecciones.css";

// /colecciones: cada colección con su foto grande, una bajada y cuántas joyas tiene
export default function Colecciones() {
  useTitulo("Colecciones");
  const { estado, productos, buscarProducto } = useProductos();

  return (
    <div className="pagina contenedor">
      <h1 className="pagina__titulo">Colecciones</h1>
      <p className="colecciones__intro">Las joyas agrupadas por estilo, para encontrar más rápido lo que buscás.</p>

      {estado !== "listo" ? (
        <EstadoCarga />
      ) : (
        <ul className="colecciones">
          {colecciones.map((c, i) => {
            const cantidad = productos.filter((p) => p.coleccion === c.slug).length;
            const foto = buscarProducto(c.portada)?.fotos[0];
            return (
              <li key={c.slug}>
                <article className="coleccion-tarjeta" aria-labelledby={`coleccion-${c.slug}`}>
                  <div className="coleccion-tarjeta__foto">
                    {foto && <img src={fotoGrande(foto.src, 1200, 900)} alt={foto.alt} width="1200" height="900" loading={i === 0 ? "eager" : "lazy"} />}
                  </div>
                  <div className="coleccion-tarjeta__texto">
                    <p className="etiqueta coleccion-tarjeta__cantidad">
                      {cantidad === 1 ? "1 joya" : `${cantidad} joyas`}
                    </p>
                    <h2 id={`coleccion-${c.slug}`} className="coleccion-tarjeta__nombre">
                      {c.nombre}
                    </h2>
                    <p>{c.bajada}</p>
                    <Link to={`/colecciones/${c.slug}`} className="link">
                      Ver colección<span className="solo-lectores"> {c.nombre}</span> →
                    </Link>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

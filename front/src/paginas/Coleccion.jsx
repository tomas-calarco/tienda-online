import { Link, useParams } from "react-router-dom";
import EstadoCarga from "../componentes/EstadoCarga.jsx";
import TarjetaProducto from "../componentes/TarjetaProducto.jsx";
import { useProductos } from "../contexto/productos-contexto.js";
import { buscarColeccion, fotoGrande } from "../datos/colecciones.js";
import { useTitulo } from "../utilidades/use-titulo.js";
import NoEncontrado from "./NoEncontrado.jsx";
import "./colecciones.css";

// /colecciones/:slug: la foto, el texto y las joyas de una colección
export default function Coleccion() {
  const { slug } = useParams();
  const coleccion = buscarColeccion(slug);
  return coleccion ? <DetalleColeccion coleccion={coleccion} /> : <NoEncontrado />;
}

function DetalleColeccion({ coleccion }) {
  useTitulo(`Colección ${coleccion.nombre}`);
  const { estado, productos, buscarProducto } = useProductos();
  const listo = estado === "listo";
  const joyas = listo ? productos.filter((p) => p.coleccion === coleccion.slug) : [];
  const foto = listo ? buscarProducto(coleccion.portada)?.fotos[0] : null;

  return (
    <div className="pagina contenedor">
      <nav aria-label="Estás en" className="migas">
        <ol>
          <li><Link to="/colecciones">Colecciones</Link></li>
          <li aria-current="page">{coleccion.nombre}</li>
        </ol>
      </nav>

      <header className="coleccion-portada">
        <div className="coleccion-portada__texto">
          <p className="etiqueta coleccion-portada__etiqueta">Colección</p>
          <h1 className="coleccion-portada__nombre">{coleccion.nombre}</h1>
          <p className="coleccion-portada__bajada">{coleccion.bajada}</p>
          <p>{coleccion.texto}</p>
        </div>
        <div className="coleccion-portada__foto">
          {foto && <img src={fotoGrande(foto.src, 1400, 1050)} alt={foto.alt} width="1400" height="1050" />}
        </div>
      </header>

      {!listo ? (
        <EstadoCarga />
      ) : joyas.length === 0 ? (
        <div className="vacio">
          <h2>Todavía no hay joyas en esta colección</h2>
          <Link to="/catalogo" className="boton boton--principal">
            Ver el catálogo
          </Link>
        </div>
      ) : (
        <section aria-labelledby="titulo-joyas">
          <h2 id="titulo-joyas" className="coleccion__subtitulo">
            {joyas.length === 1 ? "1 joya" : `${joyas.length} joyas`}
          </h2>
          <ul className="grilla-productos">
            {joyas.map((producto) => (
              <li key={producto.id}>
                <TarjetaProducto producto={producto} nivelTitulo={3} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

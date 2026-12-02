import { Link } from "react-router-dom";
import TarjetaProducto from "../componentes/TarjetaProducto.jsx";
import { buscarProducto, fotoPortada, productosPorNovedad } from "../datos/productos.js";
import "./inicio.css";

const novedades = productosPorNovedad.slice(0, 4);
// PLACEHOLDER: más adelante esto va a salir de las ventas reales
const masElegidos = ["collar-perlas", "anillo-rosa", "collar-corazon", "aros-piedra"].map(buscarProducto);

export default function Inicio() {
  return (
    <div className="escenario">
      {/* Foto fija de fondo: las secciones de productos suben por encima */}
      <div className="escenario__fondo">
        <img
          src={fotoPortada}
          alt="Mujer con collares de oro superpuestos" // PLACEHOLDER: foto de prueba
          fetchPriority="high"
        />
      </div>

      <div className="escenario__contenido">
        <section className="portada" aria-labelledby="titulo-portada">
          <div className="contenedor portada__texto">
            <p className="etiqueta">Oro y plata</p>
            <h1 id="titulo-portada">Joyas que guardan la luz</h1>
            <Link to="/catalogo" className="boton boton--claro">
              Ver catálogo
            </Link>
          </div>
        </section>

        <section className="vitrina" aria-labelledby="titulo-novedades">
          <div className="vitrina__encabezado">
            <h2 id="titulo-novedades">Novedades</h2>
            <Link to="/catalogo" className="link">
              Ver todo →
            </Link>
          </div>
          <ul className="grilla-productos">
            {novedades.map((producto) => (
              <li key={producto.id}>
                <TarjetaProducto producto={producto} />
              </li>
            ))}
          </ul>
        </section>

        {/* Hueco sin fondo: se vuelve a ver la foto */}
        <section className="pausa" aria-labelledby="titulo-pausa">
          <div className="contenedor">
            <h2 id="titulo-pausa">Anillos, collares, pulseras y aros</h2>
            <p>Piezas en oro y plata para usar todos los días.</p>
          </div>
        </section>

        <section className="vitrina" aria-labelledby="titulo-elegidos">
          <div className="vitrina__encabezado">
            <h2 id="titulo-elegidos">Lo más elegido</h2>
            <Link to="/catalogo" className="link">
              Ver todo →
            </Link>
          </div>
          <ul className="grilla-productos">
            {masElegidos.map((producto) => (
              <li key={producto.id}>
                <TarjetaProducto producto={producto} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

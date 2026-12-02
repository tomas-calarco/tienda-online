import { Link } from "react-router-dom";
import TarjetaProducto from "../componentes/TarjetaProducto.jsx";
import EstadoCarga from "../componentes/EstadoCarga.jsx";
import { useProductos } from "../contexto/productos-contexto.js";
import { fotoPortada } from "../datos/productos.js";
import "./inicio.css";

// PLACEHOLDER: más adelante esto va a salir de las ventas reales
const slugsMasElegidos = ["collar-perlas", "anillo-rosa", "collar-corazon", "aros-piedra"];

function Vitrina({ lista }) {
  const { estado } = useProductos();
  if (estado !== "listo") return <EstadoCarga />;
  return (
    <ul className="grilla-productos">
      {lista.map((producto) => (
        <li key={producto.id}>
          <TarjetaProducto producto={producto} />
        </li>
      ))}
    </ul>
  );
}

export default function Inicio() {
  const { productos, buscarProducto } = useProductos();
  const novedades = productos.slice(0, 4);
  const masElegidos = slugsMasElegidos.map(buscarProducto).filter(Boolean);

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
          <Vitrina lista={novedades} />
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
          <Vitrina lista={masElegidos} />
        </section>
      </div>
    </div>
  );
}

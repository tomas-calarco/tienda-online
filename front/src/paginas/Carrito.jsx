import { Link } from "react-router-dom";
import SelectorCantidad from "../componentes/SelectorCantidad.jsx";
import { useCarrito } from "../contexto/carrito-contexto.js";
import EstadoCarga from "../componentes/EstadoCarga.jsx";
import { useProductos } from "../contexto/productos-contexto.js";
import { formatearPrecio } from "../datos/productos.js";
import { armarResumen } from "../utilidades/resumen-carrito.js";
import { useTitulo } from "../utilidades/use-titulo.js";
import "./carrito.css";

export default function Carrito() {
  useTitulo("Carrito");
  const { items, cambiarCantidad, quitar } = useCarrito();
  const { estado, buscarProducto } = useProductos();
  const { lineas, subtotal } = armarResumen(items, buscarProducto);

  if (estado !== "listo") {
    return (
      <div className="pagina contenedor">
        <EstadoCarga titulo="Carrito" />
      </div>
    );
  }

  if (lineas.length === 0) {
    return (
      <div className="pagina contenedor">
        <h1 className="pagina__titulo">Carrito</h1>
        <div className="vacio">
          <h2>Tu carrito está vacío</h2>
          <p>Cuando agregues una joya, la vas a ver acá.</p>
          <Link to="/catalogo" className="boton boton--principal">
            Ver el catálogo
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pagina contenedor">
      <h1 className="pagina__titulo">Carrito</h1>

      <div className="carrito">
        <ul className="carrito__lista" aria-label="Productos en el carrito">
          {lineas.map(({ producto, cantidad, total }) => (
            <li key={producto.id} className="linea">
              <Link to={`/producto/${producto.id}`} className="linea__foto" tabIndex={-1} aria-hidden="true">
                <img src={producto.fotos[0].miniatura} alt="" width="160" height="160" />
              </Link>
              <div className="linea__datos">
                <h2 className="linea__nombre">
                  <Link to={`/producto/${producto.id}`}>{producto.nombre}</Link>
                </h2>
                <p className="etiqueta linea__material">{producto.material}</p>
                <p className="linea__unitario">{formatearPrecio(producto.precio)} c/u</p>
              </div>
              <div className="linea__acciones">
                <SelectorCantidad
                  valor={cantidad}
                  maximo={producto.stock}
                  alCambiar={(n) => cambiarCantidad(producto.id, n)}
                  nombre={producto.nombre}
                />
                <button type="button" className="link linea__quitar" onClick={() => quitar(producto.id)}>
                  Quitar<span className="solo-lectores"> {producto.nombre}</span>
                </button>
              </div>
              <p className="linea__total">{formatearPrecio(total)}</p>
            </li>
          ))}
        </ul>

        <aside className="resumen" aria-labelledby="titulo-resumen">
          <h2 id="titulo-resumen" className="resumen__titulo">Resumen</h2>
          <dl className="resumen__filas">
            <div>
              <dt>Subtotal</dt>
              <dd>{formatearPrecio(subtotal)}</dd>
            </div>
            <div>
              <dt>Envío</dt>
              <dd>Gratis</dd>
            </div>
            <div className="resumen__total">
              <dt>Total</dt>
              <dd>{formatearPrecio(subtotal)}</dd>
            </div>
          </dl>
          <p className="resumen__nota">Envío gratis a domicilio o retiro en el local: lo elegís en el próximo paso.</p>
          <Link to="/checkout" className="boton boton--principal resumen__boton">
            Finalizar compra
          </Link>
          <Link to="/catalogo" className="link">
            Seguir comprando
          </Link>
        </aside>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import BotonFavorito from "../componentes/BotonFavorito.jsx";
import SelectorCantidad from "../componentes/SelectorCantidad.jsx";
import TarjetaProducto from "../componentes/TarjetaProducto.jsx";
import { useCarrito } from "../contexto/carrito-contexto.js";
import EstadoCarga from "../componentes/EstadoCarga.jsx";
import { useProductos } from "../contexto/productos-contexto.js";
import { buscarColeccion } from "../datos/colecciones.js";
import { formatearPrecio, tipos } from "../datos/productos.js";
import { useTitulo } from "../utilidades/use-titulo.js";
import NoEncontrado from "./NoEncontrado.jsx";
import "./producto.css";

// Hasta 4 productos parecidos: primero del mismo tipo, después del mismo material
function relacionados(productos, producto) {
  const otros = productos.filter((p) => p.id !== producto.id);
  const mismoTipo = otros.filter((p) => p.tipo === producto.tipo);
  const mismoMaterial = otros.filter((p) => p.tipo !== producto.tipo && p.material === producto.material);
  return [...mismoTipo, ...mismoMaterial].slice(0, 4);
}

export default function Producto() {
  const { id } = useParams();
  const { estado, buscarProducto } = useProductos();
  if (estado !== "listo") {
    return (
      <div className="pagina contenedor">
        <EstadoCarga />
      </div>
    );
  }
  const producto = buscarProducto(id);
  // key: al pasar de un producto a otro, la ficha arranca de cero (foto 1, cantidad 1)
  return producto ? <FichaProducto key={producto.id} producto={producto} /> : <NoEncontrado />;
}

function FichaProducto({ producto }) {
  useTitulo(producto.nombre);
  const { productos } = useProductos();
  const { agregar, cantidadDe } = useCarrito();
  const [fotoActual, setFotoActual] = useState(0);
  const [cantidad, setCantidad] = useState(1);
  const [agotoAlAgregar, setAgotoAlAgregar] = useState(false);
  const linkCarrito = useRef(null);

  // Lo que todavía se puede sumar sin pasarse del stock (el servidor lo va a volver a controlar al comprar)
  const disponible = producto.stock - cantidadDe(producto.id);
  const sinStock = producto.stock === 0;
  const tipo = tipos.find((t) => t.valor === producto.tipo);
  const coleccion = buscarColeccion(producto.coleccion);
  const cantidadValida = Math.max(1, Math.min(cantidad, disponible));

  // Si al agregar se acabaron las unidades, el botón desaparece: llevamos el foco al link del carrito
  useEffect(() => {
    if (agotoAlAgregar) linkCarrito.current?.focus();
  }, [agotoAlAgregar]);

  return (
    <div className="pagina contenedor">
      <nav aria-label="Estás en" className="migas">
        <ol>
          <li><Link to="/catalogo">Catálogo</Link></li>
          <li><Link to={`/catalogo?tipo=${producto.tipo}`}>{tipo?.texto}</Link></li>
          <li aria-current="page">{producto.nombre}</li>
        </ol>
      </nav>

      <div className="ficha">
        <div className="galeria">
          <div className="galeria__principal">
            <img
              src={producto.fotos[fotoActual].src}
              alt={producto.fotos[fotoActual].alt}
              width="800"
              height="800"
            />
          </div>
          {producto.fotos.length > 1 && (
            <ul className="galeria__miniaturas" aria-label="Fotos del producto">
              {producto.fotos.map((foto, i) => (
                <li key={foto.src}>
                  <button
                    type="button"
                    className="galeria__miniatura"
                    aria-pressed={i === fotoActual}
                    onClick={() => setFotoActual(i)}
                  >
                    <img src={foto.miniatura} alt={`Ver foto ${i + 1}: ${foto.alt}`} width="80" height="80" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="ficha__datos">
          <p className="etiqueta ficha__material">{producto.material}</p>
          <h1 className="ficha__nombre">{producto.nombre}</h1>
          <p className="ficha__precio">{formatearPrecio(producto.precio)}</p>
          <p className="ficha__descripcion">{producto.descripcion}</p>
          {coleccion && (
            <p>
              <Link to={`/colecciones/${coleccion.slug}`} className="link">
                Ver la colección {coleccion.nombre} →
              </Link>
            </p>
          )}

          {sinStock ? (
            <p className="ficha__stock ficha__stock--sin">Sin stock por ahora.</p>
          ) : disponible <= 0 ? (
            <p className="ficha__stock">
              Ya tenés en el carrito todas las unidades disponibles.{" "}
              <Link to="/carrito" className="link" ref={linkCarrito}>
                Ver carrito
              </Link>
            </p>
          ) : (
            <>
              <p className="ficha__stock ficha__stock--hay">
                {producto.stock <= 3 ? `Quedan ${producto.stock}` : "Disponible"}
              </p>
              <div className="ficha__compra">
                <SelectorCantidad
                  valor={cantidadValida}
                  maximo={disponible}
                  alCambiar={setCantidad}
                  nombre={producto.nombre}
                />
                <button
                  type="button"
                  className="boton boton--principal ficha__agregar"
                  onClick={() => {
                    agregar(producto.id, cantidadValida);
                    setCantidad(1);
                    if (cantidadValida >= disponible) setAgotoAlAgregar(true);
                  }}
                >
                  Agregar al carrito
                </button>
              </div>
            </>
          )}

          {sinStock && (
            <button type="button" className="boton boton--principal ficha__agregar" disabled>
              Sin stock
            </button>
          )}

          <BotonFavorito producto={producto} conTexto className="ficha__favorito" />
        </div>
      </div>

      <section className="relacionados" aria-labelledby="titulo-relacionados">
        <h2 id="titulo-relacionados">También te puede gustar</h2>
        <ul className="grilla-productos">
          {relacionados(productos, producto).map((p) => (
            <li key={p.id}>
              <TarjetaProducto producto={p} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

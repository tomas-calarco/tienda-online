import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useCarrito } from "../contexto/carrito-contexto.js";
import { formatearPrecio } from "../datos/productos.js";
import { armarResumen } from "../utilidades/resumen-carrito.js";
import { useTitulo } from "../utilidades/use-titulo.js";
import "./carrito.css";
import "./checkout.css";

// IMPORTANTE: esto es solo el front. Cuando exista el backend, el servidor va a volver a
// validar estos datos y a calcular el precio, el stock y el envío: nunca se confía en lo que manda el navegador.

const campos = [
  { nombre: "nombre", etiqueta: "Nombre y apellido", tipo: "text", autocompletar: "name" },
  { nombre: "email", etiqueta: "Email", tipo: "email", autocompletar: "email" },
  { nombre: "telefono", etiqueta: "Teléfono", tipo: "tel", autocompletar: "tel", ayuda: "Con código de área, por ejemplo 11 2345 6789." },
  { nombre: "direccion", etiqueta: "Dirección de envío", tipo: "text", autocompletar: "street-address", ayuda: "Calle, número, piso, localidad y código postal." },
];

const metodosDePago = [
  { valor: "mercado-pago", texto: "Mercado Pago" },
  { valor: "tarjeta", texto: "Tarjeta de crédito o débito" },
  { valor: "transferencia", texto: "Transferencia bancaria" },
];

function validar(datos) {
  const errores = {};
  if (datos.nombre.trim().length < 3) errores.nombre = "Escribí tu nombre y apellido.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(datos.email.trim())) errores.email = "Escribí un email válido, por ejemplo nombre@correo.com.";
  const digitos = datos.telefono.replace(/\D/g, "");
  if (!/^[\d\s()+-]*$/.test(datos.telefono) || digitos.length < 8 || digitos.length > 15)
    errores.telefono = "Escribí un teléfono válido, solo con números.";
  if (datos.direccion.trim().length < 6) errores.direccion = "Escribí la dirección completa para el envío.";
  return errores;
}

export default function Checkout() {
  useTitulo("Finalizar compra");
  const { items } = useCarrito();
  const { lineas, subtotal } = armarResumen(items);
  const [datos, setDatos] = useState({ nombre: "", email: "", telefono: "", direccion: "" });
  const [tocados, setTocados] = useState({});
  const [aviso, setAviso] = useState("");
  const formulario = useRef(null);

  const errores = validar(datos);
  const errorVisible = (campo) => (tocados[campo] ? errores[campo] : undefined);

  function pagar(metodo) {
    setTocados({ nombre: true, email: true, telefono: true, direccion: true });
    const primero = campos.find((c) => errores[c.nombre]);
    if (primero) {
      setAviso("");
      formulario.current?.querySelector(`#${primero.nombre}`)?.focus();
      return;
    }
    // Los pagos todavía no funcionan: por ahora solo mostramos el aviso
    setAviso(`Los pagos se habilitan pronto. Todavía no se puede pagar con ${metodo.texto}.`);
  }

  if (lineas.length === 0) {
    return (
      <div className="pagina contenedor">
        <h1 className="pagina__titulo">Finalizar compra</h1>
        <div className="vacio">
          <h2>No hay nada para comprar todavía</h2>
          <p>Agregá alguna joya al carrito para seguir.</p>
          <Link to="/catalogo" className="boton boton--principal">
            Ver el catálogo
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pagina contenedor">
      <h1 className="pagina__titulo">Finalizar compra</h1>

      <div className="checkout">
        <form ref={formulario} className="checkout__formulario" noValidate onSubmit={(e) => e.preventDefault()}>
          <fieldset className="checkout__bloque">
            <legend className="checkout__subtitulo">Tus datos</legend>
            {campos.map((c) => {
              const error = errorVisible(c.nombre);
              const descripcion = [c.ayuda && `${c.nombre}-ayuda`, error && `${c.nombre}-error`].filter(Boolean).join(" ");
              return (
                <div className="campo" key={c.nombre}>
                  <label htmlFor={c.nombre}>{c.etiqueta}</label>
                  <input
                    id={c.nombre}
                    name={c.nombre}
                    type={c.tipo}
                    autoComplete={c.autocompletar}
                    value={datos[c.nombre]}
                    onChange={(e) => setDatos({ ...datos, [c.nombre]: e.target.value })}
                    onBlur={() => setTocados({ ...tocados, [c.nombre]: true })}
                    aria-invalid={error ? "true" : undefined}
                    aria-describedby={descripcion || undefined}
                    required
                  />
                  {c.ayuda && (
                    <p id={`${c.nombre}-ayuda`} className="campo__ayuda">
                      {c.ayuda}
                    </p>
                  )}
                  {error && (
                    <p id={`${c.nombre}-error`} className="campo__error">
                      {error}
                    </p>
                  )}
                </div>
              );
            })}
          </fieldset>

          <fieldset className="checkout__bloque">
            <legend className="checkout__subtitulo">Pago</legend>
            <div className="pagos">
              {metodosDePago.map((m) => (
                <button key={m.valor} type="button" className="boton boton--secundario pagos__boton" onClick={() => pagar(m)}>
                  Pagar con {m.texto}
                </button>
              ))}
            </div>
            <div role="status" aria-live="polite">
              {aviso && <p className="pagos__aviso">{aviso}</p>}
            </div>
          </fieldset>
        </form>

        <aside className="resumen" aria-labelledby="titulo-resumen">
          <h2 id="titulo-resumen" className="resumen__titulo">Tu pedido</h2>
          <ul className="resumen__lineas">
            {lineas.map(({ producto, cantidad, total }) => (
              <li key={producto.id}>
                <img src={producto.fotos[0].miniatura} alt="" width="56" height="56" />
                <span>
                  {producto.nombre} <span className="resumen__cantidad">× {cantidad}</span>
                </span>
                <span>{formatearPrecio(total)}</span>
              </li>
            ))}
          </ul>
          <dl className="resumen__filas">
            <div>
              <dt>Subtotal</dt>
              <dd>{formatearPrecio(subtotal)}</dd>
            </div>
            <div>
              <dt>Envío</dt>
              <dd>A calcular</dd>
            </div>
            <div className="resumen__total">
              <dt>Total</dt>
              <dd>{formatearPrecio(subtotal)}</dd>
            </div>
          </dl>
          <Link to="/carrito" className="link">
            Editar carrito
          </Link>
        </aside>
      </div>
    </div>
  );
}

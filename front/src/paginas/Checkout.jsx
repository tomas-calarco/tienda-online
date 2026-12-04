import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import EstadoCarga from "../componentes/EstadoCarga.jsx";
import { useCarrito } from "../contexto/carrito-contexto.js";
import { useProductos } from "../contexto/productos-contexto.js";
import { crearPedido } from "../datos/api.js";
import { formatearPrecio } from "../datos/productos.js";
import { retiro } from "../datos/tienda.js";
import { armarResumen } from "../utilidades/resumen-carrito.js";
import { useTitulo } from "../utilidades/use-titulo.js";
import "./carrito.css";
import "./checkout.css";

// Esta validación es solo para ayudar a completar el formulario.
// El servidor vuelve a validar todo y calcula el precio, el stock y el total: nunca confía en el navegador.

const campos = [
  { nombre: "nombre", etiqueta: "Nombre y apellido", tipo: "text", autocompletar: "name" },
  { nombre: "email", etiqueta: "Email", tipo: "email", autocompletar: "email" },
  { nombre: "telefono", etiqueta: "Teléfono", tipo: "tel", autocompletar: "tel", ayuda: "Con código de área, por ejemplo 11 2345 6789." },
  { nombre: "direccion", etiqueta: "Dirección de envío", tipo: "text", autocompletar: "street-address", ayuda: "Calle, número, piso, localidad y código postal." },
];

const metodosDePago = [
  { valor: "mercadopago", texto: "Mercado Pago" },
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
  if (datos.entrega === "envio" && datos.direccion.trim().length < 6) errores.direccion = "Escribí la dirección completa para el envío.";
  return errores;
}

export default function Checkout() {
  useTitulo("Finalizar compra");
  const { items, vaciar } = useCarrito();
  const { estado, buscarProducto, recargar } = useProductos();
  const { lineas, subtotal } = armarResumen(items, buscarProducto);
  const [datos, setDatos] = useState({ nombre: "", email: "", telefono: "", entrega: "envio", direccion: "" });
  const [tocados, setTocados] = useState({});
  const [erroresServidor, setErroresServidor] = useState({});
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [confirmado, setConfirmado] = useState(null);
  const formulario = useRef(null);

  const errores = { ...erroresServidor, ...validar(datos) };
  const errorVisible = (campo) => (tocados[campo] ? errores[campo] : undefined);
  // La dirección solo se pide si es con envío
  const camposVisibles = campos.filter((c) => c.nombre !== "direccion" || datos.entrega === "envio");

  async function pagar(metodo) {
    setTocados({ nombre: true, email: true, telefono: true, direccion: true });
    const primero = camposVisibles.find((c) => errores[c.nombre]);
    if (primero) {
      setAviso("");
      formulario.current?.querySelector(`#${primero.nombre}`)?.focus();
      return;
    }

    setEnviando(true);
    setAviso("");
    try {
      const pedido = await crearPedido({ datos: { ...datos, metodoPago: metodo.valor }, lineas });
      setConfirmado({ ...pedido, metodo: metodo.texto, email: datos.email.trim() });
      vaciar();
      recargar(); // el stock cambió: traemos los productos de nuevo
    } catch (e) {
      // Errores de un campo puntual (por ejemplo el email): los mostramos debajo del campo
      const porCampo = Object.fromEntries((e.campos ?? []).filter((c) => campos.some((x) => x.nombre === c.campo)).map((c) => [c.campo, c.mensaje]));
      setErroresServidor(porCampo);
      setAviso(e.message);
      if (e.estado === 409 || e.estado === 400) recargar(); // puede haber cambiado el stock
    } finally {
      setEnviando(false);
    }
  }

  // Dibuja un campo del formulario con su ayuda y su error
  function dibujarCampo(c) {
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
          onChange={(e) => {
            setDatos({ ...datos, [c.nombre]: e.target.value });
            if (erroresServidor[c.nombre]) setErroresServidor({ ...erroresServidor, [c.nombre]: undefined });
          }}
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
  }

  if (confirmado) return <Confirmacion pedido={confirmado} />;

  if (estado !== "listo") {
    return (
      <div className="pagina contenedor">
        <EstadoCarga titulo="Finalizar compra" />
      </div>
    );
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
          <fieldset className="checkout__bloque" disabled={enviando}>
            <legend className="checkout__subtitulo">Tus datos</legend>
            {campos.filter((c) => c.nombre !== "direccion").map(dibujarCampo)}
          </fieldset>

          <fieldset className="checkout__bloque" disabled={enviando}>
            <legend className="checkout__subtitulo">¿Cómo lo recibís?</legend>
            <label className="opcion">
              <input
                type="radio"
                name="entrega"
                value="envio"
                checked={datos.entrega === "envio"}
                onChange={() => setDatos({ ...datos, entrega: "envio" })}
              />
              Envío a domicilio <span className="campo__ayuda">(gratis)</span>
            </label>
            <label className="opcion">
              <input
                type="radio"
                name="entrega"
                value="retiro"
                checked={datos.entrega === "retiro"}
                onChange={() => setDatos({ ...datos, entrega: "retiro" })}
                aria-describedby="retiro-detalle"
              />
              Retiro en el local
            </label>
            <p id="retiro-detalle" className="campo__ayuda">
              Retiro: {retiro.direccion} · {retiro.horario}
            </p>
            {datos.entrega === "envio" && dibujarCampo(campos.find((c) => c.nombre === "direccion"))}
          </fieldset>

          <fieldset className="checkout__bloque" disabled={enviando}>
            <legend className="checkout__subtitulo">Pago</legend>
            <p className="campo__ayuda">
              Al elegir cómo pagar, reservamos tu pedido y te escribimos por email para coordinar el pago.
            </p>
            <div className="pagos">
              {metodosDePago.map((m) => (
                <button key={m.valor} type="button" className="boton boton--secundario pagos__boton" onClick={() => pagar(m)}>
                  Pagar con {m.texto}
                </button>
              ))}
            </div>
            <div role="status" aria-live="polite">
              {enviando && <p className="campo__ayuda">Reservando tu pedido…</p>}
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
              <dt>{datos.entrega === "envio" ? "Envío" : "Retiro"}</dt>
              <dd>Gratis</dd>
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

// Pantalla de "pedido recibido", con el número y el total que calculó el servidor
function Confirmacion({ pedido }) {
  const titulo = useRef(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    titulo.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="pagina contenedor">
      <div className="vacio confirmacion">
        <p className="etiqueta">Pedido n.º {pedido.id}</p>
        <h1 ref={titulo} tabIndex={-1} className="pagina__titulo">
          ¡Gracias! Recibimos tu pedido
        </h1>
        <p>
          Total: <strong>{formatearPrecio(pedido.total)}</strong>.
        </p>
        <p>
          Te mandamos el detalle a <strong>{pedido.email}</strong>. Los pagos con {pedido.metodo} se habilitan pronto: te
          vamos a escribir para coordinar el pago.
        </p>
        <Link to="/catalogo" className="boton boton--principal">
          Seguir mirando
        </Link>
      </div>
    </div>
  );
}

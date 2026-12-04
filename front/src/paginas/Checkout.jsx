import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import EstadoCarga from "../componentes/EstadoCarga.jsx";
import { useCarrito } from "../contexto/carrito-contexto.js";
import { useProductos } from "../contexto/productos-contexto.js";
import { crearPedido } from "../datos/api.js";
import { formatearPrecio } from "../datos/productos.js";
import { retiro } from "../datos/tienda.js";
import { esUrlDeMercadoPago, guardarPagoPendiente } from "../utilidades/pago-pendiente.js";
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
  { valor: "mercadopago", texto: "Pagar con Mercado Pago", detalle: "Tarjeta de crédito, débito o dinero en cuenta" },
  { valor: "transferencia", texto: "Pagar con transferencia", detalle: "Te mandamos los datos bancarios por mail" },
];

const formatearHora = (fecha) =>
  new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short", hourCycle: "h23" }).format(new Date(fecha));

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
  const [yendoAPagar, setYendoAPagar] = useState(false);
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
      if (pedido.urlPago && esUrlDeMercadoPago(pedido.urlPago)) {
        // A pagar en Mercado Pago: al terminar, vuelve a /pago/resultado.
        // El carrito NO se vacía todavía: si el pago se rechaza, el cliente vuelve y lo tiene igual para reintentar.
        guardarPagoPendiente(pedido);
        setYendoAPagar(true);
        window.location.assign(pedido.urlPago);
        return;
      }
      vaciar();
      setConfirmado({ ...pedido, email: datos.email.trim() });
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

  if (yendoAPagar) {
    return (
      <div className="pagina contenedor">
        <div className="vacio" role="status">
          <h1 className="pagina__titulo">Te llevamos a Mercado Pago…</h1>
          <p>Tu pedido ya está reservado. Si la página no cambia en unos segundos, revisá tu conexión.</p>
        </div>
      </div>
    );
  }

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
            <p className="pagos__demo">
              <strong>Tienda de demostración:</strong> pagá con las tarjetas de prueba de Mercado Pago. No se cobra dinero real.
            </p>
            <p className="campo__ayuda">
              Al elegir cómo pagar, reservamos tu pedido: 30 minutos con Mercado Pago y 48 horas con transferencia.
            </p>
            <div className="pagos">
              {metodosDePago.map((m) => (
                <button
                  key={m.valor}
                  type="button"
                  className="boton boton--secundario pagos__boton"
                  onClick={() => pagar(m)}
                >
                  {m.texto}
                  <span className="pagos__detalle">
                    {m.detalle}
                  </span>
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
        {pedido.transferencia ? (
          <DatosTransferencia pedido={pedido} />
        ) : (
          <p>
            Te mandamos el detalle a <strong>{pedido.email}</strong>.
          </p>
        )}
        <Link to="/catalogo" className="boton boton--principal">
          Seguir mirando
        </Link>
      </div>
    </div>
  );
}

// Datos para pagar por transferencia (vienen del servidor; también se mandan por mail)
function DatosTransferencia({ pedido }) {
  const t = pedido.transferencia;
  return (
    <div className="transferencia">
      <p>
        Pagá por transferencia con estos datos. También te los mandamos a <strong>{pedido.email}</strong>.
      </p>
      <dl className="transferencia__datos">
        <div>
          <dt>Titular</dt>
          <dd>{t.titular}</dd>
        </div>
        <div>
          <dt>Banco</dt>
          <dd>{t.banco}</dd>
        </div>
        <div>
          <dt>CBU</dt>
          <dd>{t.cbu}</dd>
        </div>
        <div>
          <dt>Alias</dt>
          <dd>{t.alias}</dd>
        </div>
        <div>
          <dt>Monto</dt>
          <dd>{formatearPrecio(pedido.total)}</dd>
        </div>
      </dl>
      <p>
        Enviá el comprobante por WhatsApp al <strong>{t.whatsapp}</strong> indicando tu número de pedido (
        <strong>n.º {pedido.id}</strong>). Apenas lo recibamos, lo marcamos como pagado y te avisamos por mail.
      </p>
      {pedido.venceEl && (
        <p className="campo__ayuda">
          Tu pedido queda reservado hasta el {formatearHora(pedido.venceEl)} h. Si para entonces no recibimos el pago, se cancela
          solo.
        </p>
      )}
    </div>
  );
}

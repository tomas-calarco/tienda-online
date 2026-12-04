import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useCarrito } from "../contexto/carrito-contexto.js";
import { useProductos } from "../contexto/productos-contexto.js";
import { verificarPago } from "../datos/api.js";
import { formatearPrecio } from "../datos/productos.js";
import { borrarPagoPendiente, leerPagoPendiente } from "../utilidades/pago-pendiente.js";
import { useTitulo } from "../utilidades/use-titulo.js";

// /pago/resultado: a donde vuelve el cliente desde Mercado Pago.
// Mercado Pago agrega datos a la dirección (por ejemplo status=approved), pero esa dirección la puede escribir cualquiera:
// por eso el estado que mostramos es el que el servidor le consulta a Mercado Pago con el id de la orden.

const pagados = ["pagado", "en_preparacion", "enviado", "listo_para_retirar", "entregado"];

export default function PagoResultado() {
  useTitulo("Resultado del pago");
  const [parametros] = useSearchParams();
  const { recargar } = useProductos();
  const { vaciar } = useCarrito();
  // vaciar cambia cada vez que cambia el carrito: lo guardamos aparte para no volver a consultar el pago por eso
  const vaciarCarrito = useRef(vaciar);
  useEffect(() => {
    vaciarCarrito.current = vaciar;
  }, [vaciar]);
  const [pendiente] = useState(leerPagoPendiente); // el pedido que se fue a pagar desde esta pestaña
  const idPedido = Number(parametros.get("external_reference")) || pendiente?.id;
  const idOrden = parametros.get("order_id") || (pendiente?.id === idPedido ? pendiente?.ordenId : null);
  const sePuedeConsultar = Boolean(idPedido && idOrden && /^[A-Za-z0-9]{1,64}$/.test(idOrden));

  const [resultado, setResultado] = useState(sePuedeConsultar ? null : { tipo: "sin-datos" });
  const [intento, setIntento] = useState(0);
  const titulo = useRef(null);

  useEffect(() => {
    if (!sePuedeConsultar) return;
    let vigente = true;
    verificarPago(idPedido, idOrden)
      .then((r) => {
        if (!vigente) return;
        if (pagados.includes(r.estado)) {
          // Recién ahora vaciamos el carrito: el pago está confirmado
          vaciarCarrito.current();
          borrarPagoPendiente();
          setResultado({ tipo: "aprobado", ...r });
        } else if (r.pago === "failed") {
          borrarPagoPendiente();
          setResultado({ tipo: "rechazado", ...r });
        } else if (r.estado === "cancelado") {
          borrarPagoPendiente();
          setResultado({ tipo: "cancelado", ...r });
        } else if (r.pago === "processing" || r.pago === "action_required") setResultado({ tipo: "en-proceso", ...r });
        else setResultado({ tipo: "sin-completar", ...r }); // la orden sigue esperando el pago
        recargar(); // el stock pudo cambiar
      })
      .catch((e) => vigente && setResultado({ tipo: "error", mensaje: e.message }));
    return () => {
      vigente = false;
    };
  }, [sePuedeConsultar, idPedido, idOrden, intento, recargar]);

  // Cuando hay resultado, el foco va al título (así un lector de pantalla lo anuncia)
  useEffect(() => {
    if (resultado) titulo.current?.focus({ preventScroll: true });
  }, [resultado]);

  if (!resultado) {
    return (
      <div className="pagina contenedor">
        <div className="vacio" role="status">
          <h1 className="pagina__titulo">Confirmando tu pago…</h1>
          <p>Estamos consultando a Mercado Pago. Tarda unos segundos.</p>
        </div>
      </div>
    );
  }

  const alCarrito = (
    <Link to="/checkout" className="boton boton--principal">
      Intentar de nuevo
    </Link>
  );
  const alCatalogo = (principal = true) => (
    <Link to="/catalogo" className={`boton ${principal ? "boton--principal" : "boton--secundario"}`}>
      {principal ? "Ver el catálogo" : "Volver a la tienda"}
    </Link>
  );

  const contenido = {
    aprobado: {
      titulo: "¡Listo! Recibimos tu pago",
      texto: (
        <>
          Pagaste <strong>{formatearPrecio(resultado.total ?? 0)}</strong>. Te mandamos la confirmación por mail y te avisamos
          cuando {resultado.entrega === "retiro" ? "esté listo para retirar" : "lo despachemos"}.
        </>
      ),
      acciones: (
        <Link to="/catalogo" className="boton boton--principal">
          Seguir mirando
        </Link>
      ),
    },
    "en-proceso": {
      titulo: "Tu pago está en proceso",
      texto: "Mercado Pago todavía lo está revisando. Apenas se apruebe, te llega un mail con la confirmación. No hace falta que pagues de nuevo.",
      acciones: alCatalogo(false),
    },
    rechazado: {
      titulo: "El pago no se aprobó",
      texto: "No se cobró nada. Tu carrito sigue igual: podés intentar de nuevo con otra tarjeta.",
      acciones: alCarrito,
    },
    cancelado: {
      titulo: "Este pedido ya no está activo",
      texto: "La reserva venció o el pedido se canceló. Si llegaste a pagar, respondé el mail de tu pedido y lo resolvemos.",
      acciones: alCarrito,
    },
    "sin-completar": {
      titulo: "No se completó el pago",
      texto: "Tu pedido sigue reservado por unos minutos. Podés volver a Mercado Pago para terminar el pago.",
      acciones: pendiente?.urlPago ? (
        <a href={pendiente.urlPago} className="boton boton--principal">
          Volver a Mercado Pago
        </a>
      ) : (
        alCatalogo()
      ),
    },
    "sin-datos": {
      titulo: "No encontramos un pago en curso",
      texto: "Si pagaste, te llega la confirmación por mail. Si no, podés armar el pedido desde tu carrito.",
      acciones: (
        <Link to="/carrito" className="boton boton--principal">
          Ir al carrito
        </Link>
      ),
    },
    error: {
      titulo: "No pudimos confirmar tu pago",
      texto: `${resultado.mensaje ?? ""} Si ya pagaste, no pagues de nuevo: te llega un mail apenas se confirme.`,
      acciones: (
        <button
          type="button"
          className="boton boton--principal"
          onClick={() => {
            setResultado(null);
            setIntento((n) => n + 1);
          }}
        >
          Probar de nuevo
        </button>
      ),
    },
  }[resultado.tipo];

  return (
    <div className="pagina contenedor">
      <div className="vacio confirmacion">
        {idPedido ? <p className="etiqueta">Pedido n.º {idPedido}</p> : null}
        <h1 ref={titulo} tabIndex={-1} className="pagina__titulo">
          {contenido.titulo}
        </h1>
        <p>{contenido.texto}</p>
        {contenido.acciones}
      </div>
    </div>
  );
}

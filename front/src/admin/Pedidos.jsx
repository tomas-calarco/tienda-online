import { useEffect, useState } from "react";
import { formatearPrecio } from "../datos/productos.js";
import { useTitulo } from "../utilidades/use-titulo.js";
import { cambiarEstadoPedido, estadosPara, estadosPedido, formatearFecha, metodosPago, textoEstado, traerPedidos } from "./admin-api.js";
import { useSesionAdmin } from "./sesion-admin.js";

// Qué pasó con el mail al cliente después de cambiar el estado
const textoMail = {
  enviado: " Le mandamos un mail al cliente.",
  error: " No se pudo mandar el mail al cliente: escribile vos.",
  desactivado: " (Los mails no están configurados: no se le avisó al cliente.)",
};

const sinFiltros = { numero: "", q: "", estado: "" };

export default function Pedidos() {
  useTitulo("Pedidos · Admin");
  const { revisarSesion } = useSesionAdmin();
  const [borrador, setBorrador] = useState(sinFiltros); // lo que se está escribiendo
  const [filtros, setFiltros] = useState(sinFiltros); // lo que se buscó
  const [pedidos, setPedidos] = useState(null);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    traerPedidos(filtros)
      .then((lista) => vigente && setPedidos(lista))
      .catch((e) => {
        if (!vigente) return;
        revisarSesion(e);
        setError(e.message);
      });
    return () => {
      vigente = false;
    };
  }, [filtros, revisarSesion, intento]);

  function buscar(nuevos) {
    setPedidos(null);
    setError("");
    setFiltros(nuevos);
  }

  const hayFiltros = Object.values(filtros).some(Boolean);
  const reemplazar = (actualizado) => setPedidos((lista) => lista.map((p) => (p.id === actualizado.id ? actualizado : p)));

  return (
    <>
      <h1 className="admin__titulo">Pedidos</h1>

      <form
        className="filtros-pedidos"
        role="search"
        aria-label="Buscar pedidos"
        onSubmit={(e) => {
          e.preventDefault();
          buscar(borrador);
        }}
      >
        <div className="campo">
          <label htmlFor="filtro-numero">N.º de pedido</label>
          <input
            id="filtro-numero"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="Ej.: 12"
            value={borrador.numero}
            onChange={(e) => setBorrador({ ...borrador, numero: e.target.value.replace(/\D/g, "") })}
          />
        </div>
        <div className="campo">
          <label htmlFor="filtro-cliente">Cliente (nombre o email)</label>
          <input
            id="filtro-cliente"
            type="search"
            value={borrador.q}
            onChange={(e) => setBorrador({ ...borrador, q: e.target.value })}
          />
        </div>
        <div className="campo">
          <label htmlFor="filtro-estado">Estado</label>
          <select
            id="filtro-estado"
            value={borrador.estado}
            onChange={(e) => {
              const nuevos = { ...borrador, estado: e.target.value };
              setBorrador(nuevos);
              buscar(nuevos);
            }}
          >
            <option value="">Todos</option>
            {estadosPedido.map((e) => (
              <option key={e.valor} value={e.valor}>
                {e.texto}
              </option>
            ))}
          </select>
        </div>
        <div className="filtros-pedidos__acciones">
          <button type="submit" className="boton boton--principal">
            Buscar
          </button>
          {hayFiltros && (
            <button
              type="button"
              className="link"
              onClick={() => {
                setBorrador(sinFiltros);
                buscar(sinFiltros);
              }}
            >
              Limpiar
            </button>
          )}
        </div>
      </form>

      {error ? (
        <div className="admin__error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="boton boton--secundario"
            onClick={() => {
              setError("");
              setIntento((n) => n + 1);
            }}
          >
            Probar de nuevo
          </button>
        </div>
      ) : pedidos === null ? (
        <p role="status">Cargando pedidos…</p>
      ) : pedidos.length === 0 ? (
        <p className="admin__vacio" role="status">
          {hayFiltros ? "No hay pedidos que coincidan con la búsqueda." : "Todavía no hay pedidos."}
        </p>
      ) : (
        <>
          <p className="admin__cantidad" role="status">
            {pedidos.length === 1 ? "1 pedido" : `${pedidos.length} pedidos`}
            {pedidos.length === 200 && " (se muestran los 200 más nuevos: usá los filtros para encontrar otros)"}
          </p>
          <ul className="lista-admin lista-admin--pedidos">
            {pedidos.map((p) => (
              <li key={p.id}>
                <TarjetaPedido pedido={p} alActualizar={reemplazar} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function TarjetaPedido({ pedido, alActualizar }) {
  const { revisarSesion } = useSesionAdmin();
  const [estado, setEstado] = useState(pedido.estado);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState({ tipo: "", texto: "" });
  const idSelect = `estado-pedido-${pedido.id}`;

  async function guardar(e) {
    e.preventDefault();
    if (estado === pedido.estado) return;
    if (estado === "cancelado" && !window.confirm(`¿Cancelar el pedido n.º ${pedido.id}? Las unidades vuelven al stock y le avisamos al cliente por mail.`)) return;
    setGuardando(true);
    setMensaje({ tipo: "", texto: "" });
    try {
      const actualizado = await cambiarEstadoPedido(pedido.id, estado);
      alActualizar(actualizado);
      setMensaje({
        tipo: actualizado.mail === "error" ? "error" : "exito",
        texto: `Estado cambiado a «${textoEstado(actualizado.estado)}».${textoMail[actualizado.mail] ?? ""}`,
      });
    } catch (err) {
      revisarSesion(err);
      setEstado(pedido.estado);
      setMensaje({ tipo: "error", texto: err.message });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <article className="pedido" aria-labelledby={`titulo-pedido-${pedido.id}`}>
      <header className="pedido__cabecera">
        <h2 id={`titulo-pedido-${pedido.id}`} className="pedido__titulo">
          Pedido n.º {pedido.id}
        </h2>
        <span className={`insignia insignia--${pedido.estado}`}>{textoEstado(pedido.estado)}</span>
        <span className="pedido__fecha">{formatearFecha(pedido.creado)}</span>
      </header>

      <div className="pedido__cuerpo">
        <dl className="pedido__cliente">
          <div>
            <dt>Cliente</dt>
            <dd>{pedido.nombre}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${pedido.email}`} className="pedido__enlace">
                {pedido.email}
              </a>
            </dd>
          </div>
          <div>
            <dt>Teléfono</dt>
            <dd>{pedido.telefono}</dd>
          </div>
          <div>
            <dt>Entrega</dt>
            <dd>{pedido.entrega === "retiro" ? "Retira en el local" : `Envío a ${pedido.direccion}`}</dd>
          </div>
          <div>
            <dt>Pago</dt>
            <dd>
              {metodosPago[pedido.metodoPago] ?? "Sin dato"}
              {pedido.mpPagoId && ` · pago n.º ${pedido.mpPagoId}`}
            </dd>
          </div>
          {pedido.estado === "pendiente" && pedido.venceEl && (
            <div>
              <dt>Vence</dt>
              <dd>{formatearFecha(pedido.venceEl)} (si no se paga, se cancela solo)</dd>
            </div>
          )}
        </dl>

        <div>
          <ul className="pedido__items" aria-label={`Productos del pedido ${pedido.id}`}>
            {pedido.items.map((item) => (
              <li key={item.id}>
                <span>
                  {item.nombre} <span className="pedido__cantidad">× {item.cantidad}</span>
                </span>
                <span>{formatearPrecio(item.precioUnitario * item.cantidad)}</span>
              </li>
            ))}
          </ul>
          <p className="pedido__total">
            <span>Total</span> <strong>{formatearPrecio(pedido.total)}</strong>
          </p>
        </div>
      </div>

      <form className="pedido__estado" onSubmit={guardar}>
        <div className="campo campo--en-linea">
          <label htmlFor={idSelect}>Estado</label>
          <select id={idSelect} value={estado} onChange={(e) => setEstado(e.target.value)} disabled={guardando}>
            {estadosPara(pedido).map((e) => (
              <option key={e.valor} value={e.valor}>
                {e.texto}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="boton boton--secundario" disabled={guardando || estado === pedido.estado}>
          {guardando ? "Guardando…" : "Guardar estado"}
        </button>
        <p role="status" className={mensaje.tipo === "error" ? "campo__error" : "pedido__ok"}>
          {mensaje.texto}
        </p>
      </form>
    </article>
  );
}

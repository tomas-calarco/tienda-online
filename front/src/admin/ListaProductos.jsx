import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { miniatura } from "../datos/api.js";
import { formatearPrecio } from "../datos/productos.js";
import { useTitulo } from "../utilidades/use-titulo.js";
import { cambioRapido, materialesAdmin, tiposAdmin, traerProductosAdmin } from "./admin-api.js";
import { ERROR_SOLO_NUMEROS, leerNumero } from "./numeros.js";
import { useSesionAdmin } from "./sesion-admin.js";

const textoDe = (lista, valor) => lista.find((x) => x.valor === valor)?.texto ?? valor;

export default function ListaProductos() {
  useTitulo("Productos · Admin");
  const { revisarSesion } = useSesionAdmin();
  const { state } = useLocation(); // mensaje que deja el formulario al guardar
  const [productos, setProductos] = useState(null);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    traerProductosAdmin()
      .then((lista) => vigente && setProductos(lista))
      .catch((e) => {
        if (!vigente) return;
        revisarSesion(e);
        setError(e.message);
      });
    return () => {
      vigente = false;
    };
  }, [revisarSesion, intento]);

  const reemplazar = (actualizado) => setProductos((lista) => lista.map((p) => (p.id === actualizado.id ? actualizado : p)));

  const texto = busqueda.trim().toLowerCase();
  const visibles = (productos ?? []).filter((p) => !texto || `${p.nombre} ${p.slug}`.toLowerCase().includes(texto));

  return (
    <>
      <div className="admin__encabezado">
        <h1 className="admin__titulo">Productos</h1>
        <Link to="/admin/productos/nuevo" className="boton boton--principal">
          Nuevo producto
        </Link>
      </div>

      <div role="status">{state?.mensaje && <p className="admin__exito">{state.mensaje}</p>}</div>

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
      ) : productos === null ? (
        <p role="status">Cargando productos…</p>
      ) : (
        <>
          <div className="campo admin__buscar">
            <label htmlFor="buscar-producto">Buscar por nombre</label>
            <input id="buscar-producto" type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </div>
          <p className="admin__cantidad" aria-live="polite">
            {visibles.length === 1 ? "1 producto" : `${visibles.length} productos`}
          </p>

          {visibles.length === 0 ? (
            <p className="admin__vacio">No hay productos {texto ? "con ese nombre" : "todavía"}.</p>
          ) : (
            <ul className="lista-admin">
              {visibles.map((p) => (
                <li key={p.id}>
                  <FilaProducto producto={p} alActualizar={reemplazar} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

// Una fila de la lista: se puede cambiar el stock y si se ve en la tienda sin entrar a editar
function FilaProducto({ producto: p, alActualizar }) {
  const { revisarSesion } = useSesionAdmin();
  const [precio, setPrecio] = useState(String(p.precio));
  const [stock, setStock] = useState(String(p.stock));
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState({ tipo: "", texto: "" });
  const idPrecio = `precio-${p.id}`;
  const idStock = `stock-${p.id}`;
  // Si el texto está mal escrito cuenta como cambiado, así al guardar se ve el error
  const precioCambiado = precio.trim() !== "" && leerNumero(precio) !== p.precio;
  const stockCambiado = stock.trim() !== "" && leerNumero(stock) !== p.stock;

  async function guardar(datos, textoOk) {
    setGuardando(true);
    setMensaje({ tipo: "", texto: "" });
    try {
      const actualizado = await cambioRapido(p.id, datos);
      alActualizar(actualizado);
      setPrecio(String(actualizado.precio));
      setStock(String(actualizado.stock));
      setMensaje({ tipo: "exito", texto: textoOk });
    } catch (err) {
      revisarSesion(err);
      setMensaje({ tipo: "error", texto: err.campos?.[0]?.mensaje ?? err.message });
    } finally {
      setGuardando(false);
    }
  }

  // Guarda solo lo que cambió (precio, stock o los dos)
  function guardarValores(e) {
    e.preventDefault();
    const datos = {};
    const avisos = [];
    if (precioCambiado) {
      const n = leerNumero(precio);
      if (n === null || n < 1) {
        setMensaje({ tipo: "error", texto: n === null ? `Precio: ${ERROR_SOLO_NUMEROS}` : "El precio tiene que ser mayor a 0." });
        return;
      }
      datos.precio = n;
      avisos.push(`precio ${formatearPrecio(n)}`);
    }
    if (stockCambiado) {
      const n = leerNumero(stock);
      if (n === null) {
        setMensaje({ tipo: "error", texto: `Stock: ${ERROR_SOLO_NUMEROS}` });
        return;
      }
      datos.stock = n;
      avisos.push(`stock ${n}`);
    }
    guardar(datos, `Guardado: ${avisos.join(" y ")}.`);
  }

  return (
    <article className={`fila-producto${p.activo ? "" : " fila-producto--oculto"}`} aria-labelledby={`nombre-${p.id}`}>
      {p.fotos?.[0] ? (
        <img src={miniatura(p.fotos[0].url)} alt="" width="64" height="64" loading="lazy" />
      ) : (
        <span className="fila-producto__sin-foto" aria-hidden="true" />
      )}
      <div className="fila-producto__datos">
        <Link to={`/admin/productos/${p.id}`} className="fila-producto__nombre" id={`nombre-${p.id}`}>
          {p.nombre}
          <span className="solo-lectores"> (editar todo)</span>
        </Link>
        <span className="fila-producto__detalle">
          {textoDe(tiposAdmin, p.tipo)} · {textoDe(materialesAdmin, p.material)}
        </span>
      </div>

      <form className="fila-producto__stock" onSubmit={guardarValores} noValidate>
        <label htmlFor={idPrecio}>
          Precio $<span className="solo-lectores"> de {p.nombre}</span>
        </label>
        <input
          id={idPrecio}
          className="fila-producto__precio"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          value={precio}
          onChange={(e) => setPrecio(e.target.value)}
          disabled={guardando}
        />
        <label htmlFor={idStock}>
          Stock<span className="solo-lectores"> de {p.nombre}</span>
        </label>
        <input
          id={idStock}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          disabled={guardando}
        />
        <button
          type="submit"
          className="boton boton--secundario boton--chico"
          disabled={guardando || (!precioCambiado && !stockCambiado)}
        >
          Guardar<span className="solo-lectores"> precio y stock de {p.nombre}</span>
        </button>
      </form>

      <label className="opcion fila-producto__visible">
        <input
          type="checkbox"
          checked={p.activo}
          disabled={guardando}
          onChange={(e) =>
            guardar(
              { activo: e.target.checked },
              e.target.checked ? "Ahora se ve en la tienda." : "Ya no se ve en la tienda.",
            )
          }
        />
        Visible<span className="solo-lectores"> en la tienda: {p.nombre}</span>
      </label>

      <p role="status" className={`fila-producto__mensaje${mensaje.tipo === "error" ? " campo__error" : ""}`}>
        {mensaje.texto}
      </p>
    </article>
  );
}

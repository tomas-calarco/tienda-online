import { useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { IconoCerrar } from "../componentes/Iconos.jsx";
import EstadoCarga from "../componentes/EstadoCarga.jsx";
import TarjetaProducto from "../componentes/TarjetaProducto.jsx";
import { useProductos } from "../contexto/productos-contexto.js";
import { materiales, rangosDePrecio, tipos } from "../datos/productos.js";
import { useMediaQuery } from "../utilidades/use-media-query.js";
import { useTitulo } from "../utilidades/use-titulo.js";
import "./catalogo.css";

const ordenes = [
  { valor: "novedades", texto: "Novedades" },
  { valor: "precio-asc", texto: "Precio: menor a mayor" },
  { valor: "precio-desc", texto: "Precio: mayor a menor" },
];

// Los filtros viven en la dirección de la página (por ejemplo /catalogo?tipo=aros&material=oro),
// así se pueden compartir, guardar y volver atrás con el navegador.
function leerFiltros(parametros) {
  const lista = (clave) => (parametros.get(clave) || "").split(",").filter(Boolean);
  return {
    tipo: lista("tipo"),
    material: lista("material"),
    precio: parametros.get("precio") || "",
    orden: parametros.get("orden") || "novedades",
    q: parametros.get("q") || "",
  };
}

const sinTildes = (texto) => texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// productos ya viene ordenado por novedad (los más nuevos primero)
function filtrar(productos, filtros) {
  const rango = rangosDePrecio.find((r) => r.valor === filtros.precio);
  const busqueda = sinTildes(filtros.q.trim());
  const resultado = productos.filter(
    (p) =>
      (filtros.tipo.length === 0 || filtros.tipo.includes(p.tipo)) &&
      (filtros.material.length === 0 || filtros.material.includes(p.material.toLowerCase())) &&
      (!rango || (p.precio >= rango.desde && p.precio < rango.hasta)) &&
      (!busqueda || sinTildes(`${p.nombre} ${p.tipo} ${p.material}`).includes(busqueda)),
  );
  if (filtros.orden === "precio-asc") return [...resultado].sort((a, b) => a.precio - b.precio);
  if (filtros.orden === "precio-desc") return [...resultado].sort((a, b) => b.precio - a.precio);
  return resultado;
}

function Filtros({ filtros, cambiar, alternarEnLista }) {
  return (
    <div className="filtros">
      <div className="campo">
        <label htmlFor="buscar" className="etiqueta">
          Buscar
        </label>
        <input
          id="buscar"
          type="search"
          value={filtros.q}
          placeholder="Ej.: anillo, perlas"
          onChange={(e) => cambiar({ q: e.target.value })}
        />
      </div>

      <fieldset>
        <legend className="etiqueta">Tipo</legend>
        {tipos.map((t) => (
          <label key={t.valor} className="opcion">
            <input
              type="checkbox"
              checked={filtros.tipo.includes(t.valor)}
              onChange={() => alternarEnLista("tipo", t.valor)}
            />
            {t.texto}
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend className="etiqueta">Material</legend>
        {materiales.map((m) => (
          <label key={m.valor} className="opcion">
            <input
              type="checkbox"
              checked={filtros.material.includes(m.valor.toLowerCase())}
              onChange={() => alternarEnLista("material", m.valor.toLowerCase())}
            />
            {m.texto}
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend className="etiqueta">Precio</legend>
        <label className="opcion">
          <input type="radio" name="precio" checked={!filtros.precio} onChange={() => cambiar({ precio: "" })} />
          Todos
        </label>
        {rangosDePrecio.map((r) => (
          <label key={r.valor} className="opcion">
            <input
              type="radio"
              name="precio"
              checked={filtros.precio === r.valor}
              onChange={() => cambiar({ precio: r.valor })}
            />
            {r.texto}
          </label>
        ))}
      </fieldset>
    </div>
  );
}

export default function Catalogo() {
  useTitulo("Catálogo");
  const [parametros, setParametros] = useSearchParams();
  const { productos, estado } = useProductos();
  const filtros = leerFiltros(parametros);
  const resultado = filtrar(productos, filtros);
  const esAngosta = useMediaQuery("(max-width: 899px)");
  const panel = useRef(null);

  const cantidadFiltros =
    filtros.tipo.length + filtros.material.length + (filtros.precio ? 1 : 0) + (filtros.q ? 1 : 0);

  function cambiar(cambios) {
    const nuevos = new URLSearchParams(parametros);
    for (const [clave, valor] of Object.entries(cambios)) {
      const texto = Array.isArray(valor) ? valor.join(",") : valor;
      if (!texto || (clave === "orden" && texto === "novedades")) nuevos.delete(clave);
      else nuevos.set(clave, texto);
    }
    setParametros(nuevos, { replace: true });
  }

  function alternarEnLista(clave, valor) {
    const lista = filtros[clave];
    cambiar({ [clave]: lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor] });
  }

  const limpiar = () => cambiar({ tipo: [], material: [], precio: "", q: "" });
  const propsFiltros = { filtros, cambiar, alternarEnLista };

  return (
    <div className="pagina contenedor">
      <h1 className="pagina__titulo">Catálogo</h1>

      <div className="catalogo">
        {!esAngosta && (
          <aside className="catalogo__lateral" aria-label="Filtros">
            <Filtros {...propsFiltros} />
            {cantidadFiltros > 0 && (
              <button type="button" className="link catalogo__limpiar" onClick={limpiar}>
                Limpiar filtros
              </button>
            )}
          </aside>
        )}

        <section className="catalogo__resultados" aria-labelledby="cantidad-resultados">
          <div className="catalogo__barra">
            <p id="cantidad-resultados" aria-live="polite">
              {estado !== "listo" ? "" : resultado.length === 1 ? "1 producto" : `${resultado.length} productos`}
            </p>

            {esAngosta && (
              <button
                type="button"
                className="boton boton--secundario catalogo__boton-filtros"
                onClick={() => panel.current?.showModal()}
              >
                Filtros{cantidadFiltros > 0 ? ` (${cantidadFiltros})` : ""}
              </button>
            )}

            <div className="campo campo--en-linea">
              <label htmlFor="orden" className="etiqueta">
                Ordenar
              </label>
              <select id="orden" value={filtros.orden} onChange={(e) => cambiar({ orden: e.target.value })}>
                {ordenes.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.texto}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {estado !== "listo" ? (
            <EstadoCarga />
          ) : resultado.length > 0 ? (
            <ul className="grilla-productos catalogo__grilla">
              {resultado.map((producto) => (
                <li key={producto.id}>
                  <TarjetaProducto producto={producto} nivelTitulo={2} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="vacio">
              <h2>No encontramos joyas con esos filtros</h2>
              <p>Probá sacando algún filtro o buscando otra palabra.</p>
              <button type="button" className="boton boton--secundario" onClick={limpiar}>
                Limpiar filtros
              </button>
            </div>
          )}
        </section>
      </div>

      {/* En celular, los filtros se abren en un panel lateral (un <dialog> nativo: atrapa el foco y cierra con Esc) */}
      {esAngosta && (
        <dialog ref={panel} className="panel-filtros" aria-labelledby="titulo-filtros">
          <div className="panel-filtros__cabecera">
            <h2 id="titulo-filtros">Filtros</h2>
            <button type="button" className="panel-filtros__cerrar" onClick={() => panel.current?.close()}>
              <IconoCerrar />
              <span className="solo-lectores">Cerrar filtros</span>
            </button>
          </div>
          <Filtros {...propsFiltros} />
          <div className="panel-filtros__pie">
            {cantidadFiltros > 0 && (
              <button type="button" className="link" onClick={limpiar}>
                Limpiar
              </button>
            )}
            <button type="button" className="boton boton--principal" onClick={() => panel.current?.close()}>
              Ver {resultado.length} {resultado.length === 1 ? "producto" : "productos"}
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}

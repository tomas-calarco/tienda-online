import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTitulo } from "../utilidades/use-titulo.js";
import { tamanoFoto } from "../utilidades/fotos.js";
import {
  crearProducto,
  darDeBaja,
  FOTOS_MAXIMO,
  guardarProducto,
  coleccionesAdmin,
  materialesAdmin,
  subirFoto,
  TAMANO_MAXIMO_FOTO,
  tiposAdmin,
  TIPOS_FOTO,
  traerProductosAdmin,
} from "./admin-api.js";
import { ERROR_SOLO_NUMEROS, leerNumero, precioLegible } from "./numeros.js";
import { useSesionAdmin } from "./sesion-admin.js";

const vacio = {
  nombre: "",
  slug: "",
  descripcion: "",
  precio: "",
  stock: "0",
  tipo: "anillo",
  material: "oro",
  coleccion: "", // "" = sin colección
  fotos: [],
  activo: true,
};

// "Collar Corazón" → "collar-corazon" (lo que va en la dirección del producto)
const armarSlug = (texto) =>
  texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);

export default function FormularioProducto() {
  const { id } = useParams();
  const esNuevo = !id;
  const { revisarSesion } = useSesionAdmin();
  const [producto, setProducto] = useState(esNuevo ? vacio : null);
  const [errorCarga, setErrorCarga] = useState("");

  useEffect(() => {
    if (esNuevo) return;
    traerProductosAdmin()
      .then((lista) => {
        const encontrado = lista.find((p) => String(p.id) === id);
        if (!encontrado) return setErrorCarga("No existe ese producto.");
        setProducto({
          ...encontrado,
          precio: String(encontrado.precio),
          stock: String(encontrado.stock),
          coleccion: encontrado.coleccion ?? "",
          fotos: encontrado.fotos ?? [],
        });
      })
      .catch((e) => {
        revisarSesion(e);
        setErrorCarga(e.message);
      });
  }, [esNuevo, id, revisarSesion]);

  if (errorCarga) {
    return (
      <div className="admin__error" role="alert">
        <p>{errorCarga}</p>
        <Link to="/admin/productos" className="link">
          Volver a productos
        </Link>
      </div>
    );
  }
  if (!producto) return <p role="status">Cargando producto…</p>;
  return <Formulario inicial={producto} id={esNuevo ? null : Number(id)} />;
}

function Formulario({ inicial, id }) {
  const esNuevo = id === null;
  useTitulo(esNuevo ? "Nuevo producto · Admin" : `${inicial.nombre} · Admin`);
  const { revisarSesion } = useSesionAdmin();
  const navegar = useNavigate();
  const [datos, setDatos] = useState(inicial);
  const [slugTocado, setSlugTocado] = useState(!esNuevo);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [enviando, setEnviando] = useState(false);
  const resumenErrores = useRef(null);

  // Al corregir un campo, su mensaje de error se va
  const limpiarError = (campo) =>
    setErrores((actuales) => {
      if (!actuales[campo]) return actuales;
      const { [campo]: _quitado, ...resto } = actuales;
      return resto;
    });

  const cambiar = (campo, valor) => {
    limpiarError(campo);
    setDatos((actual) => {
      const nuevo = { ...actual, [campo]: valor };
      if (campo === "nombre" && !slugTocado) nuevo.slug = armarSlug(valor);
      return nuevo;
    });
  };

  const cambiarFoto = (i, campo, valor) => {
    limpiarError(`fotos.${i}.${campo}`);
    setDatos((actual) => ({ ...actual, fotos: actual.fotos.map((f, j) => (j === i ? { ...f, [campo]: valor } : f)) }));
  };

  // Lleva el foco a la descripción de una foto (después de subirla, de agregarla o de moverla)
  const enfocarFoto = (i) => requestAnimationFrame(() => document.getElementById(`foto-alt-${i}`)?.focus());

  // Las fotos se renumeran al quitar o mover: borramos sus mensajes de error para no marcar la foto equivocada
  const limpiarErroresFotos = () =>
    setErrores((actuales) => Object.fromEntries(Object.entries(actuales).filter(([c]) => !c.startsWith("fotos"))));

  const agregarPorLink = () => {
    setDatos((actual) => ({ ...actual, fotos: [...actual.fotos, { url: "", alt: "" }] }));
    const i = datos.fotos.length;
    requestAnimationFrame(() => document.getElementById(`foto-url-${i}`)?.focus());
  };
  const quitarFoto = (i) => {
    limpiarErroresFotos();
    setDatos((actual) => ({ ...actual, fotos: actual.fotos.filter((_, j) => j !== i) }));
    setAvisoFotos(`Quitaste la foto ${i + 1}.`);
  };
  const moverFoto = (i, paso) => {
    const destino = i + paso;
    limpiarErroresFotos();
    setDatos((actual) => {
      const fotos = [...actual.fotos];
      [fotos[i], fotos[destino]] = [fotos[destino], fotos[i]];
      return { ...actual, fotos };
    });
    setAvisoFotos(`La foto ahora es la número ${destino + 1}${destino === 0 ? " (la principal)" : ""}.`);
    // El foco sigue al botón de la foto movida
    requestAnimationFrame(() => document.getElementById(`foto-${paso < 0 ? "antes" : "despues"}-${destino}`)?.focus());
  };

  // Subir fotos desde la compu o el celular
  const [subiendo, setSubiendo] = useState(false);
  const [avisoFotos, setAvisoFotos] = useState("");
  const [errorFotos, setErrorFotos] = useState("");
  const selectorArchivo = useRef(null);

  async function alElegirArchivo(e) {
    const archivo = e.target.files?.[0];
    e.target.value = ""; // así se puede volver a elegir el mismo archivo
    if (!archivo) return;
    setErrorFotos("");
    if (!TIPOS_FOTO.includes(archivo.type)) return setErrorFotos("La foto tiene que ser JPG, PNG o WEBP.");
    if (archivo.size > TAMANO_MAXIMO_FOTO) return setErrorFotos("La foto pesa más de 5 MB. Probá con una más liviana.");
    setSubiendo(true);
    setAvisoFotos("Subiendo la foto…");
    try {
      const url = await subirFoto(archivo);
      const i = datos.fotos.length;
      setDatos((actual) => ({ ...actual, fotos: [...actual.fotos, { url, alt: "" }] }));
      limpiarError("fotos");
      setAvisoFotos(`Foto ${i + 1} subida. Escribí su descripción.`);
      enfocarFoto(i);
    } catch (err) {
      revisarSesion(err);
      setAvisoFotos("");
      setErrorFotos(err.message);
    } finally {
      setSubiendo(false);
    }
  }

  function mostrarErrores(porCampo, general) {
    setErrores(porCampo);
    setErrorGeneral(general);
    // Llevamos el foco al resumen de errores, así se entera también quien usa lector de pantalla
    requestAnimationFrame(() => resumenErrores.current?.focus());
  }

  async function enviar(e) {
    e.preventDefault();
    // Las filas de foto vacías se ignoran
    const fotos = datos.fotos
      .map((f) => ({ url: f.url.trim(), alt: f.alt.trim() }))
      .filter((f) => f.url || f.alt);
    const cuerpo = {
      slug: datos.slug.trim(),
      nombre: datos.nombre.trim(),
      descripcion: datos.descripcion.trim(),
      precio: leerNumero(datos.precio),
      stock: leerNumero(datos.stock),
      tipo: datos.tipo,
      material: datos.material,
      coleccion: datos.coleccion || null,
      fotos,
      activo: datos.activo,
    };

    // Ayuda rápida antes de mandar (el servidor vuelve a validar todo)
    const previos = {};
    if (!cuerpo.nombre) previos.nombre = "Escribí el nombre.";
    if (!cuerpo.slug) previos.slug = "Escribí la dirección del producto.";
    if (cuerpo.precio === null) previos.precio = ERROR_SOLO_NUMEROS;
    else if (cuerpo.precio < 1) previos.precio = "El precio tiene que ser mayor a 0.";
    if (cuerpo.stock === null) previos.stock = ERROR_SOLO_NUMEROS;
    if (Object.keys(previos).length) return mostrarErrores(previos, "Revisá los campos marcados.");

    setEnviando(true);
    try {
      if (esNuevo) await crearProducto(cuerpo);
      else await guardarProducto(id, cuerpo);
      navegar("/admin/productos", { state: { mensaje: `Guardamos «${cuerpo.nombre}».` } });
    } catch (err) {
      revisarSesion(err);
      const porCampo = {};
      for (const c of err.campos ?? []) porCampo[c.campo] = c.mensaje;
      // Si el servidor rechazó el slug por repetido, lo marcamos en ese campo
      if (err.estado === 409) porCampo.slug = err.message;
      mostrarErrores(porCampo, err.campos?.length ? "Revisá los campos marcados." : err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function bajar() {
    if (!window.confirm(`¿Dar de baja «${inicial.nombre}»? Deja de verse en la tienda, pero los pedidos viejos lo conservan.`)) return;
    setEnviando(true);
    try {
      await darDeBaja(id);
      navegar("/admin/productos", { state: { mensaje: `«${inicial.nombre}» ya no se ve en la tienda.` } });
    } catch (err) {
      revisarSesion(err);
      mostrarErrores({}, err.message);
      setEnviando(false);
    }
  }

  // Props comunes de cada campo: id, mensaje de error y aria
  const propsCampo = (campo) => ({
    id: `campo-${campo}`,
    "aria-invalid": errores[campo] ? "true" : undefined,
    "aria-describedby": errores[campo] ? `error-${campo}` : undefined,
  });
  return (
    <>
      <p>
        <Link to="/admin/productos" className="link">
          ← Volver a productos
        </Link>
      </p>
      <h1 className="admin__titulo">{esNuevo ? "Nuevo producto" : `Editar: ${inicial.nombre}`}</h1>

      <div ref={resumenErrores} tabIndex={-1} role="alert" className="admin__foco">
        {errorGeneral && (
          <div className="admin__error">
            <p>{errorGeneral}</p>
            {Object.keys(errores).length > 0 && (
              <ul className="admin__lista-errores">
                {Object.entries(errores).map(([campo, mensaje]) => (
                  <li key={campo}>
                    <a
                      href={`#${idDelCampo(campo)}`}
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById(idDelCampo(campo))?.focus();
                      }}
                    >
                      {nombreDelCampo(campo)}: {mensaje}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <form className="form-producto" onSubmit={enviar} noValidate>
        <fieldset className="form-producto__bloque" disabled={enviando}>
          <legend className="admin__subtitulo">Datos</legend>

          <div className="campo">
            <label htmlFor="campo-nombre">Nombre</label>
            <input type="text" {...propsCampo("nombre")} value={datos.nombre} onChange={(e) => cambiar("nombre", e.target.value)} maxLength={120} />
            <MensajeError errores={errores} campo="nombre" />
          </div>

          <div className="campo">
            <label htmlFor="campo-slug">Dirección del producto (slug)</label>
            <input
              type="text"
              {...propsCampo("slug")}
              aria-describedby={["ayuda-slug", errores.slug && "error-slug"].filter(Boolean).join(" ")}
              value={datos.slug}
              onChange={(e) => {
                setSlugTocado(true);
                cambiar("slug", e.target.value);
              }}
              maxLength={120}
            />
            <p id="ayuda-slug" className="campo__ayuda">
              Se ve en la dirección: /producto/{datos.slug || "…"}. Solo minúsculas, números y guiones.
            </p>
            <MensajeError errores={errores} campo="slug" />
          </div>

          <div className="campo">
            <label htmlFor="campo-descripcion">Descripción</label>
            <textarea {...propsCampo("descripcion")} rows={4} value={datos.descripcion} onChange={(e) => cambiar("descripcion", e.target.value)} maxLength={2000} />
            <MensajeError errores={errores} campo="descripcion" />
          </div>

          <div className="form-producto__fila">
            <div className="campo">
              <label htmlFor="campo-precio">Precio (pesos, sin centavos)</label>
              <input type="text" inputMode="numeric" autoComplete="off" pattern="[0-9]*" placeholder="Ej.: 289000" {...propsCampo("precio")} value={datos.precio} onChange={(e) => cambiar("precio", e.target.value)} />
              <p className="campo__ayuda">
                {precioLegible(datos.precio) ? `En la tienda se ve: ${precioLegible(datos.precio)}` : "Solo números, sin puntos ni comas."}
              </p>
              <MensajeError errores={errores} campo="precio" />
            </div>
            <div className="campo">
              <label htmlFor="campo-stock">Stock (unidades)</label>
              <input type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" {...propsCampo("stock")} value={datos.stock} onChange={(e) => cambiar("stock", e.target.value)} />
              <MensajeError errores={errores} campo="stock" />
            </div>
          </div>

          <div className="form-producto__fila">
            <div className="campo">
              <label htmlFor="campo-tipo">Tipo</label>
              <select {...propsCampo("tipo")} value={datos.tipo} onChange={(e) => cambiar("tipo", e.target.value)}>
                {tiposAdmin.map((t) => (
                  <option key={t.valor} value={t.valor}>
                    {t.texto}
                  </option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="campo-material">Material</label>
              <select {...propsCampo("material")} value={datos.material} onChange={(e) => cambiar("material", e.target.value)}>
                {materialesAdmin.map((m) => (
                  <option key={m.valor} value={m.valor}>
                    {m.texto}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="campo">
            <label htmlFor="campo-coleccion">Colección</label>
            <select {...propsCampo("coleccion")} value={datos.coleccion} onChange={(e) => cambiar("coleccion", e.target.value)}>
              <option value="">Sin colección</option>
              {coleccionesAdmin.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.nombre}
                </option>
              ))}
            </select>
            {errores.coleccion && (
              <p id="error-coleccion" className="campo__error">
                {errores.coleccion}
              </p>
            )}
          </div>

          <label className="opcion">
            <input type="checkbox" checked={datos.activo} onChange={(e) => cambiar("activo", e.target.checked)} />
            Visible en la tienda
          </label>
        </fieldset>

        <fieldset className="form-producto__bloque" disabled={enviando}>
          <legend className="admin__subtitulo">Fotos</legend>
          <p className="campo__ayuda">
            Hasta {FOTOS_MAXIMO} fotos (JPG, PNG o WEBP, de hasta 5 MB). La primera es la principal: usá «Antes» y «Después»
            para ordenarlas. En «Descripción de la foto» contá qué se ve: es lo que escucha una persona que usa lector de
            pantalla.
          </p>
          <MensajeError errores={errores} campo="fotos" />

          {datos.fotos.length === 0 && <p className="admin__vacio">Todavía no tiene fotos.</p>}
          <ol className="fotos-admin">
            {datos.fotos.map((foto, i) => {
              const errUrl = errores[`fotos.${i}.url`];
              const errAlt = errores[`fotos.${i}.alt`];
              const subida = foto.url.startsWith("https://res.cloudinary.com/");
              return (
                <li key={i} className="foto-admin">
                  <div className="foto-admin__vista">
                    {/^https:\/\//.test(foto.url) ? (
                      <img src={tamanoFoto(foto.url, 192)} alt="" width="96" height="96" />
                    ) : (
                      <span aria-hidden="true">Sin vista previa</span>
                    )}
                  </div>
                  <div className="foto-admin__campos">
                    {subida ? (
                      <p className="foto-admin__origen">
                        Foto {i + 1}
                        {i === 0 && " (principal)"}: subida desde el panel
                      </p>
                    ) : (
                      <div className="campo">
                        <label htmlFor={`foto-url-${i}`}>
                          Foto {i + 1}
                          {i === 0 && " (principal)"}: dirección (link)
                        </label>
                        <input
                          id={`foto-url-${i}`}
                          type="url"
                          value={foto.url}
                          placeholder="https://images.unsplash.com/…"
                          onChange={(e) => cambiarFoto(i, "url", e.target.value)}
                          aria-invalid={errUrl ? "true" : undefined}
                          aria-describedby={errUrl ? `error-fotos-${i}-url` : undefined}
                        />
                        <MensajeError errores={errores} campo={`fotos.${i}.url`} />
                      </div>
                    )}
                    <div className="campo">
                      <label htmlFor={`foto-alt-${i}`}>Foto {i + 1}: descripción de la foto</label>
                      <input
                        id={`foto-alt-${i}`}
                        type="text"
                        value={foto.alt}
                        placeholder="Ej.: Collar de oro con un dije de luna"
                        maxLength={200}
                        onChange={(e) => cambiarFoto(i, "alt", e.target.value)}
                        aria-invalid={errAlt ? "true" : undefined}
                        aria-describedby={errAlt ? `error-fotos-${i}-alt` : undefined}
                      />
                      <MensajeError errores={errores} campo={`fotos.${i}.alt`} />
                    </div>
                    <div className="foto-admin__acciones">
                      {i > 0 && (
                        <button type="button" id={`foto-antes-${i}`} className="link" onClick={() => moverFoto(i, -1)} aria-label={`Mover la foto ${i + 1} antes`}>
                          ← Antes
                        </button>
                      )}
                      {i < datos.fotos.length - 1 && (
                        <button type="button" id={`foto-despues-${i}`} className="link" onClick={() => moverFoto(i, 1)} aria-label={`Mover la foto ${i + 1} después`}>
                          Después →
                        </button>
                      )}
                      <button type="button" className="link foto-admin__quitar" onClick={() => quitarFoto(i)}>
                        Quitar foto {i + 1}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          {datos.fotos.length < FOTOS_MAXIMO ? (
            <div className="fotos-admin__agregar">
              <input
                ref={selectorArchivo}
                type="file"
                accept={TIPOS_FOTO.join(",")}
                className="solo-lectores"
                tabIndex={-1}
                aria-hidden="true"
                onChange={alElegirArchivo}
              />
              <button type="button" className="boton boton--secundario" onClick={() => selectorArchivo.current?.click()} disabled={subiendo}>
                {subiendo ? "Subiendo…" : "Subir foto"}
              </button>
              <button type="button" className="link" onClick={agregarPorLink} disabled={subiendo}>
                o agregar una por dirección (link)
              </button>
            </div>
          ) : (
            <p className="campo__ayuda">Ya tiene {FOTOS_MAXIMO} fotos, el máximo. Quitá una para agregar otra.</p>
          )}
          <p role="status" className="campo__ayuda">
            {avisoFotos}
          </p>
          {errorFotos && (
            <p role="alert" className="campo__error">
              {errorFotos}
            </p>
          )}
        </fieldset>

        <div className="form-producto__acciones">
          <button type="submit" className="boton boton--principal" disabled={enviando || subiendo}>
            {enviando ? "Guardando…" : esNuevo ? "Crear producto" : "Guardar cambios"}
          </button>
          {!esNuevo && inicial.activo && (
            <button type="button" className="boton boton--peligro" onClick={bajar} disabled={enviando}>
              Dar de baja
            </button>
          )}
        </div>
      </form>
    </>
  );
}

// Para el resumen de errores: a qué campo lleva cada link y cómo se llama
const nombres = { nombre: "Nombre", slug: "Dirección", descripcion: "Descripción", precio: "Precio", stock: "Stock", tipo: "Tipo", material: "Material", coleccion: "Colección", fotos: "Fotos" };

function idDelCampo(campo) {
  const foto = campo.match(/^fotos\.(\d+)\.(url|alt)$/);
  if (foto) return `foto-${foto[2]}-${foto[1]}`;
  return `campo-${campo}`;
}

function nombreDelCampo(campo) {
  const foto = campo.match(/^fotos\.(\d+)\.(url|alt)$/);
  if (foto) return `Foto ${Number(foto[1]) + 1} (${foto[2] === "url" ? "dirección" : "descripción"})`;
  return nombres[campo] ?? campo;
}

function MensajeError({ errores, campo }) {
  if (!errores[campo]) return null;
  return (
    <p id={`error-${campo.replaceAll(".", "-")}`} className="campo__error">
      {errores[campo]}
    </p>
  );
}

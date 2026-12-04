import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Encabezado from "./componentes/Encabezado.jsx";
import { debeMostrarIntro } from "./componentes/intro-vista.js";
import Pie from "./componentes/Pie.jsx";
import FavoritosProveedor from "./contexto/FavoritosProveedor.jsx";
import CarritoProveedor from "./contexto/CarritoProveedor.jsx";
import ProductosProveedor from "./contexto/ProductosProveedor.jsx";
import Aviso from "./componentes/Aviso.jsx";
import Carrito from "./paginas/Carrito.jsx";
import Catalogo from "./paginas/Catalogo.jsx";
import Checkout from "./paginas/Checkout.jsx";
import Favoritos from "./paginas/Favoritos.jsx";
import Inicio from "./paginas/Inicio.jsx";
import NoEncontrado from "./paginas/NoEncontrado.jsx";
import Producto from "./paginas/Producto.jsx";
import Coleccion from "./paginas/Coleccion.jsx";
import Colecciones from "./paginas/Colecciones.jsx";
import Nosotros from "./paginas/Nosotros.jsx";
import PagoResultado from "./paginas/PagoResultado.jsx";

// La intro (y Three.js, que pesa bastante) se descarga solo si hay que mostrarla
const Intro = lazy(() => import("./componentes/Intro.jsx"));
// El panel de admin es otra "mini aplicación": se descarga solo si alguien entra a /admin
const PanelAdmin = lazy(() => import("./admin/PanelAdmin.jsx"));

export default function App() {
  const { pathname } = useLocation();

  // Al cambiar de página, volver arriba de todo
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return (
      <Suspense fallback={<p className="contenedor">Cargando…</p>}>
        <PanelAdmin />
      </Suspense>
    );
  }
  return <Tienda esInicio={pathname === "/"} />;
}

function Tienda({ esInicio }) {
  const [mostrarIntro, setMostrarIntro] = useState(debeMostrarIntro);
  const cerrarIntro = useCallback(() => setMostrarIntro(false), []);

  return (
    <ProductosProveedor>
      <FavoritosProveedor>
        <CarritoProveedor>
          {mostrarIntro && (
            <Suspense fallback={<div className="intro-cargando" />}>
              <Intro alCerrar={cerrarIntro} />
            </Suspense>
          )}

          {/* Mientras está la intro, el resto de la página no se puede usar con el teclado */}
          <div inert={mostrarIntro}>
            <a href="#contenido" className="saltar-al-contenido">
              Saltar al contenido
            </a>
            <Encabezado transparente={esInicio} />
            <main id="contenido" tabIndex={-1}>
              <Routes>
                <Route path="/" element={<Inicio />} />
                <Route path="/catalogo" element={<Catalogo />} />
                <Route path="/producto/:id" element={<Producto />} />
                <Route path="/favoritos" element={<Favoritos />} />
                <Route path="/carrito" element={<Carrito />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/colecciones" element={<Colecciones />} />
                <Route path="/colecciones/:slug" element={<Coleccion />} />
                <Route path="/nosotros" element={<Nosotros />} />
                <Route path="/pago/resultado" element={<PagoResultado />} />
                <Route path="*" element={<NoEncontrado />} />
              </Routes>
            </main>
            <Pie />
            <Aviso />
          </div>
        </CarritoProveedor>
      </FavoritosProveedor>
    </ProductosProveedor>
  );
}

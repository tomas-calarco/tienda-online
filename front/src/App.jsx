import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Encabezado from "./componentes/Encabezado.jsx";
import { debeMostrarIntro } from "./componentes/intro-vista.js";
import Pie from "./componentes/Pie.jsx";
import FavoritosProveedor from "./contexto/FavoritosProveedor.jsx";
import Catalogo from "./paginas/Catalogo.jsx";
import Inicio from "./paginas/Inicio.jsx";
import NoEncontrado from "./paginas/NoEncontrado.jsx";
import Proximamente from "./paginas/Proximamente.jsx";

// La intro (y Three.js, que pesa bastante) se descarga solo si hay que mostrarla
const Intro = lazy(() => import("./componentes/Intro.jsx"));

export default function App() {
  const [mostrarIntro, setMostrarIntro] = useState(debeMostrarIntro);
  const cerrarIntro = useCallback(() => setMostrarIntro(false), []);
  const { pathname } = useLocation();
  const esInicio = pathname === "/";

  // Al cambiar de página, volver arriba de todo
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <FavoritosProveedor>
      <>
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
              <Route
                path="/producto/:id"
                element={<Proximamente titulo="Producto" texto="Fotos, detalles y precio de cada pieza." />}
              />
              <Route
                path="/favoritos"
                element={<Proximamente titulo="Favoritos" texto="Las piezas que guardaste con el corazón." />}
              />
              <Route
                path="/carrito"
                element={<Proximamente titulo="Carrito" texto="Lo que elegiste para comprar." />}
              />
              <Route
                path="/checkout"
                element={<Proximamente titulo="Finalizar compra" texto="El formulario de compra y los medios de pago." />}
              />
              <Route
                path="/colecciones"
                element={<Proximamente titulo="Colecciones" texto="Las piezas agrupadas por colección." />}
              />
              <Route
                path="/nosotros"
                element={<Proximamente titulo="Nosotros" texto="La historia detrás de tomy.glow." />}
              />
              <Route path="*" element={<NoEncontrado />} />
            </Routes>
          </main>
          <Pie />
        </div>
      </>
    </FavoritosProveedor>
  );
}

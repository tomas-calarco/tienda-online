import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useCarrito } from "../contexto/carrito-contexto.js";
import { useFavoritos } from "../contexto/favoritos-contexto.js";
import { IconoBolsa, IconoBuscar, IconoCerrar, IconoCorazon, IconoMenu } from "./Iconos.jsx";
import "./encabezado.css";

const secciones = [
  { ruta: "/catalogo", texto: "Catálogo" },
  { ruta: "/colecciones", texto: "Colecciones" },
  { ruta: "/nosotros", texto: "Nosotros" },
];

export function Logo() {
  return (
    <span className="logo">
      tomy<span className="logo__punto">.</span>glow
    </span>
  );
}

// transparente: en el inicio el encabezado va sobre la foto y se vuelve crema al bajar
export default function Encabezado({ transparente = false }) {
  const [bajo, setBajo] = useState(false);
  // El menú del celular queda abierto solo en la página donde se abrió: al navegar se cierra solo
  const [rutaMenu, setRutaMenu] = useState(null);
  const { ids } = useFavoritos();
  const { pathname } = useLocation();
  const menuAbierto = rutaMenu === pathname;
  const setMenuAbierto = (abrir) => setRutaMenu(abrir ? pathname : null);
  const { cantidadTotal: cantidadCarrito } = useCarrito();

  useEffect(() => {
    const revisar = () => setBajo(window.scrollY > 40);
    revisar();
    window.addEventListener("scroll", revisar, { passive: true });
    return () => window.removeEventListener("scroll", revisar);
  }, []);

  // Con Esc se cierra el menú del celular
  useEffect(() => {
    if (!menuAbierto) return;
    const alApretar = (e) => e.key === "Escape" && setRutaMenu(null);
    document.addEventListener("keydown", alApretar);
    return () => document.removeEventListener("keydown", alApretar);
  }, [menuAbierto]);

  const sobreFoto = transparente && !bajo && !menuAbierto;

  return (
    <header className={`encabezado ${sobreFoto ? "encabezado--sobre-foto" : ""}`}>
      <div className="encabezado__barra">
        <button
          className="encabezado__icono encabezado__hamburguesa"
          type="button"
          aria-expanded={menuAbierto}
          aria-controls="menu-principal"
          onClick={() => setMenuAbierto(!menuAbierto)}
        >
          {menuAbierto ? <IconoCerrar /> : <IconoMenu />}
          <span className="solo-lectores">{menuAbierto ? "Cerrar menú" : "Abrir menú"}</span>
        </button>

        <Link to="/" className="encabezado__logo" aria-label="tomy.glow, ir al inicio">
          <Logo />
        </Link>

        <nav
          id="menu-principal"
          className={`encabezado__menu ${menuAbierto ? "encabezado__menu--abierto" : ""}`}
          aria-label="Principal"
        >
          <ul>
            {secciones.map((s) => (
              <li key={s.ruta}>
                <NavLink to={s.ruta} className="encabezado__link">
                  {s.texto}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="encabezado__acciones">
          <Link to="/catalogo" className="encabezado__icono encabezado__buscar">
            <IconoBuscar />
            <span className="solo-lectores">Buscar</span>
          </Link>
          <Link to="/favoritos" className="encabezado__icono">
            <IconoCorazon />
            {ids.length > 0 && (
              <span className="encabezado__contador" aria-hidden="true">
                {ids.length}
              </span>
            )}
            <span className="solo-lectores">Favoritos ({ids.length})</span>
          </Link>
          <Link to="/carrito" className="encabezado__icono">
            <IconoBolsa />
            {cantidadCarrito > 0 && (
              <span className="encabezado__contador" aria-hidden="true">
                {cantidadCarrito}
              </span>
            )}
            <span className="solo-lectores">Carrito ({cantidadCarrito} productos)</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { quienSoy, salir } from "./admin-api.js";
import FormularioProducto from "./FormularioProducto.jsx";
import Ingresar from "./Ingresar.jsx";
import ListaProductos from "./ListaProductos.jsx";
import Pedidos from "./Pedidos.jsx";
import { SesionAdminContexto, useSesionAdmin } from "./sesion-admin.js";
import "./admin.css";

// Panel de admin: no aparece en el menú de la tienda y les pide a los buscadores que no lo muestren.
export default function PanelAdmin() {
  const [sesion, setSesion] = useState({ estado: "verificando", email: null });

  // <meta name="robots" content="noindex">: que Google y compañía no lo guarden
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.append(meta);
    return () => meta.remove();
  }, []);

  // Al entrar, le preguntamos al servidor si ya hay una sesión abierta (la cookie no se puede leer desde acá)
  useEffect(() => {
    quienSoy()
      .then(({ email }) => setSesion({ estado: "conectado", email }))
      .catch(() => setSesion({ estado: "desconectado", email: null }));
  }, []);

  const alIngresar = useCallback((email) => setSesion({ estado: "conectado", email }), []);
  const alSalir = useCallback(() => setSesion({ estado: "desconectado", email: null }), []);
  // Si el servidor dice 401 (la sesión venció), volvemos a la pantalla de ingreso
  const revisarSesion = useCallback((error) => {
    if (error?.estado === 401) setSesion({ estado: "desconectado", email: null });
  }, []);

  const valor = useMemo(
    () => ({ ...sesion, alIngresar, alSalir, revisarSesion }),
    [sesion, alIngresar, alSalir, revisarSesion],
  );

  if (sesion.estado === "verificando") {
    return (
      <div className="admin admin--centro" role="status">
        <p>Cargando el panel…</p>
      </div>
    );
  }

  return (
    <SesionAdminContexto.Provider value={valor}>
      <Routes>
        <Route
          path="/admin/ingresar"
          element={sesion.estado === "conectado" ? <Navigate to="/admin/productos" replace /> : <Ingresar />}
        />
        <Route
          path="/admin/*"
          element={sesion.estado === "conectado" ? <Marco /> : <Navigate to="/admin/ingresar" replace />}
        />
      </Routes>
    </SesionAdminContexto.Provider>
  );
}

// Barra de arriba y contenido de cada sección
function Marco() {
  const { email, alSalir } = useSesionAdmin();
  const navegar = useNavigate();

  async function cerrarSesion() {
    try {
      await salir();
    } finally {
      alSalir();
      navegar("/admin/ingresar", { replace: true });
    }
  }

  return (
    <div className="admin">
      <a href="#contenido-admin" className="saltar-al-contenido">
        Saltar al contenido
      </a>
      <header className="admin__barra">
        <div className="admin__marca">
          tomy<span className="admin__punto">.</span>glow <span className="etiqueta">Admin</span>
        </div>
        <nav aria-label="Secciones del panel" className="admin__nav">
          <NavLink to="/admin/productos">Productos</NavLink>
          <NavLink to="/admin/pedidos">Pedidos</NavLink>
        </nav>
        <div className="admin__cuenta">
          <span className="admin__email">{email}</span>
          <Link to="/" className="link">
            Ver tienda
          </Link>
          <button type="button" className="link" onClick={cerrarSesion}>
            Cerrar sesión
          </button>
        </div>
      </header>

      <main id="contenido-admin" tabIndex={-1} className="admin__contenido">
        <Routes>
          <Route index element={<Navigate to="productos" replace />} />
          <Route path="productos" element={<ListaProductos />} />
          <Route path="productos/nuevo" element={<FormularioProducto />} />
          <Route path="productos/:id" element={<FormularioProducto />} />
          <Route path="pedidos" element={<Pedidos />} />
          <Route path="*" element={<Navigate to="productos" replace />} />
        </Routes>
      </main>
    </div>
  );
}

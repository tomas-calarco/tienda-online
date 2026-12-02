import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useCarrito } from "../contexto/carrito-contexto.js";
import "./aviso.css";

const DURACION = 3500; // ms

// Cartelito que aparece abajo cuando se agrega algo al carrito.
// La zona "status" existe siempre, así los lectores de pantalla leen el aviso cuando aparece.
export default function Aviso() {
  const { aviso, cerrarAviso } = useCarrito();

  useEffect(() => {
    if (!aviso) return;
    const espera = setTimeout(cerrarAviso, DURACION);
    return () => clearTimeout(espera);
  }, [aviso, cerrarAviso]);

  return (
    <div className="aviso-zona" role="status" aria-live="polite">
      {aviso && (
        <div className="aviso" key={aviso.clave}>
          <p>{aviso.texto}</p>
          <Link to="/carrito" className="aviso__link" onClick={cerrarAviso}>
            Ver carrito
          </Link>
        </div>
      )}
    </div>
  );
}

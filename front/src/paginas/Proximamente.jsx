import { useEffect } from "react";
import { Link } from "react-router-dom";
import "./proximamente.css";

// Página provisoria para las secciones que todavía no están hechas
export default function Proximamente({ titulo, texto }) {
  useEffect(() => {
    document.title = `${titulo} · tomy.glow`;
    return () => {
      document.title = "tomy.glow · Joyas de oro y plata";
    };
  }, [titulo]);

  return (
    <section className="proximamente contenedor" aria-labelledby="titulo-proximamente">
      <p className="etiqueta proximamente__etiqueta">Próximamente</p>
      <h1 id="titulo-proximamente">{titulo}</h1>
      <p className="proximamente__texto">{texto}</p>
      <Link to="/" className="boton boton--secundario">
        Volver al inicio
      </Link>
    </section>
  );
}

import { useEffect, useRef, useState } from "react";
import { crearEscenaPulsera } from "./escena-pulsera.js";
import { marcarIntroComoVista } from "./intro-vista.js";
import "./intro.css";

const DURACION_FUNDIDO = 900; // ms, igual que la transición del CSS

export default function Intro({ alCerrar }) {
  const lienzo = useRef(null);
  const nombre = useRef(null);
  const botonSaltar = useRef(null);
  const [nombreVisible, setNombreVisible] = useState(false);
  const [terminando, setTerminando] = useState(false);

  // Arranca la animación 3D y la limpia al salir
  useEffect(() => {
    const escena = crearEscenaPulsera({
      lienzo: lienzo.current,
      nombre: nombre.current,
      alMostrarNombre: () => setNombreVisible(true),
      alTerminar: () => setTerminando(true),
    });
    escena.empezar();
    botonSaltar.current?.focus();
    return () => escena.destruir();
  }, []);

  // Esc también saltea la intro
  useEffect(() => {
    const alApretar = (e) => e.key === "Escape" && setTerminando(true);
    document.addEventListener("keydown", alApretar);
    return () => document.removeEventListener("keydown", alApretar);
  }, []);

  // Mientras está la intro, la página de atrás no se scrollea
  useEffect(() => {
    document.body.classList.add("intro-abierta");
    return () => document.body.classList.remove("intro-abierta");
  }, []);

  // Al terminar (o saltear): fundido y se va
  useEffect(() => {
    if (!terminando) return;
    marcarIntroComoVista();
    const espera = setTimeout(alCerrar, DURACION_FUNDIDO);
    return () => clearTimeout(espera);
  }, [terminando, alCerrar]);

  return (
    <div
      className={`intro ${terminando ? "intro--terminada" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Bienvenida a tomy.glow"
    >
      <p className={`intro__nombre ${nombreVisible ? "intro__nombre--visible" : ""}`} ref={nombre}>
        <span>
          tomy<span className="intro__punto">.</span>glow
        </span>
      </p>
      <canvas className="intro__lienzo" ref={lienzo} aria-hidden="true" />
      <button className="intro__saltar" type="button" ref={botonSaltar} onClick={() => setTerminando(true)}>
        Saltar
      </button>
    </div>
  );
}

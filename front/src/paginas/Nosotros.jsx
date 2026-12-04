import { Link } from "react-router-dom";
import { fotoGrande } from "../datos/colecciones.js";
import { retiro } from "../datos/tienda.js";
import { useTitulo } from "../utilidades/use-titulo.js";
import "./nosotros.css";

// PLACEHOLDER: toda la historia, los textos, los datos de contacto y las fotos de esta página son provisorios.
const fotos = {
  principal: {
    src: "https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?w=800&h=800&fit=crop&auto=format&q=75",
    alt: "Manos con varias pulseras finas de oro",
  },
  taller: {
    src: "https://images.unsplash.com/photo-1602173574767-37ac01994b2a?w=800&h=800&fit=crop&auto=format&q=75",
    alt: "Pulsera de eslabones de oro apoyada sobre una revista",
  },
};

const pasos = [
  { titulo: "Diseño", texto: "Cada pieza empieza como un dibujo a mano, pensado para usarse todos los días." }, // PLACEHOLDER
  { titulo: "Taller", texto: "La fabricamos en pequeñas tandas, con orfebres de Buenos Aires." }, // PLACEHOLDER
  { titulo: "Control", texto: "Revisamos una por una antes de enviarla, con su estuche y su garantía." }, // PLACEHOLDER
];

const contacto = {
  email: "hola@tomyglow.com.ar", // PLACEHOLDER
  instagram: "tomy.glow", // PLACEHOLDER
  whatsapp: "11 2345 6789", // PLACEHOLDER
};

export default function Nosotros() {
  useTitulo("Nosotros");

  return (
    <div className="pagina contenedor nosotros">
      <header className="nosotros__portada">
        <div className="nosotros__titulo">
          <p className="etiqueta nosotros__etiqueta">Nosotros</p>
          <h1>Joyas hechas para quedarse</h1>
          <p className="nosotros__bajada">
            {/* PLACEHOLDER */}
            tomy.glow nació en 2022 con una idea simple: joyas de oro y plata lindas, honestas y para usar todos los
            días, no solo en ocasiones especiales.
          </p>
        </div>
        <div className="nosotros__foto">
          <img src={fotoGrande(fotos.principal.src, 1400, 1050)} alt={fotos.principal.alt} width="1400" height="1050" />
        </div>
      </header>

      <section className="nosotros__bloque" aria-labelledby="titulo-historia">
        <h2 id="titulo-historia">Nuestra historia</h2>
        <div className="nosotros__columnas">
          {/* PLACEHOLDER */}
          <p>
            Empezamos vendiendo a amigas y conocidas desde un taller chico en Buenos Aires. Las piezas fueron pasando de
            mano en mano y lo que era un proyecto de fin de semana se convirtió en una marca.
          </p>
          <p>
            Hoy seguimos trabajando igual: pocas piezas por tanda, materiales nobles y un trato cercano con cada persona
            que nos compra.
          </p>
        </div>
      </section>

      <section className="nosotros__bloque nosotros__proceso" aria-labelledby="titulo-proceso">
        <div className="nosotros__foto nosotros__foto--chica">
          <img src={fotoGrande(fotos.taller.src, 900, 900)} alt={fotos.taller.alt} width="900" height="900" loading="lazy" />
        </div>
        <div>
          <h2 id="titulo-proceso">Cómo se hace cada pieza</h2>
          <ol className="nosotros__pasos">
            {pasos.map((p, i) => (
              <li key={p.titulo}>
                <span className="nosotros__numero" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3>{p.titulo}</h3>
                  <p>{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="nosotros__bloque" aria-labelledby="titulo-materiales">
        <h2 id="titulo-materiales">Oro y plata</h2>
        <div className="nosotros__columnas">
          {/* PLACEHOLDER */}
          <div>
            <h3>Oro 18 k</h3>
            <p>No se oscurece ni pierde el color. Para limpiarlo alcanza con agua tibia, jabón neutro y un paño suave.</p>
          </div>
          <div>
            <h3>Plata 925</h3>
            <p>
              Con el tiempo puede oscurecerse un poco: es normal. Guardala en su bolsita y lustrala con un paño para
              plata.
            </p>
          </div>
        </div>
      </section>

      <section className="nosotros__bloque nosotros__contacto" aria-labelledby="titulo-contacto">
        <h2 id="titulo-contacto">Contacto</h2>
        <dl className="nosotros__datos">
          <div>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${contacto.email}`}>{contacto.email}</a>
            </dd>
          </div>
          <div>
            <dt>Instagram</dt>
            <dd>
              <a href={`https://www.instagram.com/${contacto.instagram}/`} target="_blank" rel="noreferrer">
                @{contacto.instagram}
                <span className="solo-lectores"> (se abre en otra pestaña)</span>
              </a>
            </dd>
          </div>
          <div>
            <dt>WhatsApp</dt>
            <dd>{contacto.whatsapp}</dd>
          </div>
          <div>
            <dt>Retiro en el local</dt>
            <dd>
              {retiro.direccion}
              <br />
              {retiro.horario}
            </dd>
          </div>
        </dl>
        <Link to="/catalogo" className="boton boton--principal">
          Ver el catálogo
        </Link>
      </section>
    </div>
  );
}

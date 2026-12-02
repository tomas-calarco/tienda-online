import { useState } from "react";
import { Link } from "react-router-dom";
import { useTitulo } from "../utilidades/use-titulo.js";
import { ingresar } from "./admin-api.js";
import { useSesionAdmin } from "./sesion-admin.js";

// Pantalla de ingreso. El servidor compara la contraseña con el hash guardado:
// la contraseña nunca se guarda en el navegador.
export default function Ingresar() {
  useTitulo("Ingresar al panel");
  const { alIngresar } = useSesionAdmin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Completá el email y la contraseña.");
      return;
    }
    setEnviando(true);
    setError("");
    try {
      const respuesta = await ingresar(email.trim(), password);
      alIngresar(respuesta.email);
    } catch (err) {
      setError(err.message);
      setPassword("");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="admin admin--centro">
      <main className="ingreso">
        <p className="admin__marca">
          tomy<span className="admin__punto">.</span>glow <span className="etiqueta">Admin</span>
        </p>
        <h1 className="ingreso__titulo">Ingresar al panel</h1>
        <form className="ingreso__formulario" onSubmit={enviar} noValidate>
          <div className="campo">
            <label htmlFor="email-admin">Email</label>
            <input
              id="email-admin"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-describedby={error ? "error-ingreso" : undefined}
              required
            />
          </div>
          <div className="campo">
            <label htmlFor="password-admin">Contraseña</label>
            <input
              id="password-admin"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby={error ? "error-ingreso" : undefined}
              required
            />
          </div>
          <div role="alert">
            {error && (
              <p id="error-ingreso" className="campo__error">
                {error}
              </p>
            )}
          </div>
          <button type="submit" className="boton boton--principal" disabled={enviando}>
            {enviando ? "Ingresando…" : "Ingresar"}
          </button>
        </form>
        <Link to="/" className="link">
          Volver a la tienda
        </Link>
      </main>
    </div>
  );
}

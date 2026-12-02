import "./selector-cantidad.css";

// Botones − y + para elegir cuántas unidades, sin bajar de 1 ni pasarse del máximo
export default function SelectorCantidad({ valor, maximo, alCambiar, nombre }) {
  return (
    <div className="cantidad" role="group" aria-label={`Cantidad de ${nombre}`}>
      <button
        type="button"
        className="cantidad__boton"
        onClick={() => alCambiar(valor - 1)}
        disabled={valor <= 1}
        aria-label="Restar uno"
      >
        −
      </button>
      <output className="cantidad__valor" aria-live="polite">
        {valor}
      </output>
      <button
        type="button"
        className="cantidad__boton"
        onClick={() => alCambiar(valor + 1)}
        disabled={valor >= maximo}
        aria-label="Sumar uno"
      >
        +
      </button>
    </div>
  );
}

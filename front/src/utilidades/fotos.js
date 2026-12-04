// Pide cada foto del tamaño justo para donde se muestra, así la página carga rápido.
// - Cloudinary: se le agregan instrucciones en la dirección (f_auto = el mejor formato para ese navegador,
//   q_auto = calidad automática, w/h = tamaño, c_fill + g_auto = recorta centrando lo importante).
// - Unsplash: lo mismo con sus parámetros (w, h, fit=crop, auto=format).
// - Cualquier otra: se usa tal cual.

export function tamanoFoto(url, ancho, alto = ancho) {
  try {
    const direccion = new URL(url);
    if (direccion.hostname === "res.cloudinary.com") {
      const transformacion = `f_auto,q_auto,c_fill,g_auto,w_${ancho},h_${alto}`;
      // Si ya tenía un tamaño pedido (empieza con f_auto), se reemplaza en vez de sumar otro
      return url.replace(/\/image\/upload\/(f_auto[^/]*\/)?/, `/image/upload/${transformacion}/`);
    }
    if (direccion.hostname === "images.unsplash.com") {
      direccion.searchParams.set("w", String(ancho));
      direccion.searchParams.set("h", String(alto));
      direccion.searchParams.set("fit", "crop");
      direccion.searchParams.set("auto", "format");
      return direccion.toString();
    }
    return url;
  } catch {
    return url;
  }
}

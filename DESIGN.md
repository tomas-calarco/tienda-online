# DESIGN.md · tomy.glow

Tienda online de joyería en oro y plata: anillos, collares, pulseras y aros.

**Sensación:** joyería de autor, cálida y elegante, con mucho aire. Pocas palabras y fotos grandes: el brillo lo ponen las joyas, no la interfaz.

**Referencia:** [industrial-jewellery.com](https://www.industrial-jewellery.com/), elegida por el dueño. Tomamos de ahí el ritmo (secciones grandes con foto, título corto y un solo botón), el blanco y negro con el color en las fotos, y la serif fina en los títulos. Lo que más le gusta es el scroll: una foto de fondo fija y los productos que pasan por encima. No copiamos su logo, sus fotos ni sus textos. El buscador de sitios reales del skill de diseño (UXKIN) no estaba conectado, así que esta dirección se basa en esa referencia y en las reglas del skill, no en una comparación con otros sitios.

---

## Color

Paleta acordada: crema, negro y dorado.

| Token | Valor | Uso |
|---|---|---|
| `--crema` | `#F6F1E7` | Fondo general de la página |
| `--crema-profundo` | `#EDE4D3` | Fondos alternos: bandas, tarjetas, pie |
| `--negro` | `#141210` | Texto principal, botón principal, fondo de la intro |
| `--gris-calido` | `#6B6359` | Texto secundario: precios tachados, ayudas, metadatos |
| `--linea` | `#D9CFBD` | Bordes y separadores finos (decorativo) |
| `--dorado` | `#B08D57` | Solo decorativo: detalles, íconos grandes, subrayados. **No** para texto chico sobre crema (contraste 2,7:1) |
| `--dorado-oscuro` | `#7A5A2B` | Links y texto dorado sobre crema (5,6:1) |
| `--dorado-claro` | `#E2C48D` | Dorado sobre fondos negros: texto, foco, detalles (11:1) |
| `--exito` | `#3F6B46` | "Agregado al carrito", stock disponible |
| `--error` | `#9A3B2F` | Errores de formularios, "sin stock" |

- Contrastes: negro sobre crema 16,6:1 y gris cálido sobre crema 5,2:1. Todo el texto chico supera 4,5:1.
- Sin degradés de colores ni efecto vidrio. La única excepción es una luz radial suave en el fondo negro de la intro.
- Sin modo oscuro por ahora. La intro y el pie son las zonas negras.

## Tipografía

| Rol | Familia | Uso |
|---|---|---|
| Títulos | **Cormorant Garamond** (300 y 400, itálica 300) | Logo, títulos de sección, nombres de producto destacados |
| Texto e interfaz | **Jost** (400 y 500) | Párrafos, botones, menú, precios, formularios |

Las dos son gratuitas, de Google Fonts.

Escala:

| Token | Tamaño | Interlineado | Uso |
|---|---|---|---|
| `--texto-xs` | 13px | 1.4 | Etiquetas en mayúsculas (con letter-spacing 0.12em) |
| `--texto-s` | 14px | 1.5 | Botones, menú, metadatos |
| `--texto-m` | 16px | 1.6 | Texto normal (mínimo para párrafos) |
| `--texto-l` | 20px | 1.5 | Bajadas e introducciones |
| `--titulo-s` | 28px | 1.2 | Nombre del producto, títulos de tarjetas |
| `--titulo-m` | 40px | 1.1 | Títulos de sección |
| `--titulo-l` | clamp(48px, 8vw, 96px) | 1.0 | Hero y nombre de colecciones |

- El logo es "tomy.glow" en minúsculas, en Cormorant 300, con el punto en dorado. Por ahora no hay logo gráfico.
- Botones y menú en Jost 500, MAYÚSCULAS, con letter-spacing 0.12em.
- Los párrafos tienen un máximo de 65 caracteres por línea.

## Espaciado y grilla

- Escala base 8: `4, 8, 16, 24, 32, 48, 64, 96, 128` px.
- Separación entre secciones: 128px en escritorio y 64px en celular.
- Ancho máximo del contenido: 1280px. El texto corrido va a 680px como máximo.
- Margen lateral: 48px en escritorio y 16px en celular.
- Catálogo: 4 columnas en escritorio, 3 en tablet y 2 en celular, con 24px de separación.

## Forma y profundidad

- Bordes rectos: radio 0 en botones, tarjetas e imágenes. El radio 2px se usa solo en campos de formulario. Es una joyería, no una app.
- Sin sombras. La profundidad viene de las fotos y del cambio de fondo (crema / crema profundo / negro).
- Líneas de 1px en `--linea` para separar.

## Componentes

- **Botón principal:** fondo negro y texto crema. Hover: fondo `#2A2520`. Foco: contorno de 2px `--dorado-oscuro` separado 3px. Deshabilitado: 40% de opacidad.
- **Botón secundario:** borde de 1px negro, fondo transparente. Hover: se rellena de negro y el texto pasa a crema.
- **Botón discreto / link:** texto `--dorado-oscuro` con subrayado fino que aparece al pasar el mouse. Ejemplo: "Ver colección →".
- **Botones de pago** (Mercado Pago, tarjeta, transferencia): están visibles pero todavía no funcionan. Al tocarlos aparece el aviso "Los pagos se habilitan pronto".
- **Encabezado:** logo a la izquierda; Catálogo, Colecciones y Nosotros en el centro; buscar, favoritos (corazón) y carrito (con contador) a la derecha. Es transparente sobre el hero y se vuelve crema con una línea al bajar. En celular: menú hamburguesa.
- **Tarjeta de producto:** foto cuadrada sobre `--crema-profundo` que cambia a una segunda foto al pasar el mouse. Debajo, el nombre en Jost 400, el precio en Jost 500 y una etiqueta "Oro" u "Plata". Arriba a la derecha va el corazón de favoritos. Sin borde ni sombra.
- **Filtros del catálogo:** tipo (anillos, collares, pulseras, aros), material (oro, plata) y precio. En celular se abren en un panel lateral.
- **Campos de formulario:** fondo crema, borde de 1px `--linea` y radio 2px. Con foco, el borde pasa a negro. El error se muestra en `--error` debajo del campo.
- **Pie:** fondo negro y texto crema. Lleva links, redes y la aclaración "Demo de portafolio".

## Movimiento

- **Intro:** pulsera de oro 3D con cierre cajón. Se aprieta el botón, la lengüeta sale de la caja, la pulsera se abre y aparece "tomy.glow" detrás. Se hace con Three.js, dura unos 5 segundos y tiene botón "Saltar" (también se saltea con Esc). Se muestra solo en la primera visita, y nunca si la persona tiene activado "reducir movimiento". Hay dos prototipos para comparar: `prototipos/intro-pulsera/` (fondo crema) y `prototipos/intro-pulsera-noche/` (fondo negro). Falta elegir uno.
- **Scroll del inicio:** foto de fondo fija (sticky) y las secciones de productos suben por encima.
- **Transiciones:** 200 a 300ms con `ease-out`. Las fotos aparecen con un fundido suave al entrar en pantalla.

## Imágenes e íconos

- Fotos cuadradas de producto sobre fondo crema o tela clara, más fotos grandes con modelo para el hero y las colecciones.
- No hay fotos propias todavía: se usan fotos libres de prueba marcadas como `PLACEHOLDER`.
- Íconos de línea fina de un solo set (Lucide, trazo 1.5px). Sin emojis.

## Páginas de la primera versión

Inicio (intro + scroll con foto fija), Catálogo con filtros, Detalle de producto, Favoritos, Carrito, Checkout (con los botones de pago sin funcionar), Nosotros, y Panel de admin con login validado en el servidor.

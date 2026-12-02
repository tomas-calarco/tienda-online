// Prototipo de la intro de tomy.glow: una pulsera de oro con cierre cajón
// que se destraba, se abre y deja ver el nombre de la tienda que tapaba.
// Hecho con Three.js (librería para dibujar 3D en el navegador).

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const intro = document.getElementById("intro");
const nombre = document.getElementById("nombre");
const lienzo = document.getElementById("lienzo");
const botonSaltar = document.getElementById("saltar");
const botonRepetir = document.getElementById("repetir");

const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Escena, cámara y render ----------
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

// Reflejos del metal: un "ambiente" de estudio genérico
const pmrem = new THREE.PMREMGenerator(renderer);
escena.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

// Luz cálida para que el oro brille
const luzPrincipal = new THREE.DirectionalLight(0xfff1d6, 2.2);
luzPrincipal.position.set(2, 4, 5);
escena.add(luzPrincipal);
const luzContra = new THREE.DirectionalLight(0xffd9a0, 1.2);
luzContra.position.set(-3, 2, -4);
escena.add(luzContra);

// ---------- Materiales ----------
const oro = new THREE.MeshPhysicalMaterial({
  color: 0xd9b26a,
  metalness: 1,
  roughness: 0.22,
  clearcoat: 0.4,
  clearcoatRoughness: 0.15,
});
const oroMate = oro.clone();
oroMate.roughness = 0.42;

// ---------- Pulsera ----------
const RADIO = 1.6; // radio de la pulsera
const LARGO_CAJA = 0.38; // largo del cierre cajón
const ALTO_CAJA = 0.26; // alto del cierre cajón
const pulsera = new THREE.Group();
escena.add(pulsera);

// Cada mitad gira alrededor de una bisagra en la parte de atrás de la pulsera
const BISAGRA = new THREE.Vector3(0, 0, -RADIO);
function crearMitad() {
  const pivote = new THREE.Group();
  pivote.position.copy(BISAGRA);
  const contenido = new THREE.Group();
  contenido.position.copy(BISAGRA).multiplyScalar(-1);
  pivote.add(contenido);
  pulsera.add(pivote);
  return { pivote, contenido };
}
const mitadIzquierda = crearMitad();
const mitadDerecha = crearMitad();

// Punto y dirección sobre el círculo. Ángulo 0 = adelante (donde está el cierre).
const puntoEn = (a) => new THREE.Vector3(RADIO * Math.sin(a), 0, RADIO * Math.cos(a));
const tangenteEn = (a) => new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));

// Eslabones de cadena: anillos ovalados, uno acostado y otro parado, alternados
const geoEslabon = new THREE.TorusGeometry(0.09, 0.032, 16, 40);
geoEslabon.rotateY(Math.PI / 2); // el eslabón queda a lo largo del eje Z
geoEslabon.scale(1, 1, 1.55);
const PASO = 0.22; // distancia entre eslabones

function agregarCadena(mitad, desde, hasta) {
  const cantidad = Math.floor((Math.abs(hasta - desde) * RADIO) / PASO);
  const eslabones = new THREE.InstancedMesh(geoEslabon, oro, cantidad + 1);
  const ayuda = new THREE.Object3D();
  for (let i = 0; i <= cantidad; i++) {
    const a = desde + ((hasta - desde) * i) / cantidad;
    const p = puntoEn(a);
    ayuda.position.copy(p);
    ayuda.lookAt(p.clone().add(tangenteEn(a)));
    if (i % 2 === 1) ayuda.rotateZ(Math.PI / 2);
    ayuda.updateMatrix();
    eslabones.setMatrixAt(i, ayuda.matrix);
  }
  mitad.contenido.add(eslabones);
}

// Ángulos donde termina cada cadena (dejando lugar al cierre)
const finDerecha = Math.asin((LARGO_CAJA + 0.08) / RADIO);
const finIzquierda = -Math.asin(0.14 / RADIO);
const PASO_ANGULO = PASO / RADIO;
agregarCadena(mitadDerecha, finDerecha, Math.PI - PASO_ANGULO / 2);
agregarCadena(mitadIzquierda, -Math.PI + PASO_ANGULO / 2, finIzquierda);
// Eslabón de la bisagra, atrás de todo: une las dos mitades
const eslabonBisagra = new THREE.Mesh(geoEslabon, oro);
eslabonBisagra.position.copy(BISAGRA);
eslabonBisagra.lookAt(BISAGRA.clone().add(tangenteEn(Math.PI)));
pulsera.add(eslabonBisagra);

// Cierre cajón, parte 1: la "caja" (va con la mitad derecha)
const caja = new THREE.Group();
const cuerpoCaja = new THREE.Mesh(new RoundedBoxGeometry(LARGO_CAJA, ALTO_CAJA, 0.18, 4, 0.035), oro);
cuerpoCaja.position.x = LARGO_CAJA / 2;
caja.add(cuerpoCaja);
// Placa decorativa en el frente, con un borde
const placa = new THREE.Mesh(new RoundedBoxGeometry(LARGO_CAJA - 0.07, ALTO_CAJA - 0.07, 0.02, 3, 0.008), oroMate);
placa.position.set(LARGO_CAJA / 2, 0, 0.095);
caja.add(placa);
// Argollita que une la caja con la cadena
const argollaCaja = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.022, 12, 28), oro);
argollaCaja.rotation.y = Math.PI / 2;
argollaCaja.position.set(LARGO_CAJA + 0.05, 0, 0);
caja.add(argollaCaja);
caja.position.set(0, 0, RADIO);
mitadDerecha.contenido.add(caja);

// Cierre cajón, parte 2: la "lengüeta" que entra en la caja (va con la mitad izquierda)
const lengueta = new THREE.Group();
const placaLengueta = new THREE.Mesh(new THREE.BoxGeometry(LARGO_CAJA - 0.04, ALTO_CAJA - 0.08, 0.04), oro);
placaLengueta.position.x = (LARGO_CAJA - 0.04) / 2; // queda escondida dentro de la caja
lengueta.add(placaLengueta);
const tapa = new THREE.Mesh(new RoundedBoxGeometry(0.07, ALTO_CAJA, 0.18, 4, 0.03), oro);
tapa.position.x = -0.035;
lengueta.add(tapa);
// Botoncito que se aprieta para abrir
const boton = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.05, 0.09, 3, 0.015), oroMate);
boton.position.set(-0.03, ALTO_CAJA / 2 + 0.02, 0);
lengueta.add(boton);
const argollaLengueta = argollaCaja.clone();
argollaLengueta.position.set(-0.12, 0, 0);
lengueta.add(argollaLengueta);
lengueta.position.set(0, 0, RADIO);
mitadIzquierda.contenido.add(lengueta);

// ---------- Animación ----------
const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const tramo = (t, inicio, fin) => Math.min(Math.max((t - inicio) / (fin - inicio), 0), 1);
const mezclar = (a, b, t) => a + (b - a) * t;

// El cierre visto de frente: su centro y su ancho (tapa + caja)
const ANCHO_CIERRE = LARGO_CAJA + 0.07;
const centroCierre = new THREE.Vector3(LARGO_CAJA / 2 - 0.035, 0, RADIO + 0.1);
const camaraLejos = new THREE.Vector3(0, 1.9, 6.6);
const mirarLejos = new THREE.Vector3(0, 0.05, 0);
// Desde dónde arranca el zoom: un poco al costado y arriba del cierre
const direccionInicio = new THREE.Vector3(0.35, 0.5, 1).normalize();
const direccionZoom = new THREE.Vector3(0, 0.36, 0.93).normalize();

const DURACION = 5.6; // segundos
const ANGULO_APERTURA = THREE.MathUtils.degToRad(32);

let inicio = null;
let escalaDistancia = 1;
let distanciaZoom = 1; // se calcula según el tamaño del nombre en pantalla
let ultimoMomento = 0;
let corriendo = false;
let nombreMostrado = false;

// Calcula a qué distancia poner la cámara para que el cierre tape el nombre entero
function calcularDistanciaZoom() {
  const texto = nombre.firstElementChild;
  const anchoNombre = texto.offsetWidth;
  const altoNombre = texto.offsetHeight * 0.85;
  const alto = window.innerHeight;
  const tangente = 2 * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
  const porAncho = (ANCHO_CIERRE * alto) / (1.3 * anchoNombre * tangente);
  const porAlto = (ALTO_CAJA * alto) / (1.25 * altoNombre * tangente);
  distanciaZoom = Math.max(Math.min(porAncho, porAlto), 0.3);
}

function dibujarMomento(t) {
  ultimoMomento = t;
  // 0,0 a 1,1 s: zoom hacia el cierre hasta verlo de frente y bien grande
  const zoom = suave(tramo(t, 0, 1.1));
  // 1,1 a 1,4 s: "clic", se aprieta el botón
  const clic = tramo(t, 1.1, 1.22) - tramo(t, 1.28, 1.4);
  boton.position.y = ALTO_CAJA / 2 + 0.02 - 0.03 * clic;
  caja.position.y = -0.008 * Math.sin(tramo(t, 1.15, 1.45) * Math.PI * 3) * (1 - tramo(t, 1.2, 1.45));

  // 1,4 a 2,1 s: la lengüeta sale de la caja
  // (girar un poquito la mitad izquierda desde la bisagra la desliza hacia el costado)
  const salida = suave(tramo(t, 1.4, 2.1));
  const giroSalida = 0.34 / (2 * RADIO);

  // 2,0 a 3,6 s: la pulsera se abre por las bisagras y deja ver el nombre
  const apertura = suave(tramo(t, 2.0, 3.6));
  mitadIzquierda.pivote.rotation.y = -giroSalida * salida - ANGULO_APERTURA * apertura;
  mitadDerecha.pivote.rotation.y = ANGULO_APERTURA * apertura;

  // Cámara: zoom al cierre, y cuando se abre se aleja para mostrar la pulsera entera
  const alejarse = suave(tramo(t, 2.3, 4.6));
  const camaraInicio = centroCierre.clone().addScaledVector(direccionInicio, distanciaZoom * 2.4);
  // Un poco desde arriba, así la parte de atrás de la pulsera no queda justo detrás del nombre
  const camaraZoom = centroCierre.clone().addScaledVector(direccionZoom, distanciaZoom);
  const camaraFinal = camaraLejos.clone().sub(mirarLejos).multiplyScalar(escalaDistancia).add(mirarLejos);
  const mirar = new THREE.Vector3().lerpVectors(centroCierre, mirarLejos, alejarse);
  camara.position.lerpVectors(camaraInicio, camaraZoom, zoom);
  camara.position.lerp(camaraFinal, alejarse);
  camara.lookAt(mirar);

  // La pulsera queda derecha mientras la cámara está pegada al cierre
  pulsera.rotation.y = mezclar(-0.2, 0, zoom) + 0.08 * alejarse;
  pulsera.position.y = 0.04 * Math.sin(t * 1.6) * alejarse;

  // 1,0 s: el nombre aparece, pero todavía tapado por el cierre
  if (t > 1.0 && !nombreMostrado) {
    nombre.classList.add("visible");
    nombreMostrado = true;
  }
}

function cuadro(ahora) {
  if (!corriendo) return;
  if (inicio === null) inicio = ahora;
  const t = (ahora - inicio) / 1000;
  dibujarMomento(t);
  renderer.render(escena, camara);
  if (t >= DURACION) {
    terminar();
    return;
  }
  requestAnimationFrame(cuadro);
}

function ajustarTamano() {
  const ancho = window.innerWidth;
  const alto = window.innerHeight;
  renderer.setSize(ancho, alto, false);
  camara.aspect = ancho / alto;
  escalaDistancia = camara.aspect < 1.2 ? Math.min(1.25 / camara.aspect, 2.6) : 1;
  camara.updateProjectionMatrix();
  calcularDistanciaZoom();
  if (!corriendo) {
    dibujarMomento(ultimoMomento);
    renderer.render(escena, camara);
  }
}

function empezar() {
  intro.classList.remove("terminada");
  intro.hidden = false;
  nombre.classList.remove("visible");
  nombreMostrado = false;
  inicio = null;
  corriendo = true;
  botonSaltar.focus();
  requestAnimationFrame(cuadro);
}

function terminar() {
  corriendo = false;
  intro.classList.add("terminada");
  // Cuando termina de desvanecerse, la sacamos del medio para el teclado
  setTimeout(() => {
    if (!corriendo) {
      intro.hidden = true;
      botonRepetir.focus();
    }
  }, reducirMovimiento ? 0 : 900);
  // En la tienda real: guardar que ya la vio, para mostrarla solo la primera vez
  // localStorage.setItem("tomyglow-intro-vista", "si");
}

botonSaltar.addEventListener("click", terminar);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && corriendo) terminar();
});
botonRepetir.addEventListener("click", empezar);
window.addEventListener("resize", ajustarTamano);

ajustarTamano();
// Cuando termina de cargar la tipografía, el nombre cambia de tamaño: recalculamos
document.fonts.ready.then(ajustarTamano);
// Para revisar en el navegador: ?t=2.5 congela la animación en ese segundo
const congelar = new URLSearchParams(location.search).get("t");
if (congelar !== null) {
  dibujarMomento(Number(congelar));
  renderer.render(escena, camara);
} else if (reducirMovimiento) {
  // Sin animación para quien pidió reducir movimiento
  terminar();
} else {
  empezar();
}

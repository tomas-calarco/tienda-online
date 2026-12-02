// Prototipo de la intro de tomy.glow: una pulsera de oro con cierre cajón
// que se destraba, se abre y deja ver el nombre de la tienda detrás.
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
const geoEslabon = new THREE.TorusGeometry(0.075, 0.022, 14, 36);
geoEslabon.rotateY(Math.PI / 2); // el eslabón queda a lo largo del eje Z
geoEslabon.scale(1, 1, 1.55);
const PASO = 0.19; // distancia entre eslabones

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
const finDerecha = Math.asin((LARGO_CAJA + 0.06) / RADIO);
const finIzquierda = -Math.asin(0.12 / RADIO);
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
const cuerpoCaja = new THREE.Mesh(new RoundedBoxGeometry(LARGO_CAJA, 0.22, 0.15, 4, 0.03), oro);
cuerpoCaja.position.x = LARGO_CAJA / 2;
caja.add(cuerpoCaja);
// Placa decorativa en el frente, con un borde
const placa = new THREE.Mesh(new RoundedBoxGeometry(LARGO_CAJA - 0.07, 0.15, 0.02, 3, 0.008), oroMate);
placa.position.set(LARGO_CAJA / 2, 0, 0.08);
caja.add(placa);
// Argollita que une la caja con la cadena
const argollaCaja = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 12, 28), oro);
argollaCaja.rotation.y = Math.PI / 2;
argollaCaja.position.set(LARGO_CAJA + 0.04, 0, 0);
caja.add(argollaCaja);
caja.position.set(0, 0, RADIO);
mitadDerecha.contenido.add(caja);

// Cierre cajón, parte 2: la "lengüeta" que entra en la caja (va con la mitad izquierda)
const lengueta = new THREE.Group();
const placaLengueta = new THREE.Mesh(new THREE.BoxGeometry(LARGO_CAJA - 0.04, 0.15, 0.03), oro);
placaLengueta.position.x = (LARGO_CAJA - 0.04) / 2; // queda escondida dentro de la caja
lengueta.add(placaLengueta);
const tapa = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.22, 0.15, 4, 0.025), oro);
tapa.position.x = -0.035;
lengueta.add(tapa);
// Botoncito que se aprieta para abrir
const boton = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.05, 0.08, 3, 0.015), oroMate);
boton.position.set(-0.03, 0.13, 0);
lengueta.add(boton);
const argollaLengueta = argollaCaja.clone();
argollaLengueta.position.set(-0.1, 0, 0);
lengueta.add(argollaLengueta);
lengueta.position.set(0, 0, RADIO);
mitadIzquierda.contenido.add(lengueta);

// ---------- Animación ----------
const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const tramo = (t, inicio, fin) => Math.min(Math.max((t - inicio) / (fin - inicio), 0), 1);
const mezclar = (a, b, t) => a + (b - a) * t;

const camaraCerca = new THREE.Vector3(0.55, 0.45, RADIO + 1.5);
const camaraLejos = new THREE.Vector3(0, 1.9, 6.6);
const mirarCerca = new THREE.Vector3(0.12, 0, RADIO);
const mirarLejos = new THREE.Vector3(0, 0.05, 0);

const DURACION = 5.6; // segundos
const ANGULO_APERTURA = THREE.MathUtils.degToRad(32);

let inicio = null;
let escalaDistancia = 1;
let ultimoMomento = 0;
let corriendo = false;
let nombreMostrado = false;

function dibujarMomento(t) {
  ultimoMomento = t;
  // 0,0 a 0,9 s: primer plano del cierre, girando apenas
  // 0,9 a 1,2 s: "clic", se aprieta el botón
  const clic = tramo(t, 0.9, 1.05) - tramo(t, 1.15, 1.3);
  boton.position.y = 0.13 - 0.03 * clic;
  caja.position.y = -0.008 * Math.sin(tramo(t, 0.95, 1.3) * Math.PI * 3) * (1 - tramo(t, 1.0, 1.3));

  // 1,2 a 1,9 s: la lengüeta sale de la caja
  // (girar un poquito la mitad izquierda desde la bisagra la desliza hacia el costado)
  const salida = suave(tramo(t, 1.2, 1.9));
  const giroSalida = 0.34 / (2 * RADIO);

  // 1,7 a 3,4 s: la pulsera se abre por las bisagras
  const apertura = suave(tramo(t, 1.7, 3.4));
  mitadIzquierda.pivote.rotation.y = -giroSalida * salida - ANGULO_APERTURA * apertura;
  mitadDerecha.pivote.rotation.y = ANGULO_APERTURA * apertura;

  // La cámara se aleja mientras se abre
  const alejarse = suave(tramo(t, 1.3, 3.8));
  const mirar = new THREE.Vector3().lerpVectors(mirarCerca, mirarLejos, alejarse);
  camara.position.lerpVectors(camaraCerca, camaraLejos, alejarse);
  // En pantallas angostas (celular) la cámara se aleja más para que entre la pulsera
  camara.position.sub(mirar).multiplyScalar(escalaDistancia).add(mirar);
  camara.lookAt(mirar);

  // Giro lento de toda la pulsera
  pulsera.rotation.y = mezclar(-0.25, 0.08, suave(tramo(t, 0, 3.6)));
  pulsera.position.y = 0.04 * Math.sin(t * 1.6);

  // 2,2 s: aparece el nombre detrás
  if (t > 2.2 && !nombreMostrado) {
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

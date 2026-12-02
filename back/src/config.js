// Lee la configuración de las variables de entorno (archivo .env, que nunca se sube a GitHub).
// Si falta algo importante, el servidor no arranca y avisa qué falta.

function obligatoria(nombre) {
  const valor = process.env[nombre];
  if (!valor) {
    console.error(`Falta la variable de entorno ${nombre}. Copiá .env.example a .env y completala.`);
    process.exit(1);
  }
  return valor;
}

const secreto = obligatoria("SESSION_SECRET");
if (secreto.length < 32) {
  console.error("SESSION_SECRET tiene que tener al menos 32 caracteres. Mirá el README para generar uno.");
  process.exit(1);
}

obligatoria("DATABASE_URL"); // la usa Prisma directamente

export const config = {
  puerto: Number(process.env.PORT) || 3000,
  urlFront: obligatoria("FRONT_URL"),
  secretoSesion: secreto,
  enProduccion: process.env.NODE_ENV === "production",
};

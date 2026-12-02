// Carga los productos de prueba y crea la única cuenta de admin.
// Se corre con: npm run db:semilla  (después de npm run db:migrar)
// Se puede correr más de una vez: actualiza lo que ya existe en vez de duplicarlo.
// OJO: vuelve a poner los datos de prueba (precio, stock, fotos) en esos 16 productos.

import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";
import { productosDePrueba } from "./productos-prueba.js";

const db = new PrismaClient();

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (password && password.length < 12) {
  console.error("ADMIN_PASSWORD tiene que tener al menos 12 caracteres.");
  process.exit(1);
}

try {
  for (const { creado, ...producto } of productosDePrueba) {
    await db.producto.upsert({
      where: { slug: producto.slug },
      update: producto,
      create: { ...producto, creado: new Date(creado) },
    });
  }
  console.log(`Productos de prueba cargados: ${productosDePrueba.length}`);

  // Si ADMIN_EMAIL o ADMIN_PASSWORD están vacíos, no tocamos la cuenta de admin
  // (así se pueden recargar los productos después de borrar la contraseña del .env)
  if (!email || !password) {
    console.log("Sin ADMIN_EMAIL o ADMIN_PASSWORD en el .env: la cuenta de admin no se tocó.");
  } else {
    await crearAdmin();
  }
} finally {
  await db.$disconnect();
}

// Una sola cuenta de admin: si ya hay otra con otro email, no creamos una segunda
async function crearAdmin() {
  const otros = await db.admin.count({ where: { NOT: { email } } });
  if (otros > 0) {
    console.error("Ya existe una cuenta de admin con otro email. Solo se permite una.");
    process.exitCode = 1;
    return;
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await db.admin.upsert({ where: { email }, update: { passwordHash }, create: { email, passwordHash } });
  console.log("Cuenta de admin lista.");
  console.log("Ya podés borrar ADMIN_PASSWORD del .env: la contraseña quedó guardada como hash.");
}

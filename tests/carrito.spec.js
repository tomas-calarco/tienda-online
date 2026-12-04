import { expect, test } from "@playwright/test";
import { aNumero, productoConStock } from "./ayudas.js";

// El carrito vive en el navegador (localStorage), así que estos tests no tocan la base de datos.

test("la tienda carga, abre un producto y lo agrega al carrito", async ({ page, request }) => {
  const producto = await productoConStock(request, 1);

  await page.goto("/");
  await expect(page).toHaveTitle(/tomy\.glow/);
  await expect(page.getByRole("link", { name: /Carrito \(0 productos\)/ })).toBeAttached();

  await page.goto("/catalogo");
  const enlace = page.locator(`a[href="/producto/${producto.slug}"]`).first();
  await enlace.click();

  await expect(page).toHaveURL(new RegExp(`/producto/${producto.slug}$`));
  await expect(page.getByRole("heading", { level: 1, name: producto.nombre })).toBeVisible();
  // La foto principal tiene que cargar y tener texto alternativo
  const foto = page.getByRole("img", { name: producto.fotos[0].alt }).first();
  await expect(foto).toBeVisible();
  await expect.poll(() => foto.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);

  await page.getByRole("button", { name: "Agregar al carrito" }).click();
  await expect(page.getByRole("link", { name: /Carrito \(1 productos\)/ })).toBeAttached();
});

test("el carrito suma bien y deja cambiar la cantidad", async ({ page, request }) => {
  const producto = await productoConStock(request, 2);

  await page.goto(`/producto/${producto.slug}`);
  await page.getByRole("button", { name: "Agregar al carrito" }).click();

  await page.goto("/carrito");
  await expect(page.getByRole("heading", { level: 1, name: "Carrito" })).toBeVisible();

  const linea = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: producto.nombre }) });
  const cantidad = linea.getByRole("group", { name: `Cantidad de ${producto.nombre}` });
  const total = page.locator(".resumen__total dd");

  await expect(cantidad.locator("output")).toHaveText("1");
  expect(aNumero(await total.textContent())).toBe(producto.precio);

  // Sumar uno: el total se duplica
  await cantidad.getByRole("button", { name: "Sumar uno" }).click();
  await expect(cantidad.locator("output")).toHaveText("2");
  await expect.poll(async () => aNumero(await total.textContent())).toBe(producto.precio * 2);
  await expect(page.getByRole("link", { name: /Carrito \(2 productos\)/ })).toBeAttached();

  // Restar uno: vuelve al precio de una unidad, y no deja bajar de 1
  await cantidad.getByRole("button", { name: "Restar uno" }).click();
  await expect(cantidad.locator("output")).toHaveText("1");
  await expect.poll(async () => aNumero(await total.textContent())).toBe(producto.precio);
  await expect(cantidad.getByRole("button", { name: "Restar uno" })).toBeDisabled();

  // Quitar: el carrito queda vacío
  await linea.getByRole("button", { name: `Quitar ${producto.nombre}` }).click();
  await expect(page.getByRole("heading", { name: "Tu carrito está vacío" })).toBeVisible();
});

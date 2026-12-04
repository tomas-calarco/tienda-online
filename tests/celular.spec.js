import { expect, test } from "@playwright/test";
import { productoConStock } from "./ayudas.js";

// La tienda en un celular de 375px de ancho: nada se tiene que salir de la pantalla (sin scroll de costado).

test.use({ viewport: { width: 375, height: 812 } });

const paginas = ["/", "/catalogo", "/colecciones", "/nosotros", "/carrito", "/checkout", "/admin/ingresar"];

for (const ruta of paginas) {
  test(`${ruta} entra en 375px sin scroll horizontal`, async ({ page }) => {
    await page.goto(ruta);
    await page.waitForLoadState("networkidle");
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(ancho).toBeLessThanOrEqual(375);
  });
}

test("la ficha de un producto entra en 375px y el menú se abre", async ({ page, request }) => {
  const producto = await productoConStock(request, 1);
  await page.goto(`/producto/${producto.slug}`);
  await expect(page.getByRole("heading", { level: 1, name: producto.nombre })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  // En celular el menú está escondido detrás de un botón
  const boton = page.locator("button[aria-controls='menu-principal']");
  await expect(boton).toBeVisible();
  await boton.click();
  await expect(boton).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#menu-principal").getByRole("link", { name: "Catálogo" })).toBeVisible();
});

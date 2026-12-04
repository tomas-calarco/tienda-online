import { expect, test } from "@playwright/test";

// El panel de admin: sin sesión no se puede entrar ni usar la API. No se usan claves de admin.

test("el panel pide iniciar sesión", async ({ page }) => {
  await page.goto("/admin/productos");
  await expect(page).toHaveURL(/\/admin\/ingresar$/);
  await expect(page.getByRole("heading", { level: 1, name: "Ingresar al panel" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Contraseña")).toBeVisible();
});

test("la API del admin responde 401 sin sesión", async ({ request }) => {
  const api = "http://localhost:3000/api/admin";
  const json = { headers: { "Content-Type": "application/json" }, data: {} };
  const pedidos = [
    request.get(`${api}/yo`),
    request.get(`${api}/productos`),
    request.get(`${api}/pedidos`),
    request.get(`${api}/pedidos/1`),
    request.post(`${api}/productos`, json),
    request.put(`${api}/productos/1`, json),
    request.patch(`${api}/productos/1`, json),
    // (el servidor rechaza con 415 cualquier cambio que no venga como JSON, por eso se manda igual)
    request.delete(`${api}/productos/1`, json),
    request.patch(`${api}/pedidos/1`, json),
    request.post(`${api}/fotos/firma`, json),
  ];
  for (const respuesta of await Promise.all(pedidos)) {
    expect(respuesta.status(), respuesta.url()).toBe(401);
  }
});

test("una sesión inventada no sirve", async ({ request }) => {
  const respuesta = await request.get("http://localhost:3000/api/admin/productos", {
    headers: { Cookie: "tomyglow_sesion=eyJhZG1pbklkIjoxLCJ2ZW5jZSI6OTk5OTk5OTk5OTk5OX0.firmaFalsa" },
  });
  expect(respuesta.status()).toBe(401);
});

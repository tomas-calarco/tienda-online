import { defineConfig, devices } from "@playwright/test";

// Tests automáticos de punta a punta: abren la tienda en un navegador de verdad (Chromium) y hacen clic como una persona.
// Corren contra tu compu (localhost). Si el front y la API ya están prendidos los reutiliza; si no, los prende solos.
// IMPORTANTE: la base de datos es la misma que la de la página publicada, así que los tests NO crean pedidos
// ni cambian productos: solo miran.

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  fullyParallel: true,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:5173",
    // Así no aparece la intro animada (la tienda la saltea si la persona pide "reducir movimiento")
    reducedMotion: "reduce",
    locale: "es-AR",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // Un solo navegador (Chromium). Los tests de celular cambian el tamaño de pantalla a 375px por su cuenta.
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npm run dev --prefix back",
      url: "http://localhost:3000/api/productos",
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: "npm run dev --prefix front",
      url: "http://localhost:5173",
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
});

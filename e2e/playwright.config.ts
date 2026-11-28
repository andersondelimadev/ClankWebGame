/**
 * Testes de ponta a ponta: o navegador de verdade, o site construído e o servidor de
 * verdade, na mesma porta, como em produção.
 */
import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3999);
/** Usa um navegador já instalado; no Windows, o Edge. */
const channel = process.env.E2E_CHANNEL ?? "msedge";

export default defineConfig({
  testDir: "./tests",
  outputDir: "./results",
  // Um servidor só e acaso com semente: em fila, cada rodada é repetível.
  workers: 1,
  timeout: 120_000,
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never", outputFolder: "./report" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Quando um teste falha, guarda a gravação passo a passo.
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { channel, viewport: { width: 1280, height: 800 } } },
    { name: "celular", use: { ...devices["Pixel 7"], channel }, grep: /@celular/ },
  ],
  webServer: {
    command: "npm --prefix .. run build:client && node --import tsx --import ../e2e/support/rig.mjs src/index.ts",
    cwd: "../server",
    url: `http://localhost:${PORT}/health`,
    // Os bots jogam vinte vezes mais rápido do que para as pessoas.
    env: { PORT: String(PORT), BOT_PACE_SCALE: "0.05" },
    // Nunca reaproveitar: um servidor antigo testaria código antigo.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

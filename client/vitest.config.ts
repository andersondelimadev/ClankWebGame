/** Testes do navegador sem navegador: só funções puras (as telas são cobertas por `e2e/`). */
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { include: ["src/**/*.test.ts"] },
});

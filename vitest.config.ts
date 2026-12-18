// Configuration des tests (Vitest).
// On teste surtout les règles métier (âge, accord des parents, validation des fiches).
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});

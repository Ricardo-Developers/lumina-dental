import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/db/**/*.test.ts"],
    environment: "node",
    // Las pruebas de base de datos hablan con Supabase por internet
    testTimeout: 30_000,
    hookTimeout: 30_000,
    // "server-only" lanza error fuera de Next: en pruebas se sustituye por un módulo vacío
    alias: { "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)) },
  },
});

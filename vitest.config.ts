import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    testTimeout: 15_000,
    coverage: {
      include: [
        "app/**/*.{ts,tsx}",
        "lib/**/*.ts",
      ],
      exclude: [
        "app/layout.tsx",
        "app/page.tsx",
        "lib/types.ts",
      ],
      reporter: ["text", "text-summary", "html", "json-summary", "lcov"],
      thresholds: {
        statements: 90,
        lines: 90,
        functions: 90,
        branches: 80,
      },
    },
  },
});

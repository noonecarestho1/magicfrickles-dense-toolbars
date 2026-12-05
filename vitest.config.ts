import { defineConfig } from "vitest/config";

// Unit tests cover the pure state modules only, so plain Node is enough (no browser, no React).
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});

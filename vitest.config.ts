import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      thresholds: {
        "src/core/**": { statements: 90, branches: 90, functions: 90, lines: 95 },
        "src/cli/**": { statements: 80, lines: 80, functions: 80, branches: 75 },
        "src/worker/**": { statements: 90, lines: 90, functions: 90, branches: 85 },
        global: { statements: 85, lines: 85, branches: 80, functions: 85 },
      },
    },
  },
});

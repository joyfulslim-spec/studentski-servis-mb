import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    fileParallelism: false,
    coverage: {
      provider: "v8",
      include: ["public/js/izracun.js", "server/**/*.js"],
      exclude: ["server/index.js", "server/knexfile.js", "server/migrations/**", "server/seeds/**"],
      reporter: ["text", "html"],
      thresholds: { lines: 80 },
    },
  },
});

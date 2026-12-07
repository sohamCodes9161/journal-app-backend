import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["./test/setup.js"],
    include: ["test/**/*.test.js"],
    fileParallelism: false,
    testTimeout: 15000,
    hookTimeout: 15000,
  },
});

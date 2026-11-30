import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // The tests call the providers' APIs and wait for resources to change state.
    testTimeout: 600_000,
    hookTimeout: 600_000,
    // The tests of one account share its rate limits.
    fileParallelism: false,
  },
});

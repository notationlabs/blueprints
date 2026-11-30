import { defineConfig } from "vitest/config";

// Tests named *.slow.test.ts take hours. They run only when SLOW_TESTS is set,
// and then only they run.
const SLOW_TESTS = "tests/**/*.slow.test.ts";
const slow = !!process.env.SLOW_TESTS;

export default defineConfig({
  test: {
    include: slow ? [SLOW_TESTS] : ["tests/**/*.test.ts"],
    exclude: slow ? [] : [SLOW_TESTS],
    // The tests call the providers' APIs and wait for resources to change state.
    testTimeout: 600_000,
    hookTimeout: 600_000,
    // The tests of one account share its rate limits.
    fileParallelism: false,
  },
});

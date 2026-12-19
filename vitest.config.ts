import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Tests named *.slow.test.ts take hours, or fail in runs that don't show a
// rare behaviour. They run only when SLOW_TESTS is set, and then only they run.
const SLOW_TESTS = "tests/**/*.slow.test.ts";
const slow = !!process.env.SLOW_TESTS;
// Tests with the tag `cost` run only when COST_TESTS is set.
const cost = !!process.env.COST_TESTS;

// Vitest reads tagsFilter from the config, but the type of its test options
// leaves it out, so the options are spread from an object of their own.
const tagOptions = {
  strictTags: true,
  tags: [
    {
      name: "cost",
      description:
        "Uses a resource that the provider bills for outside its free tier, such as an R2 InfrequentAccess bucket.",
    },
  ],
  tagsFilter: cost ? undefined : ["!cost"],
};

const source = (file: string) => fileURLToPath(new URL(file, import.meta.url));

export default defineConfig({
  // As in tsconfig.json, the tests use the sources of the packages, not their
  // builds.
  resolve: {
    alias: [
      {
        find: /^@notation\/blueprints-core$/,
        replacement: source("./core/index.ts"),
      },
      {
        find: /^@notation\/blueprints-core\/internal$/,
        replacement: source("./core/internal.ts"),
      },
    ],
  },
  test: {
    include: slow ? [SLOW_TESTS] : ["tests/**/*.test.ts"],
    exclude: slow ? [] : [SLOW_TESTS],
    setupFiles: [
      ...(process.env.BLUEPRINTS_REPLAY ? ["./tests/replay.ts"] : []),
      ...(process.env.BLUEPRINTS_CALLS ? ["./tests/calls.ts"] : []),
    ],
    ...tagOptions,
    // The tests call the providers' APIs and wait for resources to change state.
    testTimeout: 600_000,
    hookTimeout: 600_000,
    // The tests of one account share its rate limits.
    fileParallelism: false,
  },
});

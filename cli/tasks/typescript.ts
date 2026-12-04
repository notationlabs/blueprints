import { defineTask } from "@pokit/core";

export const typecheckTask = defineTask({
  label: "Typecheck",
  exec: "pnpm exec tsc -p .",
});

// The package is built with its own options. They leave out the types of Node
// and Bun, so a client that uses one of their globals fails here and not only
// in the build.
export const typecheckPackageTask = defineTask({
  label: "Typecheck the package",
  exec: "pnpm exec tsc -p blueprints --noEmit",
});

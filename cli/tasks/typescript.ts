import { defineTask } from "@pokit/core";

export const typecheckTask = defineTask({
  label: "Typecheck",
  exec: "pnpm exec tsc -p .",
});

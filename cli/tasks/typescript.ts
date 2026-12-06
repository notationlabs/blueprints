import { defineTask } from "@pokit/core";

export const typecheckTask = defineTask({
  label: "Typecheck",
  exec: "pnpm exec tsc -p .",
});

// Each package is built with its own options. They leave out the types of
// Node and Bun, so a client that uses one of their globals fails here and not
// only in the build. The provider packages read the types of
// `@notation/blueprints-core` from its build, as their own builds do.
export const typecheckPackageTask = defineTask({
  label: "Typecheck the packages",
  exec: [
    "pnpm exec tsc -p core --noEmit",
    "pnpm --filter @notation/blueprints-core build",
    "pnpm exec tsc -p blueprints/cloudflare --noEmit",
    "pnpm exec tsc -p blueprints/aws --noEmit",
  ].join(" && "),
});

// The AWS package's build bundles the AWS SDK, and fails when a bundled
// package has no licence, so that a release can't ship one without it. The
// smoke test then sends a call with the bundle, offline.
export const bundlePackageTask = defineTask({
  label: "Bundle the AWS package",
  exec: [
    "pnpm --filter @notation/blueprints-aws build",
    "node tests/bundles/aws.mjs",
  ].join(" && "),
});

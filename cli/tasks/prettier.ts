import { defineTask } from "@pokit/core";

const FORMATTED_PATHS = [
  "schema",
  "core",
  "blueprints",
  "services",
  "cli",
  "evidence-cache",
  "tests",
  "pok.config.ts",
];

export const formatTask = defineTask({
  label: "Format the repo",
  exec: ["pnpm", "exec", "prettier", "--write", ...FORMATTED_PATHS],
});

export const checkFormatTask = defineTask({
  label: "Check the repo's formatting",
  exec: ["pnpm", "exec", "prettier", "--check", ...FORMATTED_PATHS],
});

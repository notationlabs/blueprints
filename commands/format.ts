import { defineCommand } from "@pokit/core";
import { FORMATTED_PATHS } from "./_lib/formatting.ts";

export const command = defineCommand({
  label: "Format the repo",
  run: async (r) => {
    await r.exec(["pnpm", "exec", "prettier", "--write", ...FORMATTED_PATHS]);
  },
});

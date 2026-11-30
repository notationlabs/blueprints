import { defineCommand } from "@pokit/core";

export const command = defineCommand({
  label: "Format the repository",
  run: async (r) => {
    await r.exec(
      "pnpm exec prettier --write schema blueprints commands tests pok.config.ts",
    );
  },
});

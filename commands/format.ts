import { defineCommand } from "@pokit/core";

export const command = defineCommand({
  label: "Format the repo",
  run: async (r) => {
    await r.exec(
      "pnpm exec prettier --write schema blueprints services commands tests pok.config.ts",
    );
  },
});

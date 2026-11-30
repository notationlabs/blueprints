import { defineCommand } from "@pokit/core";
import { formatTask } from "../tasks/prettier.ts";

export const command = defineCommand({
  label: "Format the repo",
  run: async (r) => {
    await r.run(formatTask);
  },
});
